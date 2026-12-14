// 矿场的库存与出产。产出记在贝利的账上（soldTotal），玩家能拿到的是偷出的那部分。
// 出货把库存清零并累加账目，不向玩家结算收入。


/**
 * 用途：取矿场存档，补齐库存、产量日期、账目与废土计数的默认值。
 * 职责：补齐结构，不改 stage，不清算欠账天数，也不校验库存上限。
 * 参数：无，读 V.tr_mine 与 setup.trMineOre.LIST。
 * 返回：补齐后的 mine 对象，即存档上的对象。
 * 异常：不抛出。
 * 副作用：写 V.tr_mine 的 prodDay、soldTotal、groundUntil、caught、confineStart、waste、haulDay、smuggleCount、stealDay、harass、harassDay 字段；矿石数量走统一库存层 mine 分类。
 * 前提：trMinePlanEnsure 可用，setup.trMineOre.LIST 已加载。
 * 风险：项表新增矿种时，旧档在下一次调用补上 0；项表删除矿种后旧档的残留键不清理，背包浮层按 LIST 遍历，残留键不显示也不计价。
 */
function trMineStockEnsure() {
    const mine = trMinePlanEnsure();

    trEnsureFields(mine, [
        ["prodDay", "num", -1],
        ["soldTotal", "num", 0],
        ["groundUntil", "num", 0],
        ["caught", "num", 0],
        ["confineStart", "num", -1],
        ["waste", "obj", { dirt: 0, rock: 0 }],
        ["haulDay", "num", -1],
        ["smuggleCount", "num", 0],
        ["stealDay", "num", -1],
        ["harass", "str", ""],
        ["harassDay", "num", -1],
    ]);
    trEnsureFields(mine.waste, [["dirt", "num", 0], ["rock", "num", 0]]);
    return mine;
}
window.trMineStockEnsure = trMineStockEnsure;

/**
 * 用途：把上次结算到今天的欠账天数补算成库存与废土。
 * 职责：处理天数差、补算上限与库存封顶，不推进 stage，也不清空库存。
 * 参数：无。
 * 返回：本次补算的天数；未开工、首次运行或今天已结算过时返回 0。
 * 异常：不抛出。
 * 副作用：写统一库存层的 mine 分类，以及 mine.waste、mine.prodDay。
 * 前提：setup.trMineOre.LIST 与 setup.trMineWaste 已加载，trMineWasteFactor 可用。
 * 风险：补算天数被 BACKFILL_DAYS 截断，长期不游玩时少算的天数不补回；废土按天逐笔累加，天数多时数值很大，界面按原值显示。
 */
function trMineSettle() {
    const mine = trMineStockEnsure();
    if (mine.stage < 2) return 0;

    const today = trToday();
    if (mine.prodDay < 0) {
        mine.prodDay = today;
        return 0;
    }
    if (today <= mine.prodDay) return 0;

    const elapsedDays = today - mine.prodDay;
    const backfillLimit = setup.trMineOre.BACKFILL_DAYS;
    const settleDays = Math.min(elapsedDays, backfillLimit);

    // 产量系数为常量：早期版本拆成复产三笔各乘一截，合并后与满配的数值持平。
    const baseYield = 1.65;
    const wasteConfig = setup.trMineWaste;

    const dirtPerDay = wasteConfig.DIRT * baseYield;
    const rockPerDay = wasteConfig.ROCK * baseYield;

    for (let dayIndex = 0; dayIndex < settleDays; dayIndex++) {
        const wasteFactor = trMineWasteFactor();
        const dailyFactor = baseYield * wasteFactor;

        for (const ore of setup.trMineOre.LIST) {
            const dailyRawOutput = ore.daily * dailyFactor;
            const addedAmount = Math.round(dailyRawOutput);

            const stockAfterAdd = trStockGet("mine", ore.id) + addedAmount;
            trStockSet("mine", ore.id, Math.min(setup.trMineOre.CAP, stockAfterAdd));
        }

        mine.waste.dirt += dirtPerDay;
        mine.waste.rock += rockPerDay;
    }

    mine.prodDay = today;
    return settleDays;
}
window.trMineSettle = trMineSettle;

/**
 * 用途：算当前库存按矿价计的总值，单位为便士。
 * 职责：只累加数量乘单价，不写入账目，也不判断玩家是否认得出矿种。
 * 参数：无。
 * 返回：非负数值，便士；库存为空时返回 0。
 * 异常：不抛出。
 * 副作用：经 trMineStockEnsure 补齐 V.tr_mine。
 * 前提：setup.trMineOre.LIST 每项都有 id 与 price。
 * 风险：数量按向下取整计价，小数部分不计入；库存由整数产量累加，正常流程不产生小数。
 */
function trMineStockValue() {
    const mine = trMineStockEnsure();
    let totalValue = 0;

    for (const ore of setup.trMineOre.LIST) {
        const quantity = trStockGet("mine", ore.id);
        const oreValue = quantity * ore.price;
        totalValue += oreValue;
    }
    return totalValue;
}
window.trMineStockValue = trMineStockValue;

/**
 * 用途：把库存整理成界面用的行数据。
 * 职责：处理科学门槛下的名称遮蔽与数量文案，不判断可卖性，也不写存档。
 * 参数：无。
 * 返回：行对象数组，每项含 id、cn_name、short、icon、qty、value；数量不足 1 的矿种不出行。
 * 异常：不抛出。
 * 副作用：经 trMineStockEnsure 补齐 V.tr_mine。
 * 前提：setup.trMineOre.LIST 每项都有 id、cn_name、short、icon、price、unit。
 * 风险：科学低于 500 时名称与简称分别显示为“石头”与“?”，玩家无法分辨矿种；遮蔽判定只在本函数内，其他文案仍按真实矿名。
 */
function trMineStockRows() {
    const mine = trMineStockEnsure();
    const science = trNum(V.science, 0);
    const knowsOre = science >= 500;

    const stockRows = [];
    for (const ore of setup.trMineOre.LIST) {
        const quantity = trStockGet("mine", ore.id);
        if (quantity < 1) continue;

        let displayName = "石头";
        let shortName = "?";
        if (knowsOre) {
            displayName = ore.cn_name;
            shortName = ore.short;
        }

        const quantityText = quantity + ore.unit;
        const valuePennies = quantity * ore.price;

        stockRows.push({
            id: ore.id,
            cn_name: displayName,
            short: shortName,
            icon: knowsOre ? ore.icon : "",
            qty: quantityText,
            value: trPounds(valuePennies),
        });
    }
    return stockRows;
}
window.trMineStockRows = trMineStockRows;

/**
 * 用途：把库存全部出掉，把货款记进贝利的账。
 * 职责：处理账目累加与库存清零，不向玩家结算现金，也不判断出货条件。
 * 参数：无。
 * 返回：本批货的便士总额；库存为空时返回 0。
 * 异常：不抛出。
 * 副作用：写 mine.soldTotal 与统一库存层的 mine 分类。
 * 前提：无。
 * 风险：调用即清空库存，没有二次确认；确认由 twee 的按钮流程承担，本函数只负责执行。
 */
function trMineSell() {
    const mine = trMineStockEnsure();

    const totalValue = trMineStockValue();
    if (totalValue === 0) return 0;

    mine.soldTotal += totalValue;
    trStockZero("mine");
    return totalValue;
}
window.trMineSell = trMineSell;
