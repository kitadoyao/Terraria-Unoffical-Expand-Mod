// 玩家手上的玻璃与彩绘玻璃。玻璃从玻璃厂买，一块一便士；彩绘玻璃在熔炉里用宝石着色。
// 数量走统一库存层：原色玻璃是 pane 分类（固定一个 pane 条目），彩绘玻璃是 stained 分类，
// 一件物品一个顶层键，读写经 trStockGet / trStockAdd / trStockTake；本对象不再存数量。


// 原色玻璃在库存层里只有这一件，id 固定。
const trGlassPaneId = "pane";

/**
 * 用途：读取手上的玻璃块数。
 * 职责：仅转发到统一库存层，不判断能否使用。
 * 参数：无。
 * 返回：玻璃块数。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trGlassCount() {
    return trStockGet("pane", trGlassPaneId);
}
window.trGlassCount = trGlassCount;

// 一批所缺的料：玻璃一项，配方里的宝石各一项。
function trStainMissing(entry) {
    const missingRows = [];
    const glassOwned = trStockGet("pane", trGlassPaneId);
    if (glassOwned < entry.glass) {
        missingRows.push({ cn_name: "玻璃", lack: entry.glass - glassOwned });
    }

    for (const gem of entry.gems) {
        const source = setup.trMineGem.LIST.find(candidate => candidate.id === gem.id);
        const ownedAmount = trStockGet("gem", gem.id);
        if (ownedAmount < gem.count) {
            const gemName = source ? source.cn_name : gem.id;
            missingRows.push({ cn_name: gemName, lack: gem.count - ownedAmount });
        }
    }
    return missingRows;
}
window.trStainMissing = trStainMissing;

/**
 * 用途：算出某种彩绘玻璃眼下能着几批。
 * 职责：仅取玻璃与配方宝石两项限值的最小值，不判断有没有熔炉。
 * 参数：stainedId（string）彩绘玻璃 id。
 * 返回：可着色的批数；配方不存在或缺料时为 0。
 * 异常：不抛出。
 * 副作用：读取统一库存层的 pane 与 gem 分类。
 * 前提：setup.trStainedGlass.LIST 与 setup.trMineGem.LIST 已加载。
 * 风险：配方里的宝石 id 写错时该宝石的存量按 0 计，整批着色恒为 0。
 */
function trStainMax(stainedId) {
    const entry = setup.trStainedGlass.LIST.find(candidate => candidate.id === stainedId);
    if (!entry) return 0;

    const glassLimit = Math.floor(trStockGet("pane", trGlassPaneId) / entry.glass);
    let maxBatches = Math.max(0, glassLimit);

    for (const gem of entry.gems) {
        const ownedAmount = trStockGet("gem", gem.id);
        const gemLimit = Math.floor(ownedAmount / gem.count);
        maxBatches = Math.min(maxBatches, gemLimit);
    }
    return maxBatches;
}
window.trStainMax = trStainMax;

/**
 * 用途：在熔炉里把玻璃与宝石着成彩绘玻璃。
 * 职责：仅负责批数上下限、扣玻璃与宝石、入库，不判断炉子，也不推进时间。
 * 参数：stainedId（string）彩绘玻璃 id；requestedBatches（any）着几批，可为空表示着满。
 * 返回：结果对象；配方不存在、缺料或请求批数为 0 时为对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写统一库存层的 pane、stained 与 gem 分类。
 * 前提：无。
 * 风险：一次着色扣多种宝石，调用点一次算好批数；请求超过上限时按上限着色，capped 给出该上限。
 */
function trStainGlass(stainedId, requestedBatches) {
    const entry = setup.trStainedGlass.LIST.find(candidate => candidate.id === stainedId);
    if (!entry) return trSetActionResult("stain.noRecipe");

    const maxBatches = trStainMax(stainedId);
    if (maxBatches < 1) return trSetActionResult("stain.lack", { missing: trStainMissing(entry) });

    const wantBatches = trStockWant(requestedBatches, maxBatches);
    const batches = Math.min(maxBatches, wantBatches);
    if (batches <= 0) return trSetActionResult("smelt.ask");

    trStockTake("pane", trGlassPaneId, entry.glass * batches);
    for (const gem of entry.gems) {
        trStockTake("gem", gem.id, gem.count * batches);
    }

    const ownedAmount = trStockAdd("stained", stainedId, entry.batch * batches);
    let cappedBatches = 0;
    if (batches < wantBatches) cappedBatches = maxBatches;

    return trSetActionResult("stain.done", {
        cn_name: entry.cn_name,
        unit: entry.unit,
        count: entry.batch * batches,
        batches: batches,
        capped: cappedBatches,
        have: ownedAmount,
        glassLeft: trStockGet("pane", trGlassPaneId),
    });
}
window.trStainGlass = trStainGlass;

/**
 * 用途：给出玻璃厂货架的行数据。
 * 职责：仅组装玻璃一行与几档买入回调，不判断点击时的余额。
 * 参数：无。
 * 返回：一行的数组，行含 id、cn_name、unit、icon、des、price、owned 与 buttons。
 * 异常：不抛出。
 * 副作用：经 trTradeRows 生成行数据。
 * 前提：setup.trGlass 已加载。
 * 风险：按钮的可用性不在行里判定，钱不够时点击得到 glass.poor 的结果码。
 */
function trGlassBuyRows() {
    return trTradeRows("pane", "buy");
}
window.trGlassBuyRows = trGlassBuyRows;

/**
 * 用途：给出玻璃厂收购彩绘玻璃的行数据。
 * 职责：仅按持货组装行与卖出回调，不结账，也不列手上没有的颜色。
 * 参数：无。
 * 返回：行数组，每项含 id、cn_name、unit、icon、des、price、per、owned、sellable 与 buttons。
 * 异常：不抛出。
 * 副作用：经 trTradeRows 生成行数据。
 * 前提：trBagIcon 与 setup.trStainedGlass.LIST 可用。
 * 风险：可用状态按生成时的持货算，货格生成后库存变化，点击时由 trTrade 再判一次。
 */
function trStainedSellRows() {
    return trTradeRows("stained", "sell");
}
window.trStainedSellRows = trStainedSellRows;
maplebirch.define("mod.glass", {
    dependencies: [],
    // 注册麋鹿街的入口，排在冶炼厂的那条之后。
    Init() {
        maplebirch.dynamic.regStateEvent("append", "tr:glassEntry", {
            output: "trGlassEntry",
            cond: () => true,
            extra: { passage: ["Elk Street"] },
        });
    },
});

