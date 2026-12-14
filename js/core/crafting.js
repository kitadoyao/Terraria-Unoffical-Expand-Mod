// 制作站机制（对齐依赖 mod 的 terraRecipe / crafting widget）。
// 配方集中在 setup.trRecipe：一条配方声明工位、前置条件、用料、图标与动作；
// 通用 widget <<trCraftingStation>> 负责过滤、可做性判定、配方提示、单一“制作”按钮与就地重绘。
// 本模组动作函数自带扣料与结果码，所以 widget 不重复扣料，只负责判定与渲染。


setup.trRecipe = {};

function trAddRecipe(id, def) {
    setup.trRecipe[id] = Object.assign({
        name: id,
        cn_name: id,
        des: "",
        icon: "",
        crafting_station: [],
        condition: () => true,
        ingredients: () => [],
        detail: () => "",
        craft: () => null,
    }, def);
}
window.trAddRecipe = trAddRecipe;

/**
 * 用途：生成原料提示 HTML。图标缺失时回退首字，不做图片存在性校验。
 * 职责：仅拼接行，不判定可做性。
 */
function trIngredientsTooltip(ingredientRows) {
    const lines = [];
    for (const ingredientRow of ingredientRows) {
        const iconHtml = ingredientRow.iconHtml || trIconTag(ingredientRow.key);
        let ownedAmount = ingredientRow.have;
        if (!Number.isFinite(ownedAmount)) {
            ownedAmount = trBrewIngredientCount(ingredientRow.key);
        }

        let stockMark = `<span class="red">只有 ${ownedAmount}</span>`;
        if (ownedAmount >= ingredientRow.need) stockMark = `<span class="grey">已有 ${ownedAmount}</span>`;

        lines.push(`${iconHtml}${ingredientRow.cn_name} ×${ingredientRow.need}　${stockMark}`);
    }
    return lines.join("<br>");
}
window.trIngredientsTooltip = trIngredientsTooltip;

// 一行“食材”用料。替代料的存量合并到主料里，口径与 trBrewTakeIngredients 一致。
function trFoodRows(ingredients) {
    const rows = [];
    for (const ingredient of ingredients || []) {
        let ownedAmount = trBrewIngredientCount(ingredient.key);
        if (ingredient.alt) ownedAmount += trBrewIngredientCount(ingredient.alt.key);
        rows.push({
            key: ingredient.key,
            cn_name: ingredient.cn_name,
            need: ingredient.count,
            have: ownedAmount,
            iconHtml: trShopIcon(ingredient.key, ingredient.cn_name),
        });
    }
    return rows;
}
window.trFoodRows = trFoodRows;

// 一行“任意木材”用料。木料分散在多个顶层键上，用聚合读数判可做性。
function trWoodRow(need) {
    return ({
    key: "wood",
    cn_name: "任意木材",
    need,
    have: trBrewWoodTotal(),
    iconHtml: trShopIcon("wood", "木"),
});
}
window.trWoodRow = trWoodRow;

// 一行顶层库存用料。
function trStockRow(cat, id, cnName, need, iconKey) {
    return ({
    key: id,
    cn_name: cnName,
    need,
    have: trStockGet(cat, id),
    iconHtml: trShopIcon(iconKey || id, cnName),
});
}
window.trStockRow = trStockRow;

function trOreIcon(oreId) {
    const tables = [setup.trMineOre.LIST, setup.trMineSmuggle.LIST];
    for (const table of tables) {
        const row = table.find(candidate => candidate.id === oreId);
        if (row && row.icon) return row.icon;
    }
    return oreId;
}
window.trOreIcon = trOreIcon;

function trGemName(gemId) {
    const row = setup.trMineGem.LIST.find(candidate => candidate.id === gemId);
    return row ? row.cn_name : gemId;
}
window.trGemName = trGemName;

