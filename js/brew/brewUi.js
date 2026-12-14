// 段落要什么就给什么；内部会经 ensure 清洗存档，但只返回页面数据，不执行动作。每个函数都收一个可选的 market：
// 同一页有多处需要行情时，段落在顶部计算一次后逐层传入，各区块共用同一结果。
/**
 * 用途：取本页共用的行情对象。
 * 职责：仅区分传入值与自行计算，不判定行情内容。
 * 参数：market（object）外部算好的行情，可为空。
 * 返回：传入的行情对象；传入为空时返回 trBrewMarket() 的结果。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：传入为空时 setup.trBrewMarket 等配置已定义。
 * 风险：同一页多处传入空值会各自重算一次行情。
 */
function trResolveMarket(market) {
    if (market) return market;
    return trBrewMarket();
}
window.trResolveMarket = trResolveMarket;

/**
 * 用途：生成本页行情区块的数据。
 * 职责：仅把行情与今日已售额度整理成字段，不负责加成明细的取舍。
 * 参数：market（object）行情对象，可为空。
 * 返回：含两个系数、两个百分比加成、额度、今日已售与剩余额度的对象。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：只汇总总量，负加成不在此处体现。
 */
function trBrewUiMarket(market) {
    const brew = trBrewEnsure();
    const marketQuote = trResolveMarket(market);

    const quotaRoom = marketQuote.cap - brew.soldToday;
    const remainingQuota = Math.max(0, quotaRoom);

    return {
        retailFactor: marketQuote.retailFactor,
        buyFactor: marketQuote.buyFactor,
        retailBonus: marketQuote.retailBonus,
        buyBonus: marketQuote.buyBonus,
        cap: marketQuote.cap,
        soldToday: brew.soldToday,
        remain: remainingQuota,
    };
}
window.trBrewUiMarket = trBrewUiMarket;

;

/**
 * 用途：生成在酿批次的行数据。
 * 职责：仅读取队列与剩余天数，不负责排序。
 * 参数：market（object）行情对象，可为空。
 * 返回：行对象数组 { cn_name, count, left }。
 * 异常：不抛出。批次配方失效时 batchQuote 为 null，读取 cn_name 抛 TypeError。
 * 副作用：无。
 * 前提：无。
 * 风险：配方删除后队列里的旧批次仍会被渲染，此时抛错并中断该页。
 */
function trBrewUiQueue(market) {
    const brew = trBrewEnsure();
    const today = trToday();
    const marketQuote = trResolveMarket(market);

    const queueRows = [];
    for (const queuedBatch of brew.queue) {
        const batchQuote = trBrewQuoteLive(queuedBatch.id, marketQuote);

        const remainingDays = queuedBatch.readyDay - today;
        const clampedDays = Math.max(0, remainingDays);

        queueRows.push({
            cn_name: batchQuote.cn_name,
            count: queuedBatch.count,
            left: clampedDays,
        });
    }
    return queueRows;
}
window.trBrewUiQueue = trBrewUiQueue;

/**
 * 用途：生成成品库存的行数据。
 * 职责：仅列出有货的酒并给出三个价格与小计，不负责结算。
 * 参数：market（object）行情对象，可为空。
 * 返回：行对象数组 { id, cn_name, count, buy, pub, retail, subtotal, pubSubtotal }，按收购价降序。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：同价时顺序取决于库存键的遍历顺序。
 */
function trBrewUiStock(market) {
    const brew = trBrewEnsure();
    const marketQuote = trResolveMarket(market);

    const stockRows = [];
    for (const recipeId of trStockIds("brew")) {
        const storedBottles = trStockGet("brew", recipeId);
        if (!Number.isFinite(storedBottles)) continue;
        if (storedBottles <= 0) continue;

        const recipeQuote = trBrewQuoteLive(recipeId, marketQuote);

        let retailPrice = recipeQuote.retail;
        if (!retailPrice) retailPrice = recipeQuote.buy;

        const buySubtotal = recipeQuote.buy * storedBottles;
        const pubSubtotal = recipeQuote.pub * storedBottles;

        stockRows.push({
            id: recipeId,
            cn_name: recipeQuote.cn_name,
            count: storedBottles,
            buy: recipeQuote.buy,
            pub: recipeQuote.pub,
            retail: retailPrice,
            subtotal: buySubtotal,
            pubSubtotal,
        });
    }

    stockRows.sort((leftRow, rightRow) => rightRow.buy - leftRow.buy);
    return stockRows;
}
window.trBrewUiStock = trBrewUiStock;

