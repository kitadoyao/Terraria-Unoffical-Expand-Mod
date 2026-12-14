// 林地存档。同一份数据存两种形态：当前地块用活动字段（trees/pending/grove），
// 其余地块各存一份快照在 lots[id]。换地块时先把活动字段存回快照，再把新快照载入活动字段。
// 镜头外的地块同样按周出产，数据保存在各自的快照里。


/**
 * 用途：取一周的天数。
 * 职责：仅读配置，不负责周序号换算。
 * 参数：无。
 * 返回：一周天数。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trCore 已定义。
 * 风险：无。
 */
function trWeekLength() {
    return setup.trCore.WEEK_DAYS;
}
window.trWeekLength = trWeekLength;

/**
 * 用途：按地块 id 取地块配置。
 * 职责：仅查配置表，不负责该地块是否已购。
 * 参数：siteId（string）地块 id，可为空。
 * 返回：配置对象；没有匹配时返回 null。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestSites 已定义。
 * 风险：id 拼错时返回 null，调用点需要自行判空。
 */
function trForestSiteById(siteId) {
    const siteConfig = setup.trForestSites.find(candidate => candidate.id === siteId);
    if (!siteConfig) return null;
    return siteConfig;
}
window.trForestSiteById = trForestSiteById;

/**
 * 用途：取某地块的果园计数表。
 * 职责：仅按活动地块与快照两条路径取值，不负责建表。
 * 参数：forest（object）林地存档；siteId（string）地块 id。
 * 返回：计数表对象；快照缺失时返回 null。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：forest 由 trForestEnsure 产出。
 * 风险：当前地块返回活动字段的引用，其余地块返回快照里的引用，写操作落到不同对象。
 */
function trForestSiteGrove(forest, siteId) {
    if (siteId === forest.site) return forest.grove;

    const lotSnapshot = forest.lots[siteId];
    if (!lotSnapshot) return null;
    return lotSnapshot.grove;
}
window.trForestSiteGrove = trForestSiteGrove;

/**
 * 用途：取某地块的待收产出表。
 * 职责：仅按活动地块与快照两条路径取值，不负责清洗。
 * 参数：forest（object）林地存档；siteId（string）地块 id。
 * 返回：待收表对象；快照缺失或字段非法时返回空对象。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：缺失时返回的是新空对象，对该对象的写入不会保存。
 */
function trForestSitePending(forest, siteId) {
    if (siteId === forest.site) return forest.pending;

    const lotSnapshot = forest.lots[siteId];
    if (!lotSnapshot) return {};
    if (!trIsPlainObject(lotSnapshot.pending)) return {};
    return lotSnapshot.pending;
}
window.trForestSitePending = trForestSitePending;

/**
 * 用途：统计待收产出的总件数。
 * 职责：仅按树种与物产两层求和，不负责分类。
 * 参数：pendingTable（object）待收表。
 * 返回：总件数，非数按 0 计。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：不同物产按件数相加，价值差未计入。
 */
function trForestPendingCount(pendingTable) {
    let totalAmount = 0;
    for (const treeId of Object.keys(pendingTable)) {
        const bucketTable = pendingTable[treeId];
        if (!trIsPlainObject(bucketTable)) continue;

        for (const itemKey of Object.keys(bucketTable)) {
            totalAmount += trCountInt(bucketTable[itemKey], 0);
        }
    }
    return totalAmount;
}
window.trForestPendingCount = trForestPendingCount;

/**
 * 用途：把待收产出按物产汇总成一张平表。
 * 职责：仅做键合并与累加，不负责排序。
 * 参数：pendingTable（object）待收表。
 * 返回：物产 id 到件数的对象。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：同名物产在不同树种下被合并，来源树种不可辨。
 */
function trForestPendingFlat(pendingTable) {
    const flattenedTotals = {};
    for (const treeId of Object.keys(pendingTable)) {
        const bucketTable = pendingTable[treeId];
        if (!trIsPlainObject(bucketTable)) continue;

        for (const itemKey of Object.keys(bucketTable)) {
            const amount = trCountInt(bucketTable[itemKey], 0);
            if (amount <= 0) continue;

            let existingAmount = 0;
            if (Number.isFinite(flattenedTotals[itemKey])) existingAmount = flattenedTotals[itemKey];
            flattenedTotals[itemKey] = existingAmount + amount;
        }
    }
    return flattenedTotals;
}
window.trForestPendingFlat = trForestPendingFlat;

