// 腌菜与果酱的状态、配方生成、制作与跨天结算。配方由主料名单与成品类型两组配置生成，
// id 固定为 `kind:主料` 两段（jam:strawberry、pickle:cabbage），第三段不参与解析。


/**
 * 用途：把腌菜配方 id 拆成成品类型与主料键。
 * 职责：仅按第一个冒号切分，不校验主料是否可用。
 * 参数：recipeId（any）配方 id，可为空。
 * 返回：{ kind, mainKey }；缺少冒号或冒号在开头时返回 null。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：主料键含冒号时只切第一个冒号，其余部分整体作为主料键。
 */
function trSplitRecipeId(recipeId) {
    const idText = String(recipeId || "");
    const separatorIndex = idText.indexOf(":");
    if (separatorIndex < 1) return null;

    return {
        kind: idText.slice(0, separatorIndex),
        mainKey: idText.slice(separatorIndex + 1),
    };
}
window.trSplitRecipeId = trSplitRecipeId;

/**
 * 用途：判断腌菜配方 id 是否有效。
 * 职责：仅按成品类型与主料名单校验，不负责原料登记。
 * 参数：recipeId（any）配方 id。
 * 返回：类型存在于 setup.trPickleSources 且主料在该类型名单内时返回 true，否则返回 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trPickleSources 已定义。
 * 风险：名单缩减后旧存档中的对应条目在下次 ensure 时被删除。
 */
function trPickleRecipeExists(recipeId) {
    const parsedId = trSplitRecipeId(recipeId);
    if (!parsedId) return false;

    const allowedIngredientKeys = setup.trPickleSources[parsedId.kind];
    if (!Array.isArray(allowedIngredientKeys)) return false;
    return allowedIngredientKeys.includes(parsedId.mainKey);
}
window.trPickleRecipeExists = trPickleRecipeExists;

/**
 * 用途：清洗在坛批次列表并补齐缺省值。
 * 职责：仅做逐条重建，不负责合并同日批次。
 * 参数：readyList（any）在坛批次数组，可为空。
 * 返回：新的批次数组，元素为 { id, count, day }；输入不是数组时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：数量为 0 的批次被丢弃，不保留占位。
 */
function trNormalizeReadyBatches(readyList) {
    const normalizedBatches = [];
    if (!Array.isArray(readyList)) return normalizedBatches;

    const today = trToday();
    for (const queuedBatch of readyList) {
        if (!queuedBatch) continue;
        if (!trPickleRecipeExists(queuedBatch.id)) continue;

        const batchCount = trCountInt(queuedBatch.count, 0);
        if (batchCount <= 0) continue;

        const readyDay = trNum(queuedBatch.day, today);
        normalizedBatches.push({ id: queuedBatch.id, count: batchCount, day: readyDay });
    }
    return normalizedBatches;
}
window.trNormalizeReadyBatches = trNormalizeReadyBatches;

/**
 * 用途：取得可用的腌菜存档，缺失字段按缺省值补齐。
 * 职责：仅负责阶段、罐数、烘干机标记、三张表与四个计数的归一，清洗细节在 trNormalizeReadyBatches 内。
 * 参数：无。
 * 返回：V.tr_pickle 对象。
 * 异常：不抛出。
 * 副作用：写 V.tr_pickle 及其中的 stage、dryer、ready 与计数；空罐、成品与代售数量走统一库存层。
 * 前提：无。
 * 风险：每次调用都清洗三张表，配方名单变更后旧条目被删除且没有备份。
 */
function trPickleEnsure() {
    if (!trIsPlainObject(V.tr_pickle)) V.tr_pickle = {};
    const pickle = V.tr_pickle;

    pickle.stage = [0, 1, 2].includes(trNum(pickle.stage, 0)) ? trNum(pickle.stage, 0) : 0;
    pickle.ready = trNormalizeReadyBatches(pickle.ready);

    trEnsureFields(pickle, [
        ["dryer", "nonneg", 0],
        ["sold", "nonneg", 0],
        ["consignDay", "nonneg", 0],
        ["stallDay", "nonneg", 0],
        ["stallSold", "nonneg", 0],
    ]);
    return pickle;
}
window.trPickleEnsure = trPickleEnsure;

