// 当天的行情系数。各项给定值先归一化到 0 到 1，乘权重相加，加在 1 上并夹到上限：
// retailFactor 乘零售价，buyFactor 乘采购部收购价，cap 是当天收购瓶数上限。
// 返回值只有这三个系数与两个百分比加成，界面按它们显示，不重复计算。


/**
 * 用途：把值夹到给定区间内。
 * 职责：仅做数值收敛与夹取，不负责区间取值的业务含义。
 * 参数：value（any）待夹取的值，可为空；lowerBound（number）下界；upperBound（number）上界。
 * 返回：夹在闭区间内的数值；value 非法时先用 lowerBound 替代再夹。
 * 异常：不抛出。window.Math.clamp 不存在时抛 TypeError。
 * 副作用：无。
 * 前提：Math.clamp 由框架扩展提供。
 * 风险：依赖外部扩展方法，脱离框架的原生环境没有该方法。
 */
function trClampToRange(value, lowerBound, upperBound) {
    const numericValue = trNum(value, lowerBound);
    return Math.clamp(numericValue, lowerBound, upperBound);
}
window.trClampToRange = trClampToRange;

/**
 * 用途：把一项属性折算成 0 到 1 的比例。
 * 职责：仅做夹取，不负责分母与上限的选取。
 * 参数：value（any）折算后的值，可为空。
 * 返回：夹在 0 到 1 之间的数值。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trNormalizeToUnit(value) {
    return trClampToRange(value, 0, 1);
}
window.trNormalizeToUnit = trNormalizeToUnit;

/**
 * 用途：求一组加成的总和。
 * 职责：仅做加法，不负责过滤非法项。
 * 参数：parts（array）数值数组。
 * 返回：各项之和；空数组返回 0。
 * 异常：不抛出。元素非数时结果为 NaN。
 * 副作用：无。
 * 前提：parts 的元素均为数值。
 * 风险：任一元素非法会让总和变成 NaN，整个行情系数随之失效。
 */
function trSumParts(parts) {
    let totalAmount = 0;
    for (const part of parts) totalAmount += part;
    return totalAmount;
}
window.trSumParts = trSumParts;

/**
 * 用途：按优先级取第一个有效正数。
 * 职责：仅判断前两级是否为正，不负责上限与业务语义。
 * 参数：primaryValue（any）首选值；secondaryValue（any）次选值；fallbackValue（number）回退值。
 * 返回：首个为有限正数的参数；前两级都不满足时返回 fallbackValue。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：原版字段存在多个版本，取到哪一级取决于存档里哪个字段有值，没有版本判定。
 */
function trReadPositiveNumber(primaryValue, secondaryValue, fallbackValue) {
    const hasPrimary = Number.isFinite(primaryValue) && primaryValue > 0;
    if (hasPrimary) return primaryValue;

    const hasSecondary = Number.isFinite(secondaryValue) && secondaryValue > 0;
    if (hasSecondary) return secondaryValue;

    return fallbackValue;
}
window.trReadPositiveNumber = trReadPositiveNumber;

/**
 * 用途：从对象上读一个数值字段。
 * 职责：仅负责判空与类型收敛，不负责字段名是否正确。
 * 参数：source（object）来源对象，可为空；fieldName（string）字段名。
 * 返回：该字段的有限数值；来源为空或字段非法时返回 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：fieldName 与来源对象的键一致。
 * 风险：字段名拼错时静默返回 0，没有提示。
 */
function trReadNumberField(source, fieldName) {
    if (!source) return 0;
    return trNum(source[fieldName]);
}
window.trReadNumberField = trReadNumberField;

/**
 * 用途：把行情计算需要的人物与存档数据一次读全。
 * 职责：仅负责读取与归一，不负责折算与加权。
 * 参数：无。
 * 返回：含名声、技能、体格、容貌、地块数、特质与成就的对象。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trCore 已定义。
 * 风险：字段名取自原版存档，原版改名后此处读到 0。
 */
