// 赶海：海滩上的海货每周按星期补充，拾进手里之后到集市摊位出手。
// 海货分两张表：stock 留在海滩上，bag 在玩家手上；档位按天推进，按星期定位补充批次。
// 动作只写存档并返回结果码与数据，提示文案由 <<trFlash>> 在 twee 侧渲染。


/**
 * 用途：算出某一天距离最近那个周日的天数。
 * 职责：仅按当前星期与天数差反推，不读写存档。
 * 参数：day（number）要算的那一天，取 trToday() 的同一口径。
 * 返回：0 到 6 的整数，0 表示周日。
 * 异常：不抛出。window.Time 缺失时按周日处理。
 * 副作用：无。
 * 前提：无。
 * 风险：跨周回推依赖 Time.weekDay 的 1 到 7 编号，周日为 1。
 */
function trSundayOffsetOf(day) {
    const currentOffset = trNum(window.Time.weekDay, 1) - 1;
    const daysBack = trToday() - day;
    const rawOffset = currentOffset - daysBack;
    return ((rawOffset % 7) + 7) % 7;
}
window.trSundayOffsetOf = trSundayOffsetOf;

/**
 * 用途：按权重抽一种海货。
 * 职责：仅做加权抽取，不负责数量与入库。
 * 参数：无，读 setup.trBeachGoods.LIST。
 * 返回：抽中的海货 id。
 * 异常：不抛出。权重之和为 0 时返回表头那一种。
 * 副作用：无。
 * 前提：每种海货都有正权重。
 * 风险：抽取消耗框架随机序列，结果不可复现。
 */
function trRollGoods() {
    const goodsList = setup.trBeachGoods.LIST;
    const picked = window.maplebirch.utils.either(goodsList, goodsList.map(goods => goods.weight));
    return picked ? picked.id : goodsList[0].id;
}
window.trRollGoods = trRollGoods;

/**
 * 用途：往海滩上补一批海货。
 * 职责：仅按批次给 stock 加数，不判断是不是补货日。
 * 参数：beach（object）海货存档；waveIndex（number）本周第几批，从 1 起。
 * 返回：这一批补进的件数。
 * 异常：不抛出。
 * 副作用：写 beach.stock。
 * 前提：setup.trBeach 的 baseCount 与 perWave 已定义。
 * 风险：同一种可能在一批里连着出几次，表里没有做去重。
 */
function trSpawnWave(beach, waveIndex) {
    const waveConfig = setup.trBeach;
    const extraCount = window.maplebirch.utils.random(0, 1, true);
    const spawnCount = waveConfig.baseCount + waveConfig.perWave * waveIndex + extraCount;

    for (let spawnIndex = 0; spawnIndex < spawnCount; spawnIndex += 1) {
        const goodsId = trRollGoods();
        trStockAdd("beach", goodsId, 1);
    }
    return spawnCount;
}
window.trSpawnWave = trSpawnWave;

/**
 * 用途：取得海货存档，并把从上次登录到今天之间该补的批次补上。
 * 职责：仅负责建表、按天推进与清空周日，不负责拾取与出售。
 * 参数：无，读 V.tr_beach。
 * 返回：补齐后的 V.tr_beach 本体。
 * 异常：不抛出。
 * 副作用：写 V.tr_beach 的 stock、bag、day、stallDay、stallSold。
 * 前提：setup.trBeach 与 setup.trBeachGoods 已加载。
 * 风险：一次登录跨过多天时逐日补算，补算期间每天都按规则清空或补货，与逐日登录的结果一致。
 */
function trBeachEnsure() {
    if (!trIsPlainObject(V.tr_beach)) V.tr_beach = {};
    const beach = V.tr_beach;
    const today = trToday();
    trEnsureFields(beach, [
        ["stallSold", "num", 0],
        ["stallDay", "num", -1],
        ["day", "num", today - 1],
    ]);

    // 头一次打开时把昨天当作起点，当天的批次照着规则补上。
    if (beach.day > today) beach.day = today;

    while (beach.day < today) {
        beach.day += 1;
        const dayOffset = trSundayOffsetOf(beach.day);
        if (dayOffset === 0) {
            trStockZero("beach");
            continue;
        }
        if (dayOffset % setup.trBeach.waveDays !== 0) continue;
        trSpawnWave(beach, dayOffset / setup.trBeach.waveDays);
    }
    return beach;
}
window.trBeachEnsure = trBeachEnsure;

/**
 * 用途：把海滩上现有的海货全部捡进手里。
 * 职责：仅负责从 stock 挪到 bag，不推进时间，也不计价。
 * 参数：无。
 * 返回：结果对象；海滩上没有海货时返回对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写 beach.stock 与 beach.bag。
 * 前提：无。
 * 风险：一次捡完全部，海滩清空后要等下一批补货。
 */
function trBeachPick() {
    const beach = trBeachEnsure();
    const pickedParts = [];
    let pickedCount = 0;

    for (const goods of setup.trBeachGoods.LIST) {
        const stockAmount = trStockGet("beach", goods.id);
        if (stockAmount <= 0) continue;

        trStockAdd("bag", goods.id, stockAmount);
        trStockSet("beach", goods.id, 0);
        pickedCount += stockAmount;
        pickedParts.push({ cn_name: goods.cn_name, count: stockAmount, unit: goods.unit });
    }

    if (pickedCount <= 0) return trSetActionResult("beach.empty");
    return trSetActionResult("beach.picked", { count: pickedCount, parts: pickedParts });
}
window.trBeachPick = trBeachPick;