// 铁砧：一把斧头 = 对应金属锭 × 6 + 任意木材 × 3。
// 锭在统一库存层，木料按树种分散；一次判定两种料，再一次性扣掉。
function trCraftAxe(axeId, ingotId, ingotNeed, woodNeed) {
    const axe = setup.trForestAxes.find(candidate => candidate.id === axeId);
    const ingot = setup.trIngot.LIST.find(candidate => candidate.id === ingotId);
    if (!axe || !ingot) return trSetActionResult("axe.noRecipe");

    const ingotHave = trStockGet("ingot", ingotId);
    if (ingotHave < ingotNeed) return trSetActionResult("axe.noIngot", { cn_name: ingot.cn_name, need: ingotNeed, have: ingotHave });

    const woodHave = trBrewWoodTotal();
    if (woodHave < woodNeed) return trSetActionResult("axe.noWood", { need: woodNeed, have: woodHave });

    trStockTake("ingot", ingotId, ingotNeed);
    trBrewTakeWood(woodNeed);
    trStockAdd("axe", axeId, 1);
    return trSetActionResult("axe.done", { cn_name: axe.cn_name, have: trStockGet("axe", axeId) });
}
window.trCraftAxe = trCraftAxe;

function trIsKegFree() {
    const brew = trBrewEnsure();
    return brew.queue.length < trBrewKegCount();
}
window.trIsKegFree = trIsKegFree;

function trIsCaskFree() {
    const cask = trBrewCaskUi();
    return cask.free > 0;
}
window.trIsCaskFree = trIsCaskFree;