function trReadGameFacts() {
    const caps = setup.trCore.CAPS;

    const physiqueSize = trReadPositiveNumber(V.physiquesize, V.physiquemax, caps.physique);
    const physiqueMax = trReadPositiveNumber(V.physiquemax, 0, caps.physiqueDefault);
    const beautyMax = trReadPositiveNumber(V.beautymax, 0, caps.beauty);

    let farmPlotCount = 0;
    if (V.plots) {
        if (Array.isArray(V.plots.farm)) farmPlotCount = V.plots.farm.length;
    }

    let backgroundTraits = [];
    if (Array.isArray(V.backgroundTraits)) backgroundTraits = V.backgroundTraits.slice();

    let achievedFeats = {};
    if (V.feats) {
        if (trIsPlainObject(V.feats.currentSave)) achievedFeats = V.feats.currentSave;
    }

    let alexLove = 0;
    const npcTable = C.npc;
    if (npcTable) {
        const alexNpc = npcTable.Alex;
        if (alexNpc) alexLove = trNum(alexNpc.love);
    }

    return {
        fameBusiness: trReadNumberField(V.fame, "business"),
        fameSocial: trReadNumberField(V.fame, "social"),
        fameGood: trReadNumberField(V.fame, "good"),
        fameScrap: trReadNumberField(V.fame, "scrap"),
        tending: trReadNumberField(V, "tending"),
        science: trReadNumberField(V, "science"),
        housekeeping: trReadNumberField(V, "housekeeping"),
        physique: trReadNumberField(V, "physique"),
        physiqueSize,
        physiqueMax,
        beauty: trReadNumberField(V, "beauty"),
        beautyMax,
        alexLove,
        farmStage: trNum(V.farm_stage),
        farmPlotCount,
        backgroundTraits,
        achievedFeats,
    };
}
window.trReadGameFacts = trReadGameFacts;

/**
 * 用途：把原始系数夹到区间并保留三位小数。
 * 职责：仅做夹取与取整，不负责区间来源。
 * 参数：value（any）原始系数；scale（number）上限。
 * 返回：介于 1 与 scale 之间、保留三位小数的数值。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：保留三位小数使系数与精确倍率存在细微偏差，报价按此偏差计算。
 */
function trArchiveFactor(value, scale) {
    const clampedValue = trClampToRange(value, 1, scale);
    const scaledValue = clampedValue * 1000;
    const roundedValue = Math.round(scaledValue);
    return roundedValue / 1000;
}
window.trArchiveFactor = trArchiveFactor;

/**
 * 用途：算出当天零售、采购与额度三项行情系数。
 * 职责：仅负责读取与加权计算，不负责报价与销售判定。
 * 参数：无。
 * 返回：{ retailFactor, buyFactor, cap, retailBonus, buyBonus }。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trBrewMarket 与 setup.trCore 已定义。
 * 风险：权重改动会同时影响零售价、收购价与额度，调参需要三处一起核对。
 */