/**
 * 用途：算出当前是第几周。
 * 职责：仅按天数整除，不负责周边界与结算。
 * 参数：无。
 * 返回：向下取整的周序号。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trCore 已定义。
 * 风险：序号从第 0 周开始，与显示用的第 1 周相差 1。
 */
function trForestWeekIndex() {
    const elapsedDays = trToday();
    const elapsedWeeks = elapsedDays / trWeekLength();
    return Math.floor(elapsedWeeks);
}
window.trForestWeekIndex = trForestWeekIndex;

/**
 * 用途：清洗待收表，移除未登记树种并归一数量。
 * 职责：仅处理树种与数量两层，不负责建表。
 * 参数：pendingTable（object）待收表，必须可写。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：就地删除与改写 pendingTable。
 * 前提：setup.trForestTrees 已定义。
 * 风险：删除树种配置等同于删除存档里的对应产出。
 */
function trNormalizePending(pendingTable) {
    for (const treeId of Object.keys(pendingTable)) {
        if (!setup.trForestTrees.some(tree => tree.id === treeId)) {
            delete pendingTable[treeId];
            continue;
        }

        if (!trIsPlainObject(pendingTable[treeId])) pendingTable[treeId] = {};

        const bucketTable = pendingTable[treeId];
        for (const itemKey of Object.keys(bucketTable)) {
            bucketTable[itemKey] = trCountInt(bucketTable[itemKey], 0);
        }
    }
}
window.trNormalizePending = trNormalizePending;

/**
 * 用途：把某树种的栽种日列表对齐到现存株数。
 * 职责：只收敛列表长度与日期字段，不判断树龄是否达到砍伐门槛。
 * 参数：growthTable（object）栽种日表，必须可写；treeId（string）树种 id；treeCount（number）现存株数。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：就地改写 growthTable[treeId]。
 * 前提：treeCount 已由对应的株数字段收敛。
 * 风险：旧档没有栽种日时按第 0 天入册，已有存档里的树一进入本版即可砍伐。
 */
function trNormalizeGrowth(growthTable, treeId, treeCount) {
    const storedDays = growthTable[treeId];
    const plantDays = [];

    if (Array.isArray(storedDays)) {
        for (const storedDay of storedDays) {
            if (!Number.isFinite(storedDay) || storedDay < 0) continue;
            plantDays.push(Math.floor(storedDay));
        }
    }

    const expectedCount = trCountInt(treeCount, 0);
    while (plantDays.length < expectedCount) plantDays.push(0);
    if (plantDays.length > expectedCount) plantDays.length = expectedCount;
    plantDays.sort((earlierDay, laterDay) => earlierDay - laterDay);
    growthTable[treeId] = plantDays;
}
window.trNormalizeGrowth = trNormalizeGrowth;

/**
 * 用途：取得可用的林地存档，缺失字段按缺省值补齐。
 * 职责：仅负责编排字段归一与快照同步，清洗细节在 trNormalizePending 内。
 * 参数：无。
 * 返回：V.tr_forest 对象。
 * 异常：不抛出。
 * 副作用：写 V.tr_forest 的 site、pending、lots、grove、growth、unlocked 等场景字段；
 *         种子、斧头与木料数量已移到统一库存层。
 * 前提：setup.trForestSites 与 setup.trForestTrees 已定义。
 * 风险：每次调用都同步活动字段与快照，快照里的旧值会被活动字段覆盖。
 */