let trCraftRecipesRegistered = false;
function trRegisterRecipes() {
    if (trCraftRecipesRegistered) return;

// 箍桶：酒桶决定同时能开几批，陈酿桶决定每瓶出桶价。
trAddRecipe("tr:keg", {
    cn_name: "酒桶",
    crafting_station: ["keg"],
    icon: "barrel",
    detail: () => {
        const keg = trBrewUiKegs();
        return `现有 ${keg.count}／${keg.max} 只<br>一只 ${keg.wood} 段木料`;
    },
    ingredients: () => [trWoodRow(trBrewUiKegs().wood)],
    condition: () => trBrewUiKegs().can,
    craft: () => trBrewMakeKeg(),
});

trAddRecipe("tr:cask", {
    cn_name: "陈酿桶",
    crafting_station: ["keg"],
    icon: "red_wine",
    detail: () => {
        const cask = trBrewCaskUi();
        return `现有 ${cask.owned}／${cask.max} 只<br>一只 ${cask.need} 段木料`;
    },
    ingredients: () => [trWoodRow(trBrewCaskUi().need)],
    condition: () => trBrewCaskUi().can,
    craft: () => trBrewMakeCask(),
});

// 酿酒与果酒：常备表 + 林地表，每条各出普通与陈酿两种制作。
for (const recipe of [...setup.trBrewRecipes, ...setup.trBrewForestRecipes]) {
    const baseIngredients = () => {
        const quote = trBrewQuoteLive(recipe.id);
        return quote ? trFoodRows(quote.ings) : [];
    };
    const brewDetail = () => {
        const quote = trBrewQuoteLive(recipe.id);
        if (!quote) return "";
        return `发酵 ${setup.trBrew.fermentDays} 天 · 每批 ${setup.trBrew.bottlesPerBatch} 瓶<br>零售 ${trPounds(quote.retail)}／吧台 ${trPounds(quote.pub)}／收购 ${trPounds(quote.buy)}`;
    };

    trAddRecipe(recipe.id, {
        cn_name: recipe.cn_name,
        des: recipe.des,
        icon: recipe.icon,
        crafting_station: ["brew"],
        detail: brewDetail,
        ingredients: baseIngredients,
        condition: trIsKegFree,
        craft: () => trBrewStart(recipe.id, false),
    });

    trAddRecipe(recipe.id + ":aged", {
        cn_name: recipe.cn_name + "（陈酿）",
        des: recipe.des,
        icon: recipe.icon,
        crafting_station: ["brew"],
        detail: () => {
            const cask = trBrewCaskUi();
            return `${brewDetail()}<br>陈酿多放 ${cask.extraDays} 天，每瓶 +${cask.bonus}%`;
        },
        ingredients: baseIngredients,
        condition: () => trIsKegFree() && trIsCaskFree(),
        craft: () => trBrewStart(recipe.id, true),
    });
}

// 腌菜与果酱：由 setup.trPickleSources 生成的配方，空罐与档位由 condition 判定。
for (const recipe of trPickleRecipes()) {
    if (recipe.kind === "dried") continue;
    trAddRecipe(recipe.id, {
        cn_name: recipe.cn_name,
        icon: () => trPickleIconKey(recipe.id, trPickleQuote(recipe.id)),
        des: "",
        crafting_station: ["pickle"],
        detail: () => {
            const quote = trPickleQuote(recipe.id);
            if (!quote) return "";
            return `${quote.kindName} · 封 ${quote.days} 天<br>单价 ${trPounds(quote.price)}`;
        },
        ingredients: () => {
            const quote = trPickleQuote(recipe.id);
            return quote ? trFoodRows(quote.ings) : [];
        },
        condition: () => trPickleMaxMake(recipe.id) > 0,
        craft: () => trPickleMake(recipe.id, 1),
    });
}

// 烘干机：先置办机器，机器有了才出四样蘑菇干。
trAddRecipe("tr:dryer", {
    cn_name: "烘干机",
    icon: "dryer",
    crafting_station: ["dry"],
    detail: () => {
        const ui = trPickleUi();
        return `已有 ${ui.dryer} 台，一炉合共 ${ui.dryerCap} 包<br>再添一台：${ui.dryerWood} 段木料、${ui.dryerRuby} 颗红宝石`;
    },
    ingredients: () => {
        const ui = trPickleUi();
        return [
            trWoodRow(ui.dryerWood),
            trStockRow("gem", "ruby", "红宝石", ui.dryerRuby, "ruby"),
        ];
    },
    condition: () => {
        const ui = trPickleUi();
        return ui.woodHave >= ui.dryerWood && ui.dryerRubyHave >= ui.dryerRuby;
    },
    craft: () => trDryerBuild(),
});

for (const recipe of trPickleRecipes()) {
    if (recipe.kind !== "dried") continue;
    trAddRecipe(recipe.id, {
        cn_name: recipe.cn_name,
        icon: () => trPickleIconKey(recipe.id, trPickleQuote(recipe.id)),
        des: "",
        crafting_station: ["dry"],
        detail: () => {
            const quote = trPickleQuote(recipe.id);
            if (!quote) return "";
            return `${quote.kindName} · ${quote.days} 天出炉<br>单价 ${trPounds(quote.price)}`;
        },
        ingredients: () => {
            const quote = trPickleQuote(recipe.id);
            return quote ? trFoodRows(quote.ings) : [];
        },
        condition: () => trPickleEnsure().dryer > 0 && trPickleMaxMake(recipe.id) > 0,
        craft: () => trPickleMake(recipe.id, 1),
    });
}

// 熔炉：木材烧煤，矿石加煤熔锭。
trAddRecipe("tr:coal", {
    cn_name: "烧煤",
    icon: () => trOreIcon("coal"),
    crafting_station: ["melt"],
    detail: () => {
        const need = setup.trSmeltCoal.woodPerCoal;
        return `已有 ${trStockGet("ore", "coal")} 块煤<br>每 ${need} 段木材烧一块煤`;
    },
    ingredients: () => [trWoodRow(setup.trSmeltCoal.woodPerCoal)],
    condition: () => trBrewWoodTotal() >= setup.trSmeltCoal.woodPerCoal,
    craft: () => trBurnCoal(1),
});

for (const ingot of setup.trIngot.LIST) {
    trAddRecipe("melt:" + ingot.id, {
        cn_name: ingot.cn_name,
        icon: ingot.icon,
        crafting_station: ["melt"],
        detail: () => `市价 ${trPounds(ingot.price)}／${ingot.unit}`,
        ingredients: () => [
            trStockRow("ore", ingot.oreId, trSmeltOres().find(o => o.id === ingot.oreId)?.cn_name || ingot.oreId, ingot.oreCount, trOreIcon(ingot.oreId)),
            trStockRow("ore", "coal", "煤", ingot.coalCount, trOreIcon("coal")),
        ],
        condition: () => true,
        craft: () => trMeltIngot(ingot.id, 1),
    });
}

// 铁砧：六种斧头。锭 id 与斧头前缀同名，木料按树种合并后判三段的任意一种。
for (const axe of setup.trForestAxes) {
    const ingotId = axe.id.replace(/_axe$/, "");
    const ingot = setup.trIngot.LIST.find(candidate => candidate.id === ingotId);
    if (!ingot) continue;

    const ingotNeed = 6;
    const woodNeed = 3;
    trAddRecipe("anvil:" + axe.id, {
        cn_name: axe.cn_name,
        des: axe.des,
        icon: axe.icon,
        crafting_station: ["anvil"],
        detail: () => `现有 ${trStockGet("axe", axe.id)} 把<br>${axe.des}`,
        ingredients: () => [
            trStockRow("ingot", ingotId, ingot.cn_name, ingotNeed, ingot.icon),
            trWoodRow(woodNeed),
        ],
        craft: () => trCraftAxe(axe.id, ingotId, ingotNeed, woodNeed),
    });
}

// 玻璃着色：一批玻璃配一种或几种宝石。
for (const stained of setup.trStainedGlass.LIST) {
    trAddRecipe("stain:" + stained.id, {
        cn_name: stained.cn_name,
        des: stained.des,
        icon: stained.icon,
        crafting_station: ["stain"],
        detail: () => `一批出 ${stained.batch} 块 · 售价 ${trPounds(stained.price)}／${stained.per} 块`,
        ingredients: () => {
            const rows = [trStockRow("pane", "pane", "玻璃", stained.glass, setup.trGlass.pane.icon)];
            for (const gem of stained.gems) {
                rows.push(trStockRow("gem", gem.id, trGemName(gem.id), gem.count, gem.id));
            }
            return rows;
        },
        condition: () => true,
        craft: () => trStainGlass(stained.id, 1),
    });
}
    trCraftRecipesRegistered = true;
}
window.trRegisterRecipes = trRegisterRecipes;