/**
 * 用途：按主料名单与成品类型生成全部腌菜配方。
 * 职责：仅负责生成配方结构，不负责定价与缓存。
 * 参数：无。
 * 返回：配方数组，元素含 id、kind、kindName、cn_name、days、unit、needsJar、ings。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trPickleSources、setup.trPickleKinds、setup.trMineOre 与两张原料表已定义。
 * 风险：主料未在原料表登记时该配方被跳过，没有提示。
 */
function trBuildRecipes() {
    const ingredientTable = { ...setup.trBrewIngredients, ...setup.trBrewForestIngredients };
    // 矿场的煤作为烘干的辅料，名目与牌价取自矿石表。矿石存放在矿场仓库，读取通道见 酿酒库存.js。
    for (const ore of setup.trMineOre.LIST) {
        ingredientTable[ore.id] = { cn_name: ore.cn_name, cost: ore.price };
    }

    const recipeList = [];

    for (const kind of Object.keys(setup.trPickleSources)) {
        const kindConfig = setup.trPickleKinds[kind];
        if (!kindConfig) continue;

        for (const mainKey of setup.trPickleSources[kind]) {
            const mainIngredient = ingredientTable[mainKey];
            if (!mainIngredient) continue;

            const ingredients = [{
                key: mainKey,
                cn_name: mainIngredient.cn_name,
                cost: mainIngredient.cost,
                count: trNum(kindConfig.mainCount, 1),
            }];

            for (const auxiliaryKey of Object.keys(kindConfig.aux)) {
                const auxiliaryIngredient = ingredientTable[auxiliaryKey];
                if (!auxiliaryIngredient) continue;

                const auxiliaryEntry = {
                    key: auxiliaryKey,
                    cn_name: auxiliaryIngredient.cn_name,
                    cost: auxiliaryIngredient.cost,
                    count: kindConfig.aux[auxiliaryKey],
                };

                const alternativeKeys = Object.keys(kindConfig.auxAlt || {});
                const alternativeKey = alternativeKeys[0];
                if (alternativeKey) {
                    const alternativeIngredient = ingredientTable[alternativeKey];
                    if (alternativeIngredient) {
                        auxiliaryEntry.alt = {
                            key: alternativeKey,
                            cn_name: alternativeIngredient.cn_name,
                            cost: alternativeIngredient.cost,
                            count: kindConfig.auxAlt[alternativeKey],
                        };
                    }
                }
                ingredients.push(auxiliaryEntry);
            }

            recipeList.push({
                id: kind + ":" + mainKey,
                kind,
                kindName: kindConfig.cn_name,
                cn_name: mainIngredient.cn_name + kindConfig.suffix,
                days: kindConfig.days,
                unit: kindConfig.unit,
                needsJar: kindConfig.needsJar === true,
                ings: ingredients,
            });
        }
    }
    return recipeList;
}
window.trBuildRecipes = trBuildRecipes;

let trPickleRecipeCache = null;

/**
 * 用途：取腌菜配方列表。
 * 职责：仅负责首次生成与缓存，不负责过滤。
 * 参数：无。
 * 返回：配方数组。
 * 异常：不抛出。
 * 副作用：首次调用写入模块内缓存 trPickleRecipeCache。
 * 前提：无。
 * 风险：缓存没有失效机制，配方名单改动需重载页面。
 */
function trPickleRecipes() {
    if (!trPickleRecipeCache) trPickleRecipeCache = trBuildRecipes();
    return trPickleRecipeCache;
}
window.trPickleRecipes = trPickleRecipes;

/**
 * 用途：按 id 找腌菜配方。
 * 职责：仅做线性查找，不负责 id 解析。
 * 参数：recipeId（string）配方 id。
 * 返回：配方对象；没有匹配时返回 null。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：配方列表已生成。
 * 风险：线性查找，配方多时每次调用都完整遍历。
 */
function trFindRecipe(recipeId) {
    for (const recipe of trPickleRecipes()) {
        if (recipe.id === recipeId) return recipe;
    }
    return null;
}
window.trFindRecipe = trFindRecipe;

let trPickleQuoteCache = new Map();
let trPickleCachedScienceLevel = null;

/**
 * 用途：按配方 id 给出成品单价与详情。
 * 职责：仅负责成本、类别的定价口径与科学加成计算，不负责库存与制作。
 * 参数：recipeId（string）配方 id。
 * 返回：报价对象，含 unit 与 needsJar；配方不存在时返回 null。
 * 异常：不抛出。
 * 副作用：科学值变化时清空模块内报价缓存。
 * 前提：setup.trPickle、setup.trPickleGate 与 setup.trPickleKinds 的 price 字段已定义。
 * 风险：缓存以科学值为失效条件，其他影响价格的字段变化不触发重算。
 */