function trForestEnsure() {
    if (!trIsPlainObject(V.tr_forest)) V.tr_forest = {};
    const forest = V.tr_forest;

    trEnsureFields(forest, [
        ["contract", "bool", false],
        ["signedDay", "num", 0],
        ["site", "str", ""],
        ["pending", "obj", {}],
        ["unlockNames", "arr", []],
        ["lastCollect", "obj", { gain: {}, waiting: [] }],
        ["leasePaid", "nonneg", 0],
        ["unlocked", "obj", {}],
        ["grove", "obj", {}],
        ["growth", "obj", {}],
    ]);
    forest.noticeWeeks = trCountInt(forest.noticeWeeks, 0);
    trNormalizePending(forest.pending);
    trEnsureFields(forest.lastCollect, [["gain", "obj", {}], ["waiting", "arr", []]]);

    for (const tree of setup.trForestTrees) {
        if (tree.unlock !== "always") trEnsureFields(forest.unlocked, [[tree.id, "bool", false]]);
        if (tree.id === "forest") continue;

        const groveCount = Number(forest.grove[tree.id]);
        forest.grove[tree.id] = trCountInt(groveCount, 0);
    }

    if (!trIsPlainObject(forest.flags)) forest.flags = {};
    trEnsureFields(forest.flags, ["catacombs", "seaEnd", "wolfCave", "bloodMoon"].map(flagKey => [flagKey, "bool", false]));

    if (!Number.isFinite(forest.settledWeek)) forest.settledWeek = Math.max(0, trForestWeekIndex());

    if (!Array.isArray(forest.sites)) forest.sites = [];
    forest.sites = [...new Set(forest.sites.filter(siteId => trForestSiteById(siteId)))];

    if (!trIsPlainObject(forest.lots)) forest.lots = {};

    if (!forest.sites.includes(forest.site)) {
        const nextSite = forest.sites[0] || "";
        forest.site = nextSite;
        if (nextSite) {
            const nextSnapshot = trIsPlainObject(forest.lots[nextSite]) ? forest.lots[nextSite] : {};
            const nextTreeCount = Number(nextSnapshot.trees);
            if (Number.isFinite(nextTreeCount)) forest.trees = Math.max(0, Math.floor(nextTreeCount));
            else {
                const nextSiteConfig = trForestSiteById(nextSite);
                if (nextSiteConfig) forest.trees = nextSiteConfig.plots;
            }
            if (trIsPlainObject(nextSnapshot.pending)) forest.pending = nextSnapshot.pending;
            if (trIsPlainObject(nextSnapshot.grove)) forest.grove = nextSnapshot.grove;
            if (trIsPlainObject(nextSnapshot.growth)) forest.growth = nextSnapshot.growth;
        }
    }

    const pickAlreadyOwned = forest.sites.includes(forest.pick);
    if (!trForestSiteById(forest.pick) || pickAlreadyOwned) forest.pick = "";

    for (const lotId of Object.keys(forest.lots)) {
        if (trForestSiteById(lotId)) continue;
        delete forest.lots[lotId];
    }

    // 各地块快照。当前地块的 pending 与 grove 与活动字段共用同一个对象。
    for (const siteId of forest.sites) {
        let lotSnapshot = {};
        if (trIsPlainObject(forest.lots[siteId])) lotSnapshot = forest.lots[siteId];

        const siteConfig = trForestSiteById(siteId);
        const isActiveSite = siteId === forest.site;

        const storedTreeCount = Number(lotSnapshot.trees);
        const hasUsableTreeCount = Number.isFinite(storedTreeCount) && storedTreeCount >= 0;
        if (hasUsableTreeCount) lotSnapshot.trees = Math.floor(storedTreeCount);
        else lotSnapshot.trees = siteConfig.plots;

        // 活动地块的株数已在动作里改过，先同步到快照再归一成长日，避免旧株数截断新树。
        if (isActiveSite) {
            const activeTreeCount = Number(forest.trees);
            if (Number.isFinite(activeTreeCount) && activeTreeCount >= 0) {
                lotSnapshot.trees = Math.floor(activeTreeCount);
            }
        }

        for (const field of ["pending", "grove", "growth"]) {
            if (isActiveSite) lotSnapshot[field] = forest[field];
            else if (!trIsPlainObject(lotSnapshot[field])) lotSnapshot[field] = {};
        }
        trNormalizePending(lotSnapshot.pending);

        for (const tree of setup.trForestTrees) {
            let treeCount = trCountInt(lotSnapshot.grove[tree.id], 0);
            if (tree.id === "forest") treeCount = trCountInt(lotSnapshot.trees, 0);
            trNormalizeGrowth(lotSnapshot.growth, tree.id, treeCount);
        }

        trEnsureFields(lotSnapshot, [["signedDay", "num", forest.signedDay]]);

        forest.lots[siteId] = lotSnapshot;
    }

    forest.contract = forest.sites.length > 0;

    const activeSiteConfig = trForestSiteById(forest.site);
    if (activeSiteConfig) {
        const hasUsableActiveTreeCount = Number.isFinite(forest.trees) && forest.trees >= 0;
        if (!hasUsableActiveTreeCount) forest.trees = activeSiteConfig.plots;
        if (forest.lots[forest.site]) forest.lots[forest.site].trees = forest.trees;
    }

    for (const tree of setup.trForestTrees) {
        let treeCount = trCountInt(forest.grove[tree.id], 0);
        if (tree.id === "forest") treeCount = trCountInt(forest.trees, 0);
        trNormalizeGrowth(forest.growth, tree.id, treeCount);
    }
    return forest;
}
window.trForestEnsure = trForestEnsure;

