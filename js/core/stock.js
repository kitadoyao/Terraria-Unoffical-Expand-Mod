// 库存统一层。一件物品一个顶层存档键：tr_stock_<分类>_<物品id>，值就是持有数。
// 这是依赖 mod（Terraria Expand Mod）的写法：
//   初始化集中在一处，按配置表批量写 V[键] = V[键] || 0（对应它的 terraReloadVariables）；
//   读写直接落在 $ 变量上，加用 +=、减用 -=，不另建嵌套的分表。
// 其余模块一律经 trStock* 进出；酿酒库存为了合并原料，会只读包装 tr_stock_ore_*。


const trStockPrefixKey = "tr_stock_";
const trStockMigrateFlag = "tr_stock_migrated";

/**
 * 用途：从配置数组里取出 id 列表。
 * 职责：仅筛出带非空字符串 id 的条目，不校验 id 的合法性。
 * 参数：list（array）配置数组，可为空。
 * 返回：id 字符串数组；入参不是数组时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：重复 id 会被重复列出，调用方按集合使用，重复不影响结果。
 */
function trListIds(list) {
    const idList = [];
    if (!Array.isArray(list)) return idList;

    for (const entry of list) {
        if (!entry) continue;
        if (typeof entry.id !== "string") continue;
        if (entry.id === "") continue;
        idList.push(entry.id);
    }
    return idList;
}
window.trListIds = trListIds;

/**
 * 用途：在配置或配方函数尚未就绪时安全地取 id 列表。
 * 职责：仅包一层异常兜底，不猜测缺失的分类。
 * 参数：pick（function）返回数组的函数。
 * 返回：pick 的结果；抛错或结果不是数组时返回空数组。
 * 异常：不抛出，异常在内部吞掉。
 * 副作用：无。
 * 前提：无。
 * 风险：配置里的拼写错误会表现为该分类没有键，静默按 0 处理，不会报错。
 */
function trSafeIds(pick) {
    try {
        const picked = pick();
        if (Array.isArray(picked)) return picked;
        return [];
    } catch (error) {
        return [];
    }
}
window.trSafeIds = trSafeIds;

/**
 * 用途：取腌菜与果酱配方的 id 列表。
 * 职责：仅读配方表并取 id，不区分成品类型。
 * 参数：无。
 * 返回：配方 id 字符串数组；配方表未就绪时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：trPickleRecipes 已定义。
 * 风险：成品与代销两张表共用同一批 id，两者的键靠分类名区分。
 */
function trPickleIds() {
    return trSafeIds(() => trPickleRecipes().map(recipe => recipe.id));
}
window.trPickleIds = trPickleIds;

/**
 * 分类清单。库存的键空间就是“分类 × 该分类的 id”。
 * 初始化与旧档迁移都按这张表走，新增品类只在这里加一行。
 */
const trStockCatalog = [
    { cat: "ore", ids: () => trSafeIds(() => trListIds(setup.trSmeltOre.LIST)) },
    { cat: "ingot", ids: () => trSafeIds(() => trListIds(setup.trIngot.LIST)) },
    { cat: "pane", ids: () => ["pane"] },
    { cat: "bottle", ids: () => ["glass_bottle"] },
    { cat: "water", ids: () => ["bottled_water"] },
    { cat: "stained", ids: () => trSafeIds(() => trListIds(setup.trStainedGlass.LIST)) },
    { cat: "gem", ids: () => trSafeIds(() => trListIds(setup.trMineGem.LIST)) },
    { cat: "geode", ids: () => ["geode"] },
    { cat: "mine", ids: () => trSafeIds(() => trListIds(setup.trMineOre.LIST)) },
    { cat: "pickle", ids: trPickleIds },
    { cat: "consign", ids: trPickleIds },
    { cat: "jars", ids: () => ["jars"] },
    {
        cat: "brew",
        ids: () => trSafeIds(() => {
            const baseIds = [
                ...trListIds(setup.trBrewRecipes),
                ...trListIds(setup.trBrewForestRecipes),
            ];
            return [...baseIds, ...baseIds.map(id => `fine:${id}`)];
        }),
    },
    { cat: "goods", ids: () => trSafeIds(() => Object.keys(setup.trForestGoods)) },
    { cat: "seed", ids: () => trSafeIds(() => trListIds(setup.trForestTrees)) },
    { cat: "sapling", ids: () => ["sapling"] },
    { cat: "axe", ids: () => trSafeIds(() => trListIds(setup.trForestAxes)) },
    { cat: "pick", ids: () => trSafeIds(() => trListIds(setup.trPickaxes)) },
    { cat: "beach", ids: () => trSafeIds(() => trListIds(setup.trBeachGoods.LIST)) },
    { cat: "bag", ids: () => trSafeIds(() => trListIds(setup.trBeachGoods.LIST)) },
    { cat: "stone", ids: () => trSafeIds(() => setup.trRanch && setup.trRanch.MATERIALS ? trListIds(setup.trRanch.MATERIALS) : ["stone"]) },
];