/**
 * 用途：判断集市摊位此刻收不收海货。
 * 职责：仅看时辰，不看地点与身上有没有货。
 * 参数：无。
 * 返回：在开摊时段内返回 true，否则返回 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：时段取自 setup.trBeach.stall，改动这一项会同时影响摊位的显示与出售。
 */
function trBeachStallOpen() {
    const stallConfig = setup.trBeach.stall;
    const currentHour = trNum(window.Time.hour, 0);
    return currentHour >= stallConfig.open && currentHour <= stallConfig.close;
}
window.trBeachStallOpen = trBeachStallOpen;

/**
 * 用途：算出今天摊位还能收几件海货。
 * 职责：仅做需求减已售，不判断能不能开摊。
 * 参数：无。
 * 返回：非负整数。
 * 异常：不抛出。
 * 副作用：经 trBeachEnsure 推进存档。
 * 前提：无。
 * 风险：跨天时 stallDay 未更新前，已售量按 0 计。
 */
function trBeachStallLeft() {
    const beach = trBeachEnsure();
    const today = trToday();

    let soldToday = 0;
    if (beach.stallDay === today) soldToday = beach.stallSold;
    return Math.max(0, setup.trBeach.stall.demand - soldToday);
}
window.trBeachStallLeft = trBeachStallLeft;

/**
 * 用途：把身上的海货卖给集市摊位。
 * 职责：仅负责按单价从高到低分配出售、扣库存与收款，不负责开摊条件。
 * 参数：无。
 * 返回：结果对象；未开摊、摊位已满、身上无货时返回对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写 beach.bag、stallDay、stallSold，写 V.money。
 * 前提：无。
 * 风险：单价高的先出手，配额用尽后剩下的货压在手里等第二天。
 */
function trBeachSell() {
    const beach = trBeachEnsure();
    if (!trBeachStallOpen()) return trSetActionResult("beach.closed");

    const remainingDemand = trBeachStallLeft();
    if (remainingDemand <= 0) return trSetActionResult("beach.crowded");

    const bagRows = [];
    for (const goods of setup.trBeachGoods.LIST) {
        const bagAmount = trStockGet("bag", goods.id);
        if (bagAmount <= 0) continue;
        bagRows.push({ id: goods.id, count: bagAmount, cn_name: goods.cn_name, unit: goods.unit, price: goods.price });
    }
    if (bagRows.length === 0) return trSetActionResult("beach.noGoods");
    bagRows.sort((leftRow, rightRow) => rightRow.price - leftRow.price);

    let remainingQuota = remainingDemand;
    let soldCount = 0;
    let income = 0;
    const soldParts = [];

    for (const bagRow of bagRows) {
        if (remainingQuota <= 0) break;

        const takenCount = Math.min(bagRow.count, remainingQuota);
        trStockSet("bag", bagRow.id, bagRow.count - takenCount);
        remainingQuota -= takenCount;
        soldCount += takenCount;

        income += bagRow.price * takenCount;
        soldParts.push({ cn_name: bagRow.cn_name, count: takenCount, unit: bagRow.unit });
    }

    const today = trToday();
    if (beach.stallDay !== today) {
        beach.stallDay = today;
        beach.stallSold = 0;
    }
    beach.stallSold += soldCount;
    trMoneyAdd(income);

    return trSetActionResult("beach.sold", { count: soldCount, parts: soldParts, income });
}
window.trBeachSell = trBeachSell;

/**
 * 用途：生成背包里海货的行数据。
 * 职责：仅读海货清单与手上的数量，不负责计价与出售。
 * 参数：无。
 * 返回：行对象数组 { icon, cn_name, n }；一件也没有时返回空数组。
 * 异常：不抛出。
 * 副作用：经 trBeachEnsure 推进存档。
 * 前提：setup.trBeachGoods 与图标解析表已加载。
 * 风险：图标键经 trBagIcon 解析，白名单外的键会拼出可能不存在的路径。
 */
function trBagBeach() {
    const beach = trBeachEnsure();
    const bagRows = [];
    for (const goods of setup.trBeachGoods.LIST) {
        const amount = trStockGet("bag", goods.id);
        if (amount <= 0) continue;
        bagRows.push({ icon: trBagIcon(goods.id), cn_name: goods.cn_name, n: amount });
    }
    return bagRows;
}
window.trBagBeach = trBagBeach;

maplebirch.define("mod.beach", {
    dependencies: [],
    Init() {
        // 潮线边的一批货，海滩页与本模组的摊位共用一个存档。
        maplebirch.dynamic.regStateEvent("append", "tr:trBeachPick", {
            output: "trBeachPick",
            cond: () => true,
            extra: { passage: ["Beach"] },
        });

        // 集市摊位挂在康努达塔斯街，开摊时段内才出现。
        maplebirch.dynamic.regStateEvent("append", "tr:beachStall", {
            output: "trBeachStall",
            cond: () => trBeachStallOpen(),
            extra: { passage: ["Connudatus Street"] },
        });
    },
});