/**
 * 用途：把活动字段写回指定地块的快照。
 * 职责：仅负责写快照，不负责切换地块。
 * 参数：siteId（string）地块 id，可为空。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 forest.lots[siteId] 的 trees、pending、grove 与 growth。
 * 前提：forest 已由 trForestEnsure 产出。
 * 风险：快照的 pending、grove 与 growth 引用活动字段的同一个对象，后续改活动字段会同时改到快照。
 */
function trForestSaveLot(siteId) {
    const forest = V.tr_forest;
    if (!forest) return;
    if (!trIsPlainObject(forest.lots)) return;
    if (!trForestSiteById(siteId)) return;

    let previousSnapshot = {};
    if (trIsPlainObject(forest.lots[siteId])) previousSnapshot = forest.lots[siteId];

    forest.lots[siteId] = {
        trees: trCountInt(forest.trees, 0),
        pending: forest.pending,
        grove: forest.grove,
        growth: forest.growth,
        signedDay: previousSnapshot.signedDay,
    };
}
window.trForestSaveLot = trForestSaveLot;

/**
 * 用途：切换当前地块。
 * 职责：仅负责存旧快照并载入新快照，不负责租约与解锁。
 * 参数：siteId（string）目标地块 id。
 * 返回：true 表示切换完成；未拥有、已是当前地块或快照缺失时返回 false。
 * 异常：不抛出。
 * 副作用：写 forest.site、trees、pending、grove、growth 与旧地块快照。
 * 前提：forest 已由 trForestEnsure 产出。
 * 风险：快照缺失时返回 false，但旧地块快照已写入，数据已发生部分变更。
 */
function trForestSetActive(siteId) {
    const forest = trForestEnsure();
    if (!forest.sites.includes(siteId)) return false;
    if (siteId === forest.site) return false;

    trForestSaveLot(forest.site);

    const lotSnapshot = forest.lots[siteId];
    if (!lotSnapshot) return false;
    if (!trForestSiteById(siteId)) return false;

    forest.site = siteId;
    forest.trees = lotSnapshot.trees;
    forest.pending = lotSnapshot.pending;
    forest.grove = lotSnapshot.grove;
    forest.growth = lotSnapshot.growth;
    return true;
}
window.trForestSetActive = trForestSetActive;

/**
 * 用途：算出某地块的可栽种上限。
 * 职责：仅把配置的地块加成加到全局上限上，不负责当前已栽数量。
 * 参数：siteId（string）地块 id。
 * 返回：可栽种总株数。
 * 异常：地块 id 未登记时抛 Error。
 * 副作用：无。
 * 前提：setup.trForestPlantMax 已定义。
 * 风险：抛错会中断调用点所在段落。
 */
function trForestSitePlantCap(siteId) {
    const siteConfig = trForestSiteById(siteId);
    if (!siteConfig) throw new Error("未知地块 id：" + siteId);

    const plantBonus = Number(siteConfig.plantBonus);
    return setup.trForestPlantMax + plantBonus;
}
window.trForestSitePlantCap = trForestSitePlantCap;

/**
 * 用途：取某地块的初始树位数。
 * 职责：仅读配置并取整，不含加成。
 * 参数：siteId（string）地块 id。
 * 返回：地块数，向下取整。
 * 异常：地块 id 未登记时抛 Error。
 * 副作用：无。
 * 前提：无。
 * 风险：与 trForestSitePlantCap 口径不同，前者含加成，后者不含。
 */