function trPickleQuote(recipeId) {
    const scienceLevel = trNum(V.science, 0);
    if (scienceLevel !== trPickleCachedScienceLevel) {
        trPickleQuoteCache.clear();
        trPickleCachedScienceLevel = scienceLevel;
    }

    const cacheKey = String(recipeId);
    if (trPickleQuoteCache.has(cacheKey)) return trPickleQuoteCache.get(cacheKey);

    const recipe = trFindRecipe(recipeId);
    if (!recipe) return null;

    let materialCostPerBottle = 0;
    for (const ingredient of recipe.ings) {
        const lineCost = ingredient.cost * ingredient.count;
        materialCostPerBottle += lineCost;
    }

    const priceRule = setup.trPickleKinds[recipe.kind].price;
    const flatCost = trNum(priceRule.flat, 0);
    const markup = trNum(priceRule.markup, 1);
    const basePrice = (materialCostPerBottle + flatCost) * markup;

    let priceMultiplier = 1;
    if (priceRule.science !== false) {
        const pickleConfig = setup.trPickle;
        const skillGate = setup.trPickleGate.minSkill;
        const scienceOffset = scienceLevel - skillGate;
        const rawScienceBonus = scienceOffset / pickleConfig.scienceScale;
        const scienceBonus = Math.max(0, rawScienceBonus);
        const cappedScienceBonus = Math.min(pickleConfig.scienceBonusCap, scienceBonus);
        priceMultiplier = 1 + cappedScienceBonus;
    }

    const rawPrice = basePrice * priceMultiplier;
    const finalPrice = Math.ceil(rawPrice);

    const quote = {
        id: recipe.id,
        cn_name: recipe.cn_name,
        kind: recipe.kind,
        kindName: recipe.kindName,
        days: recipe.days,
        unit: recipe.unit,
        needsJar: recipe.needsJar,
        ings: recipe.ings,
        price: finalPrice,
    };
    trPickleQuoteCache.set(cacheKey, quote);
    return quote;
}
window.trPickleQuote = trPickleQuote;

/**
 * 用途：算出家政手艺当前所处的档位序号。
 * 职责：仅做档位换算与上下限夹取，不负责档位内容。
 * 参数：无。
 * 返回：0 到档位表末位之间的整数。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trPickleSkillCaps 非空。
 * 风险：档位表为空时返回 -1，调用点索引得到 undefined。
 */
function trPickleSkillTier() {
    const skillCaps = setup.trPickleSkillCaps;
    const housekeeping = trNum(V.housekeeping, 0);
    const skillOffset = housekeeping - setup.trPickleGate.minSkill;
    const tierProgress = skillOffset / setup.trPickle.skillStep;
    const flooredTier = Math.floor(tierProgress);
    const nonNegativeTier = Math.max(0, flooredTier);
    const topTierIndex = skillCaps.length - 1;
    return Math.min(nonNegativeTier, topTierIndex);
}
window.trPickleSkillTier = trPickleSkillTier;

/**
 * 用途：算出一项原料能凑出的份数。
 * 职责：仅合并主料与替代料后整除，不负责空罐与档位。
 * 参数：ingredient（object）原料条目，含 key、count 与可选的 alt。
 * 返回：份数，向下取整。
 * 异常：不抛出。
 * 前提：ingredient 由 trPickleQuote 产出。
 * 风险：替代料与主料的单份用量不同时仍按同一份数计，可能与实际扣减不一致。
 */
function trIngredientCapacity(ingredient) {
    let availableAmount = trBrewIngredientCount(ingredient.key);
    if (ingredient.alt) availableAmount += trBrewIngredientCount(ingredient.alt.key);
    return Math.floor(availableAmount / ingredient.count);
}
window.trIngredientCapacity = trIngredientCapacity;

/**
 * 用途：算出一锅最多能做的份数。
 * 职责：仅取单批上限、原料两者的最小值，不负责制作。单批上限取自烘干机台数与每台容量，或手艺档位与空罐。
 * 参数：recipeId（string）配方 id。
 * 返回：可做份数；配方不存在、烘干机未装好或空罐用尽时为 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：果酱与腌菜的档位表为空时读取 count 抛 TypeError。
 */