/**
 * 用途：生成酒桶区块的数据。
 * 职责：仅汇总桶数、木料与占用情况，不负责制作动作。
 * 参数：无。
 * 返回：含数量、上限、木料需求与存量、占用与空闲、可做与已满的对象。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trBrew 已定义。
 * 风险：空闲桶数按“桶数 − 队列长度”计算，前提是队列中的不可用批次已被 ensure 清洗。
 */
function trBrewUiKegs() {
    const brew = trBrewEnsure();
    const kegCount = trBrewKegCount();
    const maxKegCount = setup.trBrew.maxKegs;
    const kegWoodCost = setup.trBrew.kegWood;
    const availableWood = trBrewWoodTotal();

    const busyKegCount = brew.queue.length;
    const freeKegSlots = kegCount - busyKegCount;
    const freeKegCount = Math.max(0, freeKegSlots);

    const hasWoodForKeg = availableWood >= kegWoodCost;

    return {
        count: kegCount,
        max: maxKegCount,
        wood: kegWoodCost,
        have: availableWood,
        woodText: trBrewWoodText(),
        busy: busyKegCount,
        free: freeKegCount,
        can: kegCount < maxKegCount && hasWoodForKeg,
        full: kegCount >= maxKegCount,
    };
}
window.trBrewUiKegs = trBrewUiKegs;

/**
 * 用途：生成作坊总览区块的数据。
 * 职责：仅汇总销量、库存与资产数字，不负责行情计算。
 * 参数：market（object）行情对象，可为空。
 * 返回：含已售、目标、待结、上批结算、瓶数、品种数、队列、桶数、桶位、持币与单批瓶数的对象。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：bottles 只统计成品库存，在酿批次不计入。
 */
function trBrewUiOverview(market) {
    const brew = trBrewEnsure();
    const stockRows = trBrewUiStock(trResolveMarket(market));

    let bottleTotal = 0;
    for (const stockRow of stockRows) bottleTotal += stockRow.count;

    const salesTarget = setup.trBrew.soldTarget;
    const remainingTarget = salesTarget - brew.sold;
    const clampedTarget = Math.max(0, remainingTarget);

    return {
        sold: brew.sold,
        target: salesTarget,
        remain: clampedTarget,
        pending: brew.pending,
        lastPayout: brew.lastPayout,
        bottles: bottleTotal,
        kinds: stockRows.length,
        queue: brew.queue.length,
        kegs: trBrewKegCount(),
        casks: brew.caskCount,
        money: trMoney(),
        perBatch: setup.trBrew.bottlesPerBatch,
    };
}
window.trBrewUiOverview = trBrewUiOverview;

/**
 * 用途：生成陈酿桶区块的数据。
 * 职责：仅汇总桶数、占用、木料与加成，不负责制作动作。
 * 参数：无。
 * 返回：含木料需求与存量、加成百分比、额外天数、已购与上限、空闲、可做与已满的对象。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trBrewCask 与 setup.trBrewCaskMax 已定义。
 * 风险：freeWood 表示“有空闲桶”，与木料是否足够无关，两个条件分别返回。
 */
function trBrewCaskUi() {
    const brew = trBrewEnsure();
    const caskConfig = setup.trBrewCask;
    const maxCaskCount = setup.trBrewCaskMax;
    const availableWood = trBrewWoodTotal();
    const busyCaskCount = brew.fineBusy;

    const bonusOffset = caskConfig.bonus - 1;
    const bonusPercent = Math.round(bonusOffset * 100);

    const freeCaskSlots = brew.caskCount - busyCaskCount;
    const freeCaskCount = Math.max(0, freeCaskSlots);
    const hasFreeCask = freeCaskSlots > 0;
    const hasWoodForCask = availableWood >= caskConfig.need;

    return {
        need: caskConfig.need,
        have: availableWood,
        bonus: bonusPercent,
        extraDays: caskConfig.extraDays,
        owned: brew.caskCount,
        max: maxCaskCount,
        free: freeCaskCount,
        freeWood: hasFreeCask,
        can: brew.caskCount < maxCaskCount && hasWoodForCask,
        full: brew.caskCount >= maxCaskCount,
    };
}
window.trBrewCaskUi = trBrewCaskUi;

