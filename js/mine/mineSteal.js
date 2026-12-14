// 中饱私囊走这一条路：从仓库挑一种矿石搬一箱，箱子进自己的矿石堆，不折现钱。
// 矿石只能卖给麋鹿街的冶炼厂，货值按矿场牌价结算。


/**
 * 用途：算一箱能装多少块矿。
 * 职责：只按诡术折算块数，不判断库存够不够搬，也不看冷却。
 * 参数：无。
 * 返回：块数，上限为 setup.trMineOre.BOX_MAX。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trMineOre 有 BOX、BOX_PER、BOX_STEP、BOX_MAX 字段。
 * 风险：技能按 1000 封顶，再高的诡术不增加块数；上限由配置决定，调 BOX_MAX 即可放宽。
 */
function trMineStealQty() {
    const oreConfig = setup.trMineOre;

    const skillValue = trNum(V.skulduggery, 0);
    const cappedSkill = Math.min(skillValue, 1000);

    const skillUnits = Math.floor(cappedSkill / oreConfig.BOX_PER);
    const bonusBlocks = skillUnits * oreConfig.BOX_STEP;
    const boxBlocks = oreConfig.BOX + bonusBlocks;

    return Math.min(oreConfig.BOX_MAX, boxBlocks);
}
window.trMineStealQty = trMineStealQty;

/**
 * 用途：挑出这次要搬的矿，并给出搬走的块数与货值。
 * 职责：处理逐种试算与货值比较，不改库存，也不写钱。
 * 参数：无。
 * 返回：{ ore, qty, pennies } 对象；没有可搬的矿，或最优一种的块数不到 BOX_MIN 时返回 null。
 * 异常：不抛出。单价为 0 的矿按无穷块试算，由库存量截断。
 * 副作用：经 trMineStockEnsure 补齐 V.tr_mine。
 * 前提：setup.trMineOre 有 LIST、STEAL_CAP、BOX_MIN，清单每项有 id 与 price。
 * 风险：按总货值取最优，单价低而存量大的矿会胜过单价高的矿；取优口径如此，当前不改。
 */
function trMineStealPick() {
    const mine = trMineStockEnsure();
    const oreConfig = setup.trMineOre;
    const boxCapacity = trMineStealQty();

    let bestPick = null;
    for (const ore of oreConfig.LIST) {
        const availableAmount = trStockGet("mine", ore.id);
        if (availableAmount < 1) continue;

        const valueCapBlocks = Math.floor(oreConfig.STEAL_CAP / ore.price);
        const takenAmount = Math.min(boxCapacity, availableAmount, valueCapBlocks);
        if (takenAmount < oreConfig.BOX_MIN) continue;
        const oreValue = takenAmount * ore.price;

        if (bestPick && oreValue <= bestPick.pennies) continue;
        bestPick = { ore, qty: takenAmount, pennies: oreValue };
    }

    if (!bestPick) return null;
    return bestPick;
}
window.trMineStealPick = trMineStealPick;

/**
 * 用途：算距下次可搬箱还有多少天。
 * 职责：只算天数差，不判断库存够不够搬，也不判断是否已搬过。
 * 参数：无。
 * 返回：剩余天数；从未搬过或冷却已过时返回 0。
 * 异常：不抛出。
 * 副作用：经 trMineStockEnsure 补齐 V.tr_mine。
 * 前提：setup.trMineOre.STEAL_WEEK 为正数。
 * 风险：冷却按 stealDay 起算，读入天数异常或被外部改写的旧档时结果会跳变；天数取自 trToday，与原版时钟同源。
 */
function trMineStealWait() {
    const mine = trMineStockEnsure();
    if (mine.stealDay < 0) return 0;

    const nextStealDay = mine.stealDay + setup.trMineOre.STEAL_WEEK;
    const remainingDays = nextStealDay - trToday();
    if (remainingDays <= 0) return 0;
    return remainingDays;
}
window.trMineStealWait = trMineStealWait;

/**
 * 用途：执行搬箱，从矿场库存扣掉那批矿并记进玩家自己的矿石堆。
 * 职责：处理扣库存、入库与写冷却日，不复验冷却与箱量，也不结算现钱。
 * 参数：pick（object）trMineStealPick 的返回值，须有 ore、qty、pennies，不可为空。
 * 返回：{ ore, qty, pennies } 对象，pennies 为按矿场牌价算出的货值，仅供文案与罪值使用。
 * 异常：pick 为 null 或缺少 ore 时抛 TypeError；其余情况不抛出。
 * 副作用：写统一库存层的 mine 与 ore 分类，写 mine.stealDay。
 * 前提：pick 来自同一状态的 trMineStealPick，库存仍够扣。
 * 风险：冷却与箱量都不复验，传入构造的 pick 能搬走超过一箱的量；校验在段落层的按钮流程，本函数按受信入参处理。
 */
function trMineStealTake(pick) {
    const mine = trMineStockEnsure();

    const oreId = pick.ore.id;
    trStockSet("mine", oreId, Math.max(0, trStockGet("mine", oreId) - pick.qty));

    mine.stealDay = trToday();
    trStockAdd("ore", oreId, pick.qty);

    return { ore: pick.ore, qty: pick.qty, pennies: pick.pennies };
}
window.trMineStealTake = trMineStealTake;