function trBrewMarket() {
    const gameFacts = trReadGameFacts();
    const marketConfig = setup.trBrewMarket;
    const caps = setup.trCore.CAPS;
    const traits = gameFacts.backgroundTraits;
    const feats = gameFacts.achievedFeats;

    const loveSpan = caps.loveMax - caps.loveMin;
    const loveOffset = gameFacts.alexLove - caps.loveMin;
    const loveRatio = trNormalizeToUnit(loveOffset / loveSpan);

    const businessFameRatio = trNormalizeToUnit(gameFacts.fameBusiness / caps.fame);
    const socialFameRatio = trNormalizeToUnit(gameFacts.fameSocial / caps.fame);
    const goodFameRatio = trNormalizeToUnit(gameFacts.fameGood / caps.fame);
    const scrapFameRatio = trNormalizeToUnit(gameFacts.fameScrap / caps.fame);
    const tendingRatio = trNormalizeToUnit(gameFacts.tending / caps.skill);
    const scienceRatio = trNormalizeToUnit(gameFacts.science / caps.skill);
    const housekeepingRatio = trNormalizeToUnit(gameFacts.housekeeping / caps.skill);
    const beautyRatio = trNormalizeToUnit(gameFacts.beauty / gameFacts.beautyMax);
    const physiqueRatio = trNormalizeToUnit(gameFacts.physique / gameFacts.physiqueSize);
    const farmStageRatio = trNormalizeToUnit(gameFacts.farmStage / caps.farmStage);
    const farmPlotRatio = trNormalizeToUnit(gameFacts.farmPlotCount / caps.plots);

    // 每项加成按权重折成一个数，三项系数由这些数相加得出。条件加成成立时才计入，权重为 1。
    const retailParts = [
        marketConfig.retail.fameBusiness * businessFameRatio,
        marketConfig.retail.fameGood * goodFameRatio,
        marketConfig.retail.tending * tendingRatio,
        marketConfig.retail.science * scienceRatio,
    ];
    if (traits.includes("greenthumb")) retailParts.push(marketConfig.retail.traitGreenthumb);
    if (traits.includes("plantlover")) retailParts.push(marketConfig.retail.traitPlantlover);
    if (traits.includes("nerd")) retailParts.push(marketConfig.retail.traitNerd);
    if (feats["Merchant"]) retailParts.push(marketConfig.retail.featMerchant);
    if (feats["Pride of the Farm"]) retailParts.push(marketConfig.retail.featPrideOfFarm);

    const buyParts = [
        marketConfig.buy.alexLove * loveRatio,
        marketConfig.buy.beauty * beautyRatio,
        marketConfig.buy.fameSocial * socialFameRatio,
        marketConfig.buy.housekeeping * housekeepingRatio,
    ];
    if (feats["Social Butterfly"]) buyParts.push(marketConfig.buy.featSocialButterfly);

    const capParts = [
        marketConfig.cap.fameBusiness * businessFameRatio,
        marketConfig.cap.fameSocial * socialFameRatio,
        marketConfig.cap.fameScrap * scrapFameRatio,
        marketConfig.cap.farmStage * farmStageRatio,
        marketConfig.cap.plots * farmPlotRatio,
        marketConfig.cap.physique * physiqueRatio,
        marketConfig.cap.alexLove * loveRatio,
    ];
    if (feats["Farmer"]) capParts.push(marketConfig.cap.featFarmer);

    const retailBonusTotal = trSumParts(retailParts);
    const retailRawFactor = 1 + retailBonusTotal;
    const retailFactor = trArchiveFactor(retailRawFactor, marketConfig.retailMax);

    const buyBonusTotal = trSumParts(buyParts);
    const buyRawFactor = 1 + buyBonusTotal;
    const buyFactor = trArchiveFactor(buyRawFactor, marketConfig.buyMax);

    // 额度按人物算，算完夹一次区间。
    const capBonusTotal = trSumParts(capParts);
    const capRaw = marketConfig.capBase + capBonusTotal;
    const cap = Math.round(trClampToRange(capRaw, marketConfig.capMin, marketConfig.capMax));

    const retailBonusRaw = retailFactor - 1;
    const retailBonus = Math.round(retailBonusRaw * 100);
    const buyBonusRaw = buyFactor - 1;
    const buyBonus = Math.round(buyBonusRaw * 100);

    return {
        retailFactor,
        buyFactor,
        cap,
        retailBonus,
        buyBonus,
    };
}
window.trBrewMarket = trBrewMarket;

/**
 * 用途：把静态报价按当天行情换算成实际价格。
 * 职责：仅负责价格换算与利润计算，不负责库存与销售。
 * 参数：recipeId（string）配方 id；market（object）当天行情对象，可为空，为空时自行计算。
 * 返回：含零售价、收购价、吧台价与利润的报价对象；配方不存在时返回 null。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trBrewPricing 与 setup.trBrew 已定义。
 * 风险：吧台价取收购价与零售八五折的较高者，行情波动时两者的大小关系会反转。
 */
function trBrewQuoteLive(recipeId, market) {
    const baseQuote = trBrewQuote(recipeId);
    if (!baseQuote) return null;

    const pricing = setup.trBrewPricing;
    const bottlesPerBatch = setup.trBrew.bottlesPerBatch;

    let effectiveMarket = market;
    if (!effectiveMarket) effectiveMarket = trBrewMarket();

    const retailPriceRaw = baseQuote.retail * effectiveMarket.retailFactor;
    const retailPrice = Math.round(retailPriceRaw);

    const wholesalePriceRaw = retailPrice * pricing.wholesale;
    const buyPriceRaw = wholesalePriceRaw * effectiveMarket.buyFactor;
    const buyPrice = Math.round(buyPriceRaw);

    const directSaleRaw = retailPrice * pricing.directSale;
    const directSalePrice = Math.round(directSaleRaw);
    const pubPrice = Math.max(buyPrice, directSalePrice);

    const economics = trBrewQuoteEconomics(buyPrice, bottlesPerBatch, baseQuote.materialCost);

    const pubBatchIncome = pubPrice * bottlesPerBatch;
    const pubProfit = pubBatchIncome - baseQuote.materialCost;

    return {
        ...baseQuote,
        retail: retailPrice,
        buy: buyPrice,
        pub: pubPrice,
        batchIncome: economics.batchIncome,
        profit: economics.profit,
        pubBatchIncome,
        pubProfit,
        margin: economics.margin,
        retailFactor: effectiveMarket.retailFactor,
        buyFactor: effectiveMarket.buyFactor,
    };
}
window.trBrewQuoteLive = trBrewQuoteLive;

