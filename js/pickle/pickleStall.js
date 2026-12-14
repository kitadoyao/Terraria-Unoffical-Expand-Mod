// 海滩摊位：开摊条件、单日需求与代卖给罗宾那条路。
// 摆摊当场付现，受当天需求限制；代卖按分成结算，单日有瓶数上限。
// 动作只写存档并返回结果码与数据，提示文案由 <<trFlash>> 在 twee 侧渲染。


/**
 * 用途：判断此刻能否在摊位上出售腌菜。
 * 职责：仅做时间、天气、季节与地点的判定，不负责库存与销量。
 * 参数：无。
 * 返回：四个条件全部成立时返回 true，否则返回 false。
 * 异常：不抛出。window.Weather 缺失时按无降水处理。
 * 副作用：无。
 * 前提：window.Time 已初始化。
 * 风险：冬季地点为公园，其余季节为海滩，判定依赖 V.location 的实际值。
 */
function trPickleStallOpen() {
    const stallConfig = setup.trPickle.stall;
    const currentHour = trNum(window.Time.hour, 0);

    let stallLocation = "beach";
    if (window.Time.season === "winter") stallLocation = "park";

    const isFreeTime = window.Time.isWeekEnd() || !window.Time.schoolTerm;
    const precipitation = window.Weather ? window.Weather.precipitation : null;
    const isRaining = precipitation === "rain";
    if (!isFreeTime || isRaining) return false;
    if (currentHour < stallConfig.open) return false;
    if (currentHour > stallConfig.close) return false;
    return V.location === stallLocation;
}
window.trPickleStallOpen = trPickleStallOpen;

/**
 * 用途：算出当天摊位的需求量。
 * 职责：仅按手艺档位与好感加成求和后夹上限，不负责已售量。
 * 参数：无。
 * 返回：不超过 setup.trPickle.stall.demand.cap 的需求瓶数。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：好感取罗宾，与解锁门槛用的是同一角色，但两者口径独立。
 */
function trPickleDemand() {
    const demandConfig = setup.trPickle.stall.demand;
    const skillTier = trPickleSkillTier();

    let robinLove = 0;
    if (window.C) {
        if (window.C.npc) {
            if (window.C.npc.Robin) robinLove = trNum(window.C.npc.Robin.love, 0);
        }
    }
    const loveTier = Math.floor(robinLove / demandConfig.loveStep);

    const tierBonus = demandConfig.perTier * skillTier;
    const loveBonus = demandConfig.perLove * loveTier;
    const rawDemand = demandConfig.base + tierBonus + loveBonus;
    return Math.min(demandConfig.cap, rawDemand);
}
window.trPickleDemand = trPickleDemand;

/**
 * 用途：算出当天摊位还能卖多少瓶。
 * 职责：仅做需求减已售，不负责能否开摊。
 * 参数：无。
 * 返回：非负整数。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：跨天时 stallDay 未更新前，已售量按 0 计。
 */
function trPickleStallLeft() {
    const pickle = trPickleEnsure();
    const today = trToday();

    let soldToday = 0;
    if (pickle.stallDay === today) soldToday = pickle.stallSold;

    const todayDemand = trPickleDemand();
    const remainingDemand = todayDemand - soldToday;
    return Math.max(0, remainingDemand);
}
window.trPickleStallLeft = trPickleStallLeft;

/**
 * 用途：在摊位上按当日需求出售成品。
 * 职责：仅负责按单价从高到低分配出售、扣库存与收款，不负责开摊条件。
 * 参数：无。
 * 返回：结果对象；阶段未解锁、未开摊、需求用尽、无成品时返回对应结果码且不改存档。
 * 异常：不抛出。配方失效时 recipeQuote 为 null，读取 cn_name 抛 TypeError。
 * 副作用：写统一库存层的 pickle 分类、stallDay、stallSold、sold，写 V.money。
 * 前提：无。
 * 风险：单价高的先卖，分配顺序决定玩家收益。
 */
function trPickleSell() {
    const pickle = trPickleEnsure();
    if (pickle.stage < 1) return trSetActionResult("pickle.noStage");
    if (!trPickleStallOpen()) return trSetActionResult("pickle.closed");

    const remainingDemand = trPickleStallLeft();
    if (remainingDemand <= 0) return trSetActionResult("pickle.crowded");

    // 摊位一天只走得掉有限瓶数，先出手单价高的。
    const stockRows = [];
    for (const recipeId of trStockIds("pickle")) {
        const storedAmount = trStockGet("pickle", recipeId);
        if (storedAmount <= 0) continue;

        const recipeQuote = trPickleQuote(recipeId);
        stockRows.push({
            id: recipeId,
            count: storedAmount,
            cn_name: recipeQuote.cn_name,
            unit: recipeQuote.unit,
            price: recipeQuote.price,
        });
    }
    if (stockRows.length === 0) return trSetActionResult("pickle.empty");
    stockRows.sort((leftRow, rightRow) => rightRow.price - leftRow.price);

    let remainingQuota = remainingDemand;
    let soldBottles = 0;
    let income = 0;
    const soldParts = [];

    for (const stockRow of stockRows) {
        if (remainingQuota <= 0) break;

        const takenBottles = Math.min(stockRow.count, remainingQuota);
        const remainingStock = stockRow.count - takenBottles;
        trStockSet("pickle", stockRow.id, remainingStock);

        remainingQuota -= takenBottles;
        soldBottles += takenBottles;

        const rowIncome = stockRow.price * takenBottles;
        income += rowIncome;
        soldParts.push({ cn_name: stockRow.cn_name, count: takenBottles, unit: stockRow.unit });
    }

    const today = trToday();
    if (pickle.stallDay !== today) {
        pickle.stallDay = today;
        pickle.stallSold = 0;
    }
    pickle.stallSold += soldBottles;
    pickle.sold += soldBottles;
    trMoneyAdd(income);

    return trSetActionResult("pickle.sold", { bottles: soldBottles, parts: soldParts, income });
}
window.trPickleSell = trPickleSell;

/**
 * 用途：把成品交给罗宾代卖。
 * 职责：仅负责把库存挪进代卖表，不负责结算。
 * 参数：无。
 * 返回：结果对象；无成品时返回对应结果码。
 * 异常：不抛出。
 * 副作用：写统一库存层的 consign 与 pickle 分类。
 * 前提：无。
 * 风险：库存键被置 0 而不删除；代卖表按瓶数累加到已有条目上。
 */
function trPickleConsign() {
    const pickle = trPickleEnsure();
    const stockRows = [];
    for (const recipeId of trStockIds("pickle")) {
        const storedAmount = trStockGet("pickle", recipeId);
        if (storedAmount <= 0) continue;
        stockRows.push({ id: recipeId, count: storedAmount });
    }
    if (stockRows.length === 0) return trSetActionResult("pickle.consignEmpty");

    let consignedBottles = 0;
    for (const stockRow of stockRows) {
        const alreadyConsigned = trStockGet("consign", stockRow.id);
        const consignTotal = alreadyConsigned + stockRow.count;
        trStockSet("consign", stockRow.id, consignTotal);
        trStockSet("pickle", stockRow.id, 0);
        consignedBottles += stockRow.count;
    }

    const consignConfig = setup.trPickle.consign;
    const consignPercent = Math.round(consignConfig.rate * 100);

    return trSetActionResult("pickle.consigned", {
        bottles: consignedBottles,
        pct: consignPercent,
        perDay: consignConfig.perDay,
    });
}
window.trPickleConsign = trPickleConsign;

