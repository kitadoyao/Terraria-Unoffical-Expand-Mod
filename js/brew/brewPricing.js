// 报价的唯一来源。零售价 = 每瓶分摊成本 × costMarkup，批发价与吧台价在零售价上打折。
// 同一张酒谱的价钱只取决于用量，与销售渠道无关。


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
 * 参数：buyPrice（number）收购单价；bottlesPerBatch（number）单批瓶数；materialCost（number）整批原料成本。
 * 返回：{ batchIncome, profit, margin }，margin 为百分比整数。
 * 异常：不抛出。batchIncome 为 0 时 margin 为 NaN。
 * 副作用：无。
 * 前提：bottlesPerBatch 大于 0。
 * 风险：单批瓶数为 0 时利润率是 NaN，进入文案会显示为 NaN。
 */
function trBrewQuoteEconomics(buyPrice, bottlesPerBatch, materialCost) {
    const batchIncome = buyPrice * bottlesPerBatch;
    const profit = batchIncome - materialCost;

    const rawMargin = profit / batchIncome;
    const marginPercent = rawMargin * 100;
    const margin = Math.round(marginPercent);

    return { batchIncome, profit, margin };
}
window.trBrewQuoteEconomics = trBrewQuoteEconomics;

/**
 * 用途：把配方 id 拆成基础配方与是否陈酿。
 * 职责：仅识别“fine:<配方>”两段式，不负责校验配方是否存在。
 * 参数：recipeId（string）配方 id，可为空。
 * 返回：{ baseId, cask }，cask 为陈酿配置对象或 null。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trBrewCask 已定义。
 * 风险：三段式旧 id 被当作普通配方处理，其基础部分若不存在则整体查不到。
 */
function trParseRecipeId(recipeId) {
    const idSegments = String(recipeId).split(":");
    const isAgedId = idSegments[0] === "fine" && idSegments.length === 2;

    if (isAgedId) return { baseId: idSegments[1], cask: setup.trBrewCask };
    return { baseId: recipeId, cask: null };
}
window.trParseRecipeId = trParseRecipeId;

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
    const parsedId = trParseRecipeId(recipeId);
    const recipeConfig = trFindRecipeConfig(parsedId.baseId);
    return Boolean(recipeConfig);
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

    const parsedId = trParseRecipeId(cacheKey);
    const baseId = parsedId.baseId;
    const caskConfig = parsedId.cask;

    const recipeConfig = trFindRecipeConfig(baseId);
    if (!recipeConfig) return null;

    /**
     * 用途：取一条原料配置，供报价逐行取成本。
     * 职责：只查基础原料与林地物产两张表，不校验成本字段是否为正数。
     * 参数：itemKey（string）原料键名，不可为空。
     * 返回：原料配置对象。
     * 异常：两张表都查不到时抛 Error，错误信息带酒谱 id 与原料键。
     * 副作用：无。
     * 前提：setup.trBrewIngredients 与 setup.trBrewForestIngredients 已加载。
     * 风险：抛错发生在段落渲染期间，SugarCube 弹出错误提示，该段其余内容不渲染；本函数上游没有 try 包裹，缺口由配置检查保证原料齐全。
     */
    const requireIngredient = itemKey => {
        const registeredIngredient = setup.trBrewIngredients[itemKey];
        if (registeredIngredient) return registeredIngredient;

        const forestIngredient = setup.trBrewForestIngredients[itemKey];
        if (forestIngredient) return forestIngredient;

        throw new Error("酒谱 " + recipeId + " 引用了未登记原料：" + itemKey);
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

    const rawRetailPrice = perBottleCost * pricing.costMarkup;
    const retailPrice = Math.round(rawRetailPrice);

    const rawBuyPrice = retailPrice * pricing.wholesale;
    const buyPrice = Math.round(rawBuyPrice);

    const economics = trBrewQuoteEconomics(buyPrice, bottlesPerBatch, materialCost);

    const rawDirectSalePrice = retailPrice * pricing.directSale;
    const directSalePrice = Math.round(rawDirectSalePrice);
    const pubPrice = Math.max(buyPrice, directSalePrice);

    const recipeQuote = {
        id: recipeId,
        cn_name: recipeConfig.cn_name,
        icon: recipeConfig.icon || "white_wine",
        ings: ingredientRows,
        materialCost,
        perBottleCost: Math.round(perBottleCost),
        retail: retailPrice,
        buy: buyPrice,
        pub: pubPrice,
        batchIncome: economics.batchIncome,
        profit: economics.profit,
        margin: economics.margin,
        des: recipeConfig.des,
    };

    if (caskConfig) {
        recipeQuote.cn_name = `陈酿·${recipeQuote.cn_name}`;

        const rawAgedRetail = recipeQuote.retail * caskConfig.bonus;
        const agedRetail = Math.round(rawAgedRetail);

        const rawAgedBuy = recipeQuote.buy * caskConfig.bonus;
        const agedBuy = Math.round(rawAgedBuy);

        const agedEconomics = trBrewQuoteEconomics(agedBuy, bottlesPerBatch, materialCost);

        const rawAgedDirectSale = agedRetail * pricing.directSale;
        const agedDirectSale = Math.round(rawAgedDirectSale);
        const agedPub = Math.max(agedBuy, agedDirectSale);

        recipeQuote.retail = agedRetail;
        recipeQuote.buy = agedBuy;
        recipeQuote.pub = agedPub;
        recipeQuote.batchIncome = agedEconomics.batchIncome;
        recipeQuote.profit = agedEconomics.profit;
        recipeQuote.margin = agedEconomics.margin;
        recipeQuote.cask = true;
    }

    trBrewQuoteCache.set(cacheKey, recipeQuote);
    return recipeQuote;
}
window.trBrewQuote = trBrewQuote;