/**
 * 用途：按工位给出当前可制作的配方行。
 * 职责：仅做工位过滤、condition 与用料判定，不执行动作。
 */
function trCraftRecipeRows(station) {
    trRegisterRecipes();
    const rows = [];
    for (const recipeId of Object.keys(setup.trRecipe)) {
        const recipe = setup.trRecipe[recipeId];
        if (!recipe.crafting_station.includes(station)) continue;
        if (!recipe.condition()) continue;

        const ingredients = recipe.ingredients();
        const craftable = ingredients.every(row => trCountInt(row.have, 0) >= row.need);
        if (!craftable) continue;

        const detail = typeof recipe.detail === "function" ? recipe.detail() : recipe.detail;
        const iconValue = typeof recipe.icon === "function" ? recipe.icon() : recipe.icon;
        rows.push({
            id: recipeId,
            cn_name: recipe.cn_name,
            des: recipe.des,
            detail,
            iconHtml: trShopIcon(iconValue, recipe.cn_name),
            ingHtml: trIngredientsTooltip(ingredients),
            craft: recipe.craft,
        });
    }
    return rows;
}
window.trCraftRecipeRows = trCraftRecipeRows;

// 铁砧工位挂在依赖模组的铁砧段落，与依赖模组的家具同处一地。
maplebirch.define("mod.trCraftingStation", {
    dependencies: [],
    Init() {
        trRegisterRecipes();
        maplebirch.dynamic.regStateEvent("append", "tr:anvil", {
            output: "trAnvilStation",
            cond: () => true,
            extra: { passage: ["Orphanage Loft Iron Anvil"] },
        });
    },
});

