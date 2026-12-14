

/**
 * 用途：清洗待酿队列，丢弃不可用批次并补齐缺省字段。
 * 职责：仅做单批次字段归一，不负责排序与出桶判定。
 * 参数：queue（array）待酿批次数组；today（number）当天序号，作为 readyDay 的缺省值。
 * 返回：清洗后的新数组，原数组不被修改。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trBrew.bottlesPerBatch 已定义。
 * 风险：readyDay 非有限数的批次按今天就绪处理，会立即出现在可收取列表。
 */
function trCleanQueue(queue, today) {
    const cleanedQueue = [];
    for (const queuedBatch of queue) {
        if (!queuedBatch) continue;
        if (typeof queuedBatch.id !== "string") continue;
        if (!trBrewRecipeExists(queuedBatch.id)) continue;

        const normalizedBatch = {
            id: queuedBatch.id,
            readyDay: trNum(queuedBatch.readyDay, today),
            count: trCountInt(queuedBatch.count, setup.trBrew.bottlesPerBatch),
        };

        if (queuedBatch.fine === true) normalizedBatch.fine = true;
        cleanedQueue.push(normalizedBatch);
    }
    return cleanedQueue;
}
window.trCleanQueue = trCleanQueue;

/**
 * 用途：取得可用的酿酒存档，缺失字段按缺省值补齐。
 * 职责：仅编排队列清洗与字段补默认，具体规则在 trCleanQueue 与 trEnsureFields 声明表内。
 * 参数：无。
 * 返回：V.tr_brew 对象。
 * 异常：不抛出。
 * 副作用：写 V.tr_brew、V.keg_counts 以及其中的库存、队列、日期字段。
 * 前提：window.Time 已初始化。
 * 风险：每次调用都清洗库存，配方表变更后旧条目在读取时被删除，删除前没有备份。
 */
function trBrewEnsure() {
    if (!trIsPlainObject(V.tr_brew)) V.tr_brew = {};
    const brew = V.tr_brew;

    if (Array.isArray(brew.queue)) brew.queue = trCleanQueue(brew.queue, trToday());
    else brew.queue = [];

    trEnsureFields(brew, [
        ["sold", "nonneg", 0],
        ["soldToday", "nonneg", 0],
        ["pending", "nonneg", 0],
        ["lastPayout", "nonneg", 0],
        ["lastHarvestBottles", "nonneg", 0],
        ["lastSoldToday", "nonneg", 0],
        ["settledDay", "num", window.Time.date.midnight.timeStamp],
        ["noticeShownDay", "num", 0],
        ["lastHarvestNames", "str", ""],
    ]);
    trEnsureFields(V, [["keg_counts", "num", setup.trBrew.startingKegs]]);

    const storedCaskCount = trCountInt(brew.caskCount, 0);
    const caskLimit = setup.trBrewCaskMax;
    brew.caskCount = Math.min(storedCaskCount, caskLimit);

    // 陈酿占用数由队列派生，在唯一的存档入口算一次，调用点直接读 brew.fineBusy。
    let fineBusy = 0;
    for (const queuedBatch of brew.queue) {
        if (queuedBatch.fine === true) fineBusy += 1;
    }
    brew.fineBusy = fineBusy;

    return brew;
}
window.trBrewEnsure = trBrewEnsure;

/**
 * 用途：读取当前酒桶数量。
 * 职责：仅读取并收敛 V.keg_counts，不负责上限判定。
 * 参数：无。
 * 返回：非负整数；字段缺失时为 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trBrewKegCount() {
    return trCountInt(V.keg_counts, 0);
}
window.trBrewKegCount = trBrewKegCount;