function trPickleMaxMake(recipeId) {
    const recipeQuote = trPickleQuote(recipeId);
    if (!recipeQuote) return 0;

    let ingredientLimit = Infinity;
    for (const ingredient of recipeQuote.ings) {
        const capacity = trIngredientCapacity(ingredient);
        ingredientLimit = Math.min(ingredientLimit, capacity);
    }

    const pickle = trPickleEnsure();
    let sizeLimit = 0;
    if (recipeQuote.needsJar) {
        const skillTier = trPickleSkillTier();
        const skillLimit = setup.trPickleSkillCaps[skillTier].count;
        sizeLimit = Math.min(skillLimit, trStockGet("jars", "jars"));
    } else if (pickle.dryer > 0) {
        sizeLimit = pickle.dryer * setup.trDryer.perMachine;
    }

    const smallestLimit = Math.min(sizeLimit, ingredientLimit);
    const maxCount = Math.max(0, smallestLimit);
    return maxCount;
}
window.trPickleMaxMake = trPickleMaxMake;

/**
 * 用途：给出当前做不了的原因名称。
 * 职责：仅返回名词，不组句，不负责判断是否真的做不了。
 * 参数：recipeId（string）配方 id。
 * 返回：“空罐”、“烘干机”、某项主料名或空字符串。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：判定顺序与 trPickleMaxMake 不完全一致，返回值用于文案替换。
 */
function trPickleLackOf(recipeId) {
    const recipeQuote = trPickleQuote(recipeId);
    if (!recipeQuote) return "";

    const pickle = trPickleEnsure();
    if (recipeQuote.needsJar) {
        if (trStockGet("jars", "jars") <= 0) return "空罐";
    } else if (pickle.dryer <= 0) {
        return "烘干机";
    }

    for (const ingredient of recipeQuote.ings) {
        const capacity = trIngredientCapacity(ingredient);
        if (capacity > 0) continue;
        return ingredient.cn_name;
    }
    return "";
}
window.trPickleLackOf = trPickleLackOf;

/**
 * 用途：按制作数量规划主料与替代料的扣减。
 * 职责：仅生成扣减清单，不负责执行扣减。
 * 参数：ingredients（array）配方原料数组；makeCount（number）计划制作的数量。
 * 返回：扣减清单数组，元素含 key、cn_name、count；凑不齐时返回 null。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：makeCount 为正整数。
 * 风险：主料优先扣减、替代料补差额，两种料的实际消耗比例随库存变化。
 */
function trPlanIngredientTake(ingredients, makeCount) {
    const takeList = [];

    for (const ingredient of ingredients) {
        let remainingNeed = ingredient.count * makeCount;

        const ownedAmount = trBrewIngredientCount(ingredient.key);
        const ownTake = Math.min(ownedAmount, remainingNeed);
        if (ownTake > 0) {
            takeList.push({ key: ingredient.key, cn_name: ingredient.cn_name, count: ownTake });
        }
        remainingNeed -= ownTake;

        if (remainingNeed > 0 && ingredient.alt) {
            const altOwnedAmount = trBrewIngredientCount(ingredient.alt.key);
            const altTake = Math.min(altOwnedAmount, remainingNeed);
            if (altTake > 0) {
                takeList.push({
                    key: ingredient.alt.key,
                    cn_name: ingredient.alt.cn_name,
                    count: altTake,
                });
            }
            remainingNeed -= altTake;
        }

        if (remainingNeed > 0) return null;
    }
    return takeList;
}
window.trPlanIngredientTake = trPlanIngredientTake;

/**
 * 用途：把新批次并入在坛列表。
 * 职责：仅按配方式与到期日合并，不负责数量校验。
 * 参数：pickle（object）腌菜存档；recipeId（string）配方 id；makeCount（number）瓶数；readyDay（number）到期日。
 * 返回：无。
 * 异常：不抛出。pickle 缺少 ready 时抛 TypeError。
 * 副作用：修改 pickle.ready 中已有批次的数量，或向该数组追加。
 * 前提：pickle 由 trPickleEnsure 产出。
 * 风险：配方与到期日都相同的两批被合并，玩家无法区分两次制作。
 */
function trMergeReadyBatch(pickle, recipeId, makeCount, readyDay) {
    for (const queuedBatch of pickle.ready) {
        const isSameBatch = queuedBatch.id === recipeId && queuedBatch.day === readyDay;
        if (!isSameBatch) continue;

        queuedBatch.count += makeCount;
        return;
    }

    pickle.ready.push({ id: recipeId, count: makeCount, day: readyDay });
}
window.trMergeReadyBatch = trMergeReadyBatch;

