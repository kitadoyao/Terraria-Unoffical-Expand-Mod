// 报价的唯一来源。零售价 = 每瓶分摊成本 × costMarkup × 当天行情。
// 同一张酒谱只有一个价，吧台按这个价现钱收。


let trBrewIngredientCache = null;

/**
 * 用途：取酿酒原料的合并配置表。
 * 职责：仅负责合并两张原料表并缓存，不负责筛选与校验。
 * 参数：无。
 * 返回：合并后的原料对象，以物产 id 为键。
 * 异常：不抛出。
 * 副作用：首次调用写入模块内缓存 trBrewIngredientCache。
 * 前提：setup.trBrewIngredients 与 setup.trBrewForestIngredients 已定义。
 * 风险：缓存没有失效机制，运行期改动原料表不会反映到后续调用。
 */
function trBrewAllIngredients() {
    if (!trBrewIngredientCache) {
        trBrewIngredientCache = { ...setup.trBrewIngredients, ...setup.trBrewForestIngredients };
    }
    return trBrewIngredientCache;
}
window.trBrewAllIngredients = trBrewAllIngredients;

/**
 * 用途：算出一批酒的进项与利润。
 * 职责：仅做乘除与取整，不负责单价来源。
 * 参数：retailPrice（number）零售单价；bottlesPerBatch（number）单批瓶数；materialCost（number）整批原料成本。
 * 返回：{ batchIncome, profit, margin }，margin 为百分比整数。
 * 异常：不抛出。batchIncome 为 0 时 margin 为 NaN。
 * 副作用：无。
 * 前提：bottlesPerBatch 大于 0。
 * 风险：单批瓶数为 0 时利润率是 NaN，进入文案会显示为 NaN。
 */
function trBrewQuoteEconomics(retailPrice, bottlesPerBatch, materialCost) {
    const batchIncome = retailPrice * bottlesPerBatch;
    const profit = batchIncome - materialCost;

    const rawMargin = profit / batchIncome;
    const marginPercent = rawMargin * 100;
    const margin = Math.round(marginPercent);

    return { batchIncome, profit, margin };
}
window.trBrewQuoteEconomics = trBrewQuoteEconomics;

/**
 * 用途：按基础配方 id 找到配方配置。
 * 职责：仅在普通与林地两张配方表里查找，不负责 id 解析。
 * 参数：baseId（string）基础配方 id。
 * 返回：配方配置对象；两张表都没有时返回 undefined。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：两张配方表已定义。
 * 风险：两张表出现同 id 时取普通表的那条，林地表的那条不可达。
 */
function trFindRecipeConfig(baseId) {
    const normalRecipe = setup.trBrewRecipes.find(recipe => recipe.id === baseId);
    if (normalRecipe) return normalRecipe;
    return setup.trBrewForestRecipes.find(recipe => recipe.id === baseId);
}
window.trFindRecipeConfig = trFindRecipeConfig;

/**
 * 用途：判断配方 id 是否有效。
 * 职责：仅判断配方配置是否存在，不负责原料登记。
 * 参数：recipeId（string）配方 id。
 * 返回：能解析且能找到配置时返回 true，否则返回 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：原料未登记时仍返回 true，问题在报价阶段才暴露。
 */
function trBrewRecipeExists(recipeId) {
    return Boolean(trFindRecipeConfig(recipeId));
}
window.trBrewRecipeExists = trBrewRecipeExists;

// 报价缓存。键为传入的原始 id，值为算好的报价对象。
const trBrewQuoteCache = new Map();

/**
 * 用途：按配方 id 给出完整报价。
 * 职责：仅负责成本核算、定价与缓存，不负责当天行情与库存。
 * 参数：recipeId（string）配方 id，可为空。
 * 返回：报价对象；配方不存在时返回 null。
 * 异常：配方引用未登记原料时抛 Error。
 * 副作用：写入模块内报价缓存。
 * 前提：setup.trBrewPricing、setup.trBrew 与两张原料表已定义。
 * 风险：抛错会中断调用点所在段落；缓存没有失效机制，配置改动需重载页面。
 */
function trBrewQuote(recipeId) {
    const cacheKey = String(recipeId);
    if (trBrewQuoteCache.has(cacheKey)) return trBrewQuoteCache.get(cacheKey);

    const recipeConfig = trFindRecipeConfig(cacheKey);
    if (!recipeConfig) return null;

    const requireIngredient = itemKey => {
        const registeredIngredient = setup.trBrewIngredients[itemKey];
        if (registeredIngredient) return registeredIngredient;

        const forestIngredient = setup.trBrewForestIngredients[itemKey];
        if (forestIngredient) return forestIngredient;

    throw new Error("配方 " + recipeId + " 引用了未登记原料：" + itemKey);
    };

    const pricing = setup.trBrewPricing;
    const bottlesPerBatch = setup.trBrew.bottlesPerBatch;

    let materialCost = 0;
    const ingredientRows = [];
    for (const [itemKey, itemCount] of Object.entries(recipeConfig.ings)) {
        const ingredientConfig = requireIngredient(itemKey);
        const lineCost = ingredientConfig.cost * itemCount;
        materialCost += lineCost;
        ingredientRows.push({
            key: itemKey,
            cn_name: ingredientConfig.cn_name,
            source: ingredientConfig.source,
            cost: ingredientConfig.cost,
            count: itemCount,
        });
    }

    const perBottleCost = materialCost / bottlesPerBatch;
    const retailPrice = Math.round(perBottleCost * pricing.costMarkup);
    const economics = trBrewQuoteEconomics(retailPrice, bottlesPerBatch, materialCost);

    const recipeQuote = {
        id: recipeId,
        cn_name: recipeConfig.cn_name,
        icon: recipeConfig.icon || "white_wine",
        ings: ingredientRows,
        materialCost,
        perBottleCost: Math.round(perBottleCost),
        retail: retailPrice,
        batchIncome: economics.batchIncome,
        profit: economics.profit,
        margin: economics.margin,
        des: recipeConfig.des,
    };

    trBrewQuoteCache.set(cacheKey, recipeQuote);
    return recipeQuote;
}
window.trBrewQuote = trBrewQuote;
