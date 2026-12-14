// 弃土按天累积，堆高后压低产量；清理一次算一天，冷却按 haulDay 记。


/**
 * 用途：算弃土的总堆存量，作为产量折减的输入。
 * 职责：只把土与石相加，不判断是否超过上限，也不做单位换算。
 * 参数：无。
 * 返回：非负数，单位为堆存点数；没有弃土时返回 0。
 * 异常：不抛出。
 * 副作用：经 trMineStockEnsure 补齐 V.tr_mine。
 * 前提：无。
 * 风险：土与石按同一点数相加，两者的比重差异在总量里不可见；折减按总量判定，当前不改。
 */
function trMineWasteLoad() {
    const mine = trMineStockEnsure();

    const dirtAmount = trNum(mine.waste.dirt, 0);
    const rockAmount = trNum(mine.waste.rock, 0);
    return dirtAmount + rockAmount;
}
window.trMineWasteLoad = trMineWasteLoad;

/**
 * 用途：按弃土总量给出这一档的产量折减系数。
 * 职责：只做档位判定并返回该档系数，不改弃土，也不生成提示文案。
 * 参数：无。
 * 返回：BURIED、FULL、LOW 之一；未达最低阈值时返回 1。
 * 异常：不抛出。
 * 副作用：经 trMineStockEnsure 补齐 V.tr_mine。
 * 前提：setup.trMineWaste 有 CAP、BURIED、FULL、LOW，且四档系数递减。
 * 风险：档位是阶跃的，跨过阈值时产量瞬时下降，玩家从数值看不出渐变；阈值与系数在配置里，当前不改。
 */
function trMineWasteFactor() {
    const wasteLoad = trMineWasteLoad();
    const wasteCap = setup.trMineWaste.CAP;

    const buriedThreshold = wasteCap * 2;
    if (wasteLoad >= buriedThreshold) return setup.trMineWaste.BURIED;
    if (wasteLoad >= wasteCap) return setup.trMineWaste.FULL;

    const lowThreshold = wasteCap * 0.75;
    if (wasteLoad >= lowThreshold) return setup.trMineWaste.LOW;
    return 1;
}
window.trMineWasteFactor = trMineWasteFactor;

/**
 * 用途：把弃土堆存量折成界面显示的方数。
 * 职责：只做乘系数与取整，不写存档，也不参与产量计算。
 * 参数：无。
 * 返回：非负整数，单位为方。
 * 异常：不抛出。
 * 副作用：经 trMineStockEnsure 补齐 V.tr_mine。
 * 前提：setup.trMineWaste.CUBIC 为正数。
 * 风险：方数只用于显示与清理计数，改 CUBIC 不影响产量折减；两处口径各自独立。
 */
function trMineWasteCubic() {
    const wasteLoad = trMineWasteLoad();
    const cubicPerLoad = setup.trMineWaste.CUBIC;
    const rawCubic = wasteLoad * cubicPerLoad;
    return Math.round(rawCubic);
}
window.trMineWasteCubic = trMineWasteCubic;

/**
 * 用途：清一趟弃土，把堆存清零并给出推走的方数。
 * 职责：处理清零与冷却日，不结算工钱，也不判断产量折减档位。
 * 参数：无。
 * 返回：推走的方数；没有可清的弃土或今天已清过时返回 0。
 * 异常：不抛出。
 * 副作用：写 mine.waste 与 mine.haulDay。
 * 前提：无。
 * 风险：一次清空全部堆存，没有分次清理的选项；清理按天限一次，天数取自 trToday。
 */
function trMineWasteHaul() {
    const mine = trMineStockEnsure();

    const wasteLoad = trMineWasteLoad();
    if (wasteLoad < 1) return 0;

    const today = trToday();
    if (mine.haulDay === today) return 0;

    const hauledCubic = trMineWasteCubic();
    mine.waste = { dirt: 0, rock: 0 };
    mine.haulDay = today;
    return hauledCubic;
}
window.trMineWasteHaul = trMineWasteHaul;