/**
 * 用途：制作一批果酱、腌菜或蘑菇干。
 * 职责：仅负责校验、扣料、扣罐与入炉，不负责定价与销售。占用空罐的类别才扣罐，其余类别只受机器容量限制。
 * 参数：recipeId（string）配方 id；requestedCount（any）请求份数，可为空，为空表示做满。
 * 返回：结果对象；阶段未解锁、配方无效、缺料、请求数为 0 时返回对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写统一库存层的 jars 分类与 pickle.ready，扣减原料库存。
 * 前提：无。
 * 风险：请求数超过上限时按上限制作，结果码的 capped 字段给出该上限。
 */
function trPickleMake(recipeId, requestedCount) {
    const pickle = trPickleEnsure();
    if (pickle.stage < 1) return trSetActionResult("pickle.noStage");

    const recipeQuote = trPickleQuote(recipeId);
    if (!recipeQuote) return trSetActionResult("pickle.noRecipe");

    const maxCount = trPickleMaxMake(recipeId);
    if (maxCount <= 0) return trSetActionResult("pickle.lack", { lack: trPickleLackOf(recipeId) });

    let requestedTotal = maxCount;
    if (requestedCount !== undefined && requestedCount !== null) {
        requestedTotal = trCountInt(requestedCount, 0);
    }
    if (requestedTotal <= 0) return trSetActionResult("pickle.ask");

    const makeCount = Math.min(maxCount, requestedTotal);

    const takeList = trPlanIngredientTake(recipeQuote.ings, makeCount);
    if (!takeList) return trSetActionResult("pickle.noIngredients");
    if (!trBrewTakeIngredients(takeList)) return trSetActionResult("pickle.noIngredients");

    let jarsAfterMake = null;
    if (recipeQuote.needsJar) {
        jarsAfterMake = trStockTake("jars", "jars", makeCount) ? trStockGet("jars", "jars") : 0;
    }

    const startDay = trToday();
    const readyDay = startDay + recipeQuote.days;
    trMergeReadyBatch(pickle, recipeId, makeCount, readyDay);

    let cappedCount = 0;
    if (makeCount < requestedTotal) cappedCount = maxCount;

    return trSetActionResult("pickle.made", {
        cn_name: recipeQuote.cn_name,
        count: makeCount,
        unit: recipeQuote.unit,
        days: recipeQuote.days,
        capped: cappedCount,
        jars: jarsAfterMake,
    });
}
window.trPickleMake = trPickleMake;

/**
 * 用途：把到期的在坛批次挑出来。
 * 职责：仅按日期分组，不负责收进成品。
 * 参数：pickle（object）腌菜存档；today（number）当天序号。
 * 返回：到期批次数组，同时把 pickle.ready 替换为未到期部分。
 * 异常：不抛出。
 * 副作用：写 pickle.ready。
 * 前提：pickle 由 trPickleEnsure 产出。
 * 风险：无。
 */
function trCollectDueBatches(pickle, today) {
    const dueBatches = [];
    const pendingBatches = [];
    for (const queuedBatch of pickle.ready) {
        const isDue = queuedBatch.day <= today;
        if (isDue) dueBatches.push(queuedBatch);
        else pendingBatches.push(queuedBatch);
    }
    pickle.ready = pendingBatches;
    return dueBatches;
}
window.trCollectDueBatches = trCollectDueBatches;

/**
 * 用途：把到期批次的数量累加进成品库存。
 * 职责：仅做累加，不负责删除批次。
 * 参数：pickle（object）腌菜存档；dueBatches（array）到期批次数组。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写统一库存层的 pickle 分类。
 * 前提：dueBatches 由 trCollectDueBatches 产出。
 * 风险：旧档的 pickle.stock 只在迁移时读取一次，此处不再回写旧字段。
 */
function trCollectDueIntoStock(pickle, dueBatches) {
    for (const dueBatch of dueBatches) {
        const storedAmount = trStockGet("pickle", dueBatch.id);
        const newAmount = storedAmount + dueBatch.count;
        trStockSet("pickle", dueBatch.id, newAmount);
    }
}
window.trCollectDueIntoStock = trCollectDueIntoStock;