function trForestSitePlots(siteId) {
    const siteConfig = trForestSiteById(siteId);
    if (!siteConfig) throw new Error("未知地块 id：" + siteId);

    const plotCount = Number(siteConfig.plots);
    return Math.floor(plotCount);
}
window.trForestSitePlots = trForestSitePlots;

/**
 * 用途：取当前地块的配置。
 * 职责：仅按活动地块取值并回退到第一个已购地块，不负责切换。
 * 参数：无。
 * 返回：地块配置对象；没有任何地块时返回 null。
 * 异常：不抛出。
 * 副作用：无。trForestEnsure 会就地归一。
 * 前提：无。
 * 风险：无。
 */
function trForestSite() {
    const forest = trForestEnsure();

    let siteId = forest.site;
    if (!siteId && Array.isArray(forest.sites)) siteId = forest.sites[0];
    if (!siteId) return null;

    return trForestSiteById(siteId);
}
window.trForestSite = trForestSite;

/**
 * 用途：选定一块待购地块。
 * 职责：仅负责写 pick 字段，不负责购买。
 * 参数：siteId（string）地块 id。
 * 返回：forest 对象；id 未登记时原样返回且不改字段。
 * 异常：不抛出。
 * 副作用：未拥有的地块写入 pick。
 * 前提：无。
 * 风险：pick 只用于购买流程，与当前活动地块是两个字段。
 */
function trForestChooseSite(siteId) {
    const forest = trForestEnsure();
    if (!trForestSiteById(siteId)) return forest;

    const isOwned = forest.sites.includes(siteId);
    if (!isOwned) forest.pick = siteId;
    return forest;
}
window.trForestChooseSite = trForestChooseSite;

/**
 * 用途：取待购地块的配置。
 * 职责：仅读 pick 字段，不校验是否已拥有。
 * 参数：无。
 * 返回：地块配置对象；没有选择时返回 null。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trForestPick() {
    const forest = trForestEnsure();
    return trForestSiteById(forest.pick);
}
window.trForestPick = trForestPick;

/**
 * 用途：取当前地块或某个树种的株数。
 * 职责：仅按分组返回株数，不负责上限。
 * 参数：group（string）树种 id，默认 "forest"，表示当前地块。
 * 返回：株数；未签租约或没有活动地块时为 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险："forest" 同时表示“当前地块”与一个树种 id，语义重载。
 */
function trForestTrees(group = "forest") {
    const forest = trForestEnsure();

    if (group === "forest") {
        if (!trForestSite()) return 0;
        return forest.trees;
    }

    if (!forest.contract) return 0;
    return trCountInt(forest.grove[group], 0);
}
window.trForestTrees = trForestTrees;

/**
 * 用途：统计全部株数。
 * 职责：仅做分类求和，不负责上限。
 * 参数：无。
 * 返回：各树种与当前地块株数之和。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险："forest" 的计数在活动字段，其余树种在 grove 表，两处口径不同。
 */
function trForestTotalTrees() {
    const forest = trForestEnsure();
    const hasActiveSite = Boolean(forest.site);

    let totalTreeCount = 0;
    for (const tree of setup.trForestTrees) {
        if (tree.id === "forest") {
            if (hasActiveSite) totalTreeCount += trCountInt(forest.trees, 0);
            continue;
        }
        totalTreeCount += trCountInt(forest.grove[tree.id], 0);
    }
    return totalTreeCount;
}
window.trForestTotalTrees = trForestTotalTrees;

/**
 * 用途：统计手上可用来砍伐的斧头总数。
 * 职责：仅按斧头表求和，不判断树种树龄，也不区分斧头种类。
 * 参数：无。
 * 返回：斧头把数；没有斧头时返回 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestAxes 已定义。
 * 风险：斧头只做持有判定，外观差异不参与任何产量计算。
 */
function trForestAxeCount() {
    const forest = trForestEnsure();
    let axeTotal = 0;
    for (const axe of setup.trForestAxes) {
        axeTotal += trStockGet("axe", axe.id);
    }
    return axeTotal;
}
window.trForestAxeCount = trForestAxeCount;