/**
 * 用途：算出某件物品的存档键。
 * 职责：仅拼接分类与 id，并把两者里的非字母数字字符换成下划线。
 * 参数：cat（string）分类名，可为空；id（string）物品 id，可为空。
 * 返回：形如 tr_stock_ore_iron 的键名；id 为空时只有前缀与分类。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：两个不同 id 被替换成同一个键时会串数，物品 id 目前都是纯英文，实际不会发生。
 */
function trStockKey(cat, id) {
    const safeCat = String(cat === undefined || cat === null ? "" : cat).replace(/[^0-9A-Za-z_]/g, "_");
    const safeId = String(id === undefined || id === null ? "" : id).replace(/[^0-9A-Za-z_]/g, "_");
    return trStockPrefixKey + safeCat + (safeId ? "_" + safeId : "");
}
window.trStockKey = trStockKey;

/**
 * 用途：读取某件物品的持有数。
 * 职责：仅按键取值并收敛成非负整数，不负责补键。
 * 参数：cat（string）分类名；id（string）物品 id。
 * 返回：非负整数；键不存在或值非法时返回 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：不补键，未初始化的物品读作 0，与“已归零”不可区分。
 */
function trStockGet(cat, id) {
    return trCountInt(V[trStockKey(cat, id)], 0);
}
window.trStockGet = trStockGet;

/**
 * 用途：把某件物品的持有数写成指定值。
 * 职责：仅做取整与非负收敛后写键，不判断业务条件。
 * 参数：cat（string）分类名；id（string）物品 id；amount（number）目标数量，可为小数与负数。
 * 返回：写入后的数量。
 * 异常：不抛出。
 * 副作用：写顶层存档键。
 * 前提：无。
 * 风险：传入负数会被压成 0，调用方若想表达“扣到欠账”不会生效。
 */
function trStockSet(cat, id, amount) {
    const nextAmount = trCountInt(amount, 0);
    V[trStockKey(cat, id)] = nextAmount;
    return nextAmount;
}
window.trStockSet = trStockSet;

/**
 * 用途：给某件物品加数量。
 * 职责：仅做加法写回，不校验上限，也不建表。
 * 参数：cat（string）分类名；id（string）物品 id；amount（number）增加量，先取整。
 * 返回：写入后的数量；增加量取整为 0 时返回当前数量且不写键。
 * 异常：不抛出。
 * 副作用：写顶层存档键。
 * 前提：无。
 * 风险：增加量为负时经 trCountInt 收敛为 0，不会扣减；扣减应调用 trStockTake。
 */
function trStockAdd(cat, id, amount) {
    const addedAmount = trCountInt(amount, 0);
    if (addedAmount === 0) return trStockGet(cat, id);

    const nextAmount = trStockGet(cat, id) + addedAmount;
    V[trStockKey(cat, id)] = nextAmount;
    return nextAmount;
}
window.trStockAdd = trStockAdd;

/**
 * 用途：从某件物品上扣数量，存量不够时整笔不扣。
 * 职责：仅做足额判定与扣减，不给出缺额，也不回滚其他物品。
 * 参数：cat（string）分类名；id（string）物品 id；amount（number）扣除量，先取整。
 * 返回：扣减成功为 true；存量不足为 false，存档不变。
 * 异常：不抛出。
 * 副作用：扣减成功时写顶层存档键。
 * 前提：无。
 * 风险：同一批动作分两次调用时，第二次可能因前一次成功而失败；调用点须一次算好总量。
 */