/**
 * 用途：执行一天一次的代卖。
 * 职责：仅按单日上限与分成比例结算，不负责到期批次。
 * 参数：pickle（object）腌菜存档；today（number）当天序号。
 * 返回：{ soldBottles, income }。
 * 异常：不抛出。配方失效时 recipeQuote 为 null，读取 price 抛 TypeError。
 * 副作用：写统一库存层的 consign 分类、consignDay、sold，写 V.money。
 * 前提：setup.trPickle.consign 已定义。
 * 风险：卖空的键被删除，遍历顺序决定先卖哪种，收益因此不同。
 */
function trRunConsignmentSale(pickle, today) {
    const saleResult = { soldBottles: 0, income: 0 };
    if (pickle.consignDay === today) return saleResult;

    pickle.consignDay = today;

    const consignConfig = setup.trPickle.consign;
    let remainingQuota = consignConfig.perDay;

    for (const recipeId of trStockIds("consign")) {
        if (remainingQuota <= 0) break;

        const consignedAmount = trStockGet("consign", recipeId);
        const takenAmount = Math.min(consignedAmount, remainingQuota);
        if (takenAmount <= 0) continue;

        const consignAfterSale = Math.max(0, consignedAmount - takenAmount);
        trStockSet("consign", recipeId, consignAfterSale);

        remainingQuota -= takenAmount;

        const recipeQuote = trPickleQuote(recipeId);
        const unitIncomeRaw = recipeQuote.price * consignConfig.rate;
        const unitIncome = Math.round(unitIncomeRaw);
        const batchIncome = unitIncome * takenAmount;

        saleResult.soldBottles += takenAmount;
        saleResult.income += batchIncome;
    }

    if (saleResult.soldBottles > 0) {
        trMoneyAdd(saleResult.income);
        pickle.sold += saleResult.soldBottles;
    }
    return saleResult;
}
window.trRunConsignmentSale = trRunConsignmentSale;

/**
 * 用途：结算到期的在坛批次并执行一次代卖。
 * 职责：仅负责收成与代卖两步，不负责提示以外的界面。
 * 参数：无。
 * 返回：本次收进库存的瓶数。
 * 异常：不抛出。
 * 副作用：写 V.tr_pickle 的 ready、stock、consign 与计数，写 V.money，写 V.tr_flash。
 * 前提：无。
 * 风险：每日只应由时间事件调用一次，重复调用依赖 consignDay 与到期判定去重。
 */
function trPickleSettle() {
    const pickle = trPickleEnsure();
    const today = trToday();

    const dueBatches = trCollectDueBatches(pickle, today);
    if (dueBatches.length > 0) trCollectDueIntoStock(pickle, dueBatches);

    const saleResult = trRunConsignmentSale(pickle, today);

    if (dueBatches.length > 0 || saleResult.soldBottles > 0) {
        const dueRows = [];
        for (const dueBatch of dueBatches) {
            const batchQuote = trPickleQuote(dueBatch.id);
            dueRows.push({ cn_name: batchQuote.cn_name, count: dueBatch.count, unit: batchQuote.unit });
        }
        trSetActionResult("pickle.settled", {
            due: dueRows,
            sold: saleResult.soldBottles,
            income: saleResult.income,
        });
    }

    let harvestedBottles = 0;
    for (const dueBatch of dueBatches) harvestedBottles += dueBatch.count;
    return harvestedBottles;
}
window.trPickleSettle = trPickleSettle;

/**
 * 用途：解锁腌菜线并发放初始罐子。
 * 职责：仅写阶段与罐数，不负责界面提示。
 * 参数：无。
 * 返回：pickle 对象。
 * 异常：不抛出。
 * 副作用：写 pickle.stage 与统一库存层的 jars 分类。
 * 前提：无。
 * 风险：已解锁时提前返回，不补发罐子。
 */
function trPickleUnlock() {
    const pickle = trPickleEnsure();
    if (pickle.stage > 0) return pickle;

    pickle.stage = 1;
    trStockAdd("jars", "jars", setup.trPickle.giftJars);
    return pickle;
}
window.trPickleUnlock = trPickleUnlock;

/**
 * 用途：列出解锁腌菜线尚缺的条件。
 * 职责：仅做条件比对与文案收集，不负责解锁动作。
 * 参数：无。
 * 返回：缺项文案数组；全部满足时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trPickleGate 已定义。
 * 风险：两项 intro 标记任一为 1 即视为满足，与“在摊前消费过”的语义存在偏差。
 */
function trPickleGateCheck() {
    const gateConfig = setup.trPickleGate;
    const missingRequirements = [];

    const housekeeping = trNum(V.housekeeping, 0);
    if (housekeeping < gateConfig.minSkill) missingRequirements.push("家政的手艺还没到家（要到 C 档）");

    const science = trNum(V.science, 0);
    if (science < gateConfig.minSkill) missingRequirements.push("腌渍里那点道理还没弄明白（要到 C 档）");

    let robinLove = 0;
    if (window.C) {
        if (window.C.npc) {
            if (window.C.npc.Robin) robinLove = trNum(window.C.npc.Robin.love, 0);
        }
    }
    if (robinLove < gateConfig.minLove) missingRequirements.push("和罗宾的交情还不够");

    if (V.robinlemonadeintro !== 1 && V.robinchocolateintro !== 1) {
        missingRequirements.push("还没在罗宾的摊前站过");
    }
    return missingRequirements;
}
window.trPickleGateCheck = trPickleGateCheck;

/**
 * 用途：判断是否有已到期的在坛批次。
 * 职责：仅按日期比较，不负责数量。
 * 参数：pickle（object）腌菜存档；today（number）当天序号。
 * 返回：存在到期批次时返回 true，否则返回 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：pickle 由 trPickleEnsure 产出。
 * 风险：无。
 */
function trHasDueBatch(pickle, today) {
    for (const queuedBatch of pickle.ready) {
        if (queuedBatch.day <= today) return true;
    }
    return false;
}
window.trHasDueBatch = trHasDueBatch;

// 注册每日结算、漏结算补算，以及罗宾房门口、海滩与公园摊位、超市货架的挂载点。
maplebirch.define("mod.pickle", {
    dependencies: [],
    // 注册每日结算与当日补算的结算闸门。
    Init() {
        maplebirch.dynamic.regTimeEvent("onDay", "tr:pickleDaily", {
            action: () => trPickleSettle(),
        });

        // 补算漏结算：到期未收或代卖额度当日未用完，两种情况都触发一次结算。
        maplebirch.dynamic.regStateEvent("gate", "tr:pickleDay", {
            cond: () => {
                const pickle = trPickleEnsure();
                const today = trToday();
                if (trHasDueBatch(pickle, today)) return true;

                const consignPending = pickle.consignDay !== today;
                const hasConsignedStock = trStockIds("consign").length > 0;
                return consignPending && hasConsignedStock;
            },
            action: () => trPickleSettle(),
            priority: 21,
        });

        // 罗宾房门口按三个阶段分别挂载：条件已足未解锁、已解锁、条件不足。
        maplebirch.dynamic.regStateEvent("append", "tr:pickleInvite", {
            output: "trPickleInvite",
            cond: () => {
                if (trPickleEnsure().stage !== 0) return false;
                if (window.getRobinLocation() !== "orphanage") return false;
                return trPickleGateCheck().length === 0;
            },
            extra: { passage: ["Robin's Room Entrance"] },
        });

        maplebirch.dynamic.regStateEvent("append", "tr:pickleEntry", {
            output: "trPickleEntry",
            cond: () => {
                if (trPickleEnsure().stage < 1) return false;
                return window.getRobinLocation() === "orphanage";
            },
            extra: { passage: ["Robin's Room Entrance"] },
        });

        // 摊位在开摊时段且库中有成品时出现，海滩与公园共用同一段落。
        maplebirch.dynamic.regStateEvent("append", "tr:pickleStall", {
            output: "trPickleStall",
            cond: () => {
                const pickle = trPickleEnsure();
                if (pickle.stage < 1) return false;
                if (!trPickleStallOpen()) return false;
                return trStockIds("pickle").length > 0;
            },
            extra: { passage: ["Beach", "Park"] },
        });

        // 超市的空罐货架，解锁后显示。
        maplebirch.dynamic.regStateEvent("append", "tr:pickleJars", {
            output: "trPickleJars",
            cond: () => trPickleEnsure().stage >= 1,
            extra: { passage: ["Supermarket"] },
        });

        maplebirch.dynamic.regStateEvent("append", "tr:pickleHint", {
            output: "trPickleHint",
            cond: () => {
                if (trPickleEnsure().stage !== 0) return false;
                if (window.getRobinLocation() !== "orphanage") return false;
                return trPickleGateCheck().length > 0;
            },
            extra: { passage: ["Robin's Room Entrance"] },
        });
    },
});