function trStockTake(cat, id, amount) {
    const takenAmount = trCountInt(amount, 0);
    const ownedAmount = trStockGet(cat, id);

    if (takenAmount === 0) return true;
    if (ownedAmount < takenAmount) return false;

    V[trStockKey(cat, id)] = ownedAmount - takenAmount;
    return true;
}
window.trStockTake = trStockTake;

/**
 * 用途：列出某个分类里还有存量的物品 id。
 * 职责：按分类声明的原始 id 读取存量；不对存档键做反解析，避免 id 中的冒号等字符被键名清洗规则改写。
 * 参数：cat（string）分类名。
 * 返回：数量大于 0 的 id 数组；该分类为空时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：只认分类声明里的 id；配置删除品类后对应存量会被忽略。
 */
function trStockIds(cat) {
    const category = trStockCatalog.find(entry => entry.cat === cat);
    if (!category) return [];

    const idList = [];
    for (const itemId of category.ids()) {
        if (trStockGet(cat, itemId) > 0) idList.push(itemId);
    }
    return idList;
}
window.trStockIds = trStockIds;

/**
 * 用途：把某个分类的存量全部清零。
 * 职责：仅按分类前缀写 0，不删键。
 * 参数：cat（string）分类名。
 * 返回：清零的物品个数。
 * 异常：不抛出。
 * 副作用：写顶层存档键。
 * 前提：无。
 * 风险：不删键，存档里会留下值为 0 的键，与初始化补齐的结果一致。
 */
function trStockZero(cat) {
    const head = trStockKey(cat, "");
    let clearedCount = 0;

    for (const key of Object.keys(V)) {
        if (!key.startsWith(head + "_")) continue;
        V[key] = 0;
        clearedCount += 1;
    }
    return clearedCount;
}
window.trStockZero = trStockZero;

/**
 * 用途：生成林地界面用的货品扁平表。
 * 职责：仅把 goods 分类的顶层键整理成 { id: { amount } }，不读取原版花园。
 * 参数：无。
 * 返回：id 到 { amount } 的对象；无存量时返回空对象。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：只列有存量的条目。
 */
function trStockGoodsFlat() {
    const flat = {};
    for (const itemId of trStockIds("goods")) {
        flat[itemId] = { amount: trStockGet("goods", itemId) };
    }
    return flat;
}
window.trStockGoodsFlat = trStockGoodsFlat;

/**
 * 用途：按配置表把全部库存键补齐成 0。
 * 职责：仅处理缺失与非法值，不改已有数量。
 * 参数：无。
 * 返回：本次补上的键数。
 * 异常：不抛出。
 * 副作用：写顶层存档键。
 * 前提：各配置表已加载；未加载的分类按空表跳过。
 * 风险：配置里删掉的品类不会清理旧键，残留键不计价也不显示。
 */
function trStockEnsure() {
    let filledCount = 0;

    for (const category of trStockCatalog) {
        for (const itemId of category.ids()) {
            const key = trStockKey(category.cat, itemId);
            if (Number.isFinite(V[key])) continue;
            V[key] = 0;
            filledCount += 1;
        }
    }
    return filledCount;
}
window.trStockEnsure = trStockEnsure;

/**
 * 用途：把旧存档里嵌套记录的存量搬到顶层键上。
 * 职责：只做一次性搬迁，不清空旧字段，也不覆盖已有的新值。
 * 参数：无。
 * 返回：实际搬过来的条目数；已经搬过时返回 0。
 * 异常：不抛出。
 * 副作用：写顶层存档键与迁移标记 tr_stock_migrated。
 * 前提：无。
 * 风险：旧字段故意保留不删，若回滚到旧版本，旧版本仍按原字段读，不会丢档。
 */
function trStockMigrate() {
    if (V[trStockMigrateFlag] === true) return 0;

    let movedCount = 0;

    /**
     * 用途：把一个旧条目的数量搬到新键。
     * 职责：仅处理 { amount } 与裸数字两种旧写法。
     * 参数：cat（string）分类名；id（string）物品 id；legacy（any）旧条目。
     * 返回：无。
     * 异常：不抛出。
     * 副作用：可能写顶层存档键。
     * 前提：无。
     * 风险：新键已有非零值时跳过，旧值不会被覆盖。
     */
    const moveOne = (cat, id, legacy) => {
        let legacyAmount = 0;
        if (trIsPlainObject(legacy)) legacyAmount = trCountInt(legacy.amount, 0);
        else legacyAmount = trCountInt(legacy, 0);

        if (legacyAmount <= 0) return;
        if (trStockGet(cat, id) > 0) return;

        V[trStockKey(cat, id)] = legacyAmount;
        movedCount += 1;
    };

    /**
     * 用途：把一张旧分表整体搬进某个分类。
     * 职责：仅遍历分表的键，不校验 cid 是否还在配置里。
     * 参数：cat（string）分类名；table（any）旧分表。
     * 返回：无。
     * 异常：不抛出。
     * 副作用：可能写顶层存档键。
     * 前提：无。
     * 风险：旧表里已下架的品类也会被搬过来，成为不计价不显示的残留键。
     */
    const moveTable = (cat, table) => {
        if (!trIsPlainObject(table)) return;
        for (const itemId of Object.keys(table)) moveOne(cat, itemId, table[itemId]);
    };

    // 旧结构声明：父对象、分表字段、新分类；父对象为空表示直接读 V。
    const tableSources = [
        ["tr_smelt", "ore", "ore"],
        ["tr_smelt", "ingot", "ingot"],
        ["tr_glass", "stained", "stained"],
        ["tr_jewel", "gem", "gem"],
        ["tr_mine", "stock", "mine"],
        ["tr_pickle", "stock", "pickle"],
        ["tr_pickle", "consign", "consign"],
        ["tr_brew", "stock", "brew"],
        ["tr_forest", "stock", "goods"],
        ["tr_forest", "seeds", "seed"],
        ["tr_forest", "axes", "axe"],
        ["tr_beach", "stock", "beach"],
        ["tr_beach", "bag", "bag"],
        ["", "foodstuff", "goods"],
    ];
    for (const [parentName, fieldName, category] of tableSources) {
        const parent = parentName ? V[parentName] : V;
        if (!trIsPlainObject(parent)) continue;
        moveTable(category, parent[fieldName]);
    }

    // 旧结构里的单值条目：父对象、字段、新分类、物品 id。
    const valueSources = [
        ["tr_glass", "pane", "pane", "pane"],
        ["tr_pickle", "jars", "jars", "jars"],
        ["tr_forest", "saplings", "sapling", "sapling"],
    ];
    for (const [parentName, fieldName, category, itemId] of valueSources) {
        const parent = V[parentName];
        if (!trIsPlainObject(parent)) continue;
        moveOne(category, itemId, parent[fieldName]);
    }

    V[trStockMigrateFlag] = true;
    return movedCount;
}
window.trStockMigrate = trStockMigrate;

/**
 * 用途：库存在存档就绪时的一次性入口。
 * 职责：先搬旧档，再按配置补齐，顺序不可颠倒。
 * 参数：无。
 * 返回：{ moved, filled } 两个计数，便于排查。
 * 异常：不抛出。
 * 副作用：写顶层存档键与迁移标记。
 * 前提：无。
 * 风险：先说补齐再迁移会把旧值当成“已有值”而跳过搬迁，因此本函数内部固定为先迁移。
 */
function trStockBoot() {
    const movedCount = trStockMigrate();
    const filledCount = trStockEnsure();
    return { moved: movedCount, filled: filledCount };
}
window.trStockBoot = trStockBoot;

const trStockCanRegisterModule = typeof maplebirch !== "undefined"
    && maplebirch
    && typeof maplebirch.define === "function";

if (trStockCanRegisterModule) {
    maplebirch.define("mod.stock", {
        dependencies: [],
        Init() {
            trStockBoot();
        },
        loadInit() {
            trStockBoot();
        },
    });
}
