// 林地的入口页数据与挂载：地块状况、树种解锁。
// 解锁靠“走过某个地点”记标记，判定在 林地产出.js 的 unlockMet，这里只负责记录与检查。


/**
 * 用途：生成地块清单的行数据。
 * 职责：仅把配置与存档状态拼成字段，不负责购买与切换。
 * 参数：无。
 * 返回：行对象数组，含 id、名称、地块、果实系数、是否已购、是否当前、栽种上限、溢价与面积。
 * 异常：不抛出。id 取自配置表，溢价与面积换算不会遇到未登记 id。
 * 副作用：无。
 * 前提：setup.trForestSites 已定义。
 * 风险：每行都调用溢价与面积换算，配置多时重复计算。
 */
function trForestSiteRows() {
    const forest = trForestEnsure();
    const siteRows = [];

    for (const siteConfig of setup.trForestSites) {
        siteRows.push({
            id: siteConfig.id,
            cn_name: siteConfig.cn_name,
            plots: siteConfig.plots,
            fruitRate: siteConfig.fruitRate,
            des: siteConfig.des,
            owned: forest.sites.includes(siteConfig.id),
            active: forest.site === siteConfig.id,
            plantCap: trForestSitePlantCap(siteConfig.id),
            premium: trForestLeasePremium(siteConfig.id),
            hectares: trForestLeaseHectares(siteConfig.id),
        });
    }
    return siteRows;
}
window.trForestSiteRows = trForestSiteRows;

/**
 * 用途：生成树种的行数据。
 * 职责：仅负责株数、解锁与时辰字段，不负责渲染。
 * 参数：forest（object）林地存档。
 * 返回：行对象数组，含株数、成材株数、解锁与时辰字段。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：forest 由 trForestEnsure 产出。
 * 风险："forest" 的株数取活动字段，其余树种取 grove 表，两处口径不同。
 */
function trBuildTreeRows(forest) {
    const treeRows = [];
    const currentDay = trToday();
    const waitDays = setup.trForestChop.waitDays;

    for (const tree of setup.trForestTrees) {
        let treeCount = trCountInt(forest.grove[tree.id], 0);
        if (tree.id === "forest") treeCount = trCountInt(forest.trees, 0);

        let matureCount = 0;
        const plantDays = forest.growth[tree.id];
        if (Array.isArray(plantDays)) {
            for (const plantDay of plantDays) {
                if (plantDay + waitDays <= currentDay) matureCount += 1;
            }
        }

        const isAlwaysUnlocked = tree.unlock === "always";
        const wasUnlocked = forest.unlocked[tree.id] === true;

        treeRows.push({
            id: tree.id,
            cn_name: tree.cn_name,
            count: treeCount,
            matureCount,
            open: trForestWindowOpen(tree),
            windowText: tree.windowText,
            unlocked: isAlwaysUnlocked || wasUnlocked,
            fruits: tree.fruits,
            wood: tree.wood || "",
            unlockText: tree.unlockText || "",
        });
    }
    return treeRows;
}
window.trBuildTreeRows = trBuildTreeRows;

/**
 * 用途：生成已购地块的行数据与待收总数。
 * 职责：仅汇总株数与待收，不负责排序。
 * 参数：forest（object）林地存档；siteRows（array）地块行数组。
 * 返回：{ lotRows, totalPendingCount }。
 * 异常：不抛出。快照缺失时读取 trees 抛 TypeError。
 * 副作用：无。
 * 前提：forest 与 siteRows 已产出。
 * 风险：活动地块的株数改读 trForestTrees，可能与快照值不同。
 */
function trBuildLotRows(forest, siteRows) {
    const lotRows = [];
    let totalPendingCount = 0;

    for (const siteRow of siteRows) {
        if (!siteRow.owned) continue;

        const pendingTable = trForestSitePending(forest, siteRow.id);
        const pendingCount = trForestPendingCount(pendingTable);

        let treeCount = forest.lots[siteRow.id].trees;
        if (siteRow.id === forest.site) treeCount = trForestTrees();

        totalPendingCount += pendingCount;
        lotRows.push({
            id: siteRow.id,
            cn_name: siteRow.cn_name,
            active: siteRow.active,
            plots: siteRow.plots,
            des: siteRow.des,
            trees: treeCount,
            pendingCount,
            pendingText: trForestGoodsText(trForestPendingFlat(pendingTable)),
        });
    }

    return { lotRows, totalPendingCount };
}
window.trBuildLotRows = trBuildLotRows;

/**
 * 用途：统计种子总数。
 * 职责：仅求和，不负责分类。
 * 参数：seedRows（array）种子行数组。
 * 返回：总数。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trCountSeedStock(seedRows) {
    let seedTotal = 0;
    for (const seedRow of seedRows) seedTotal += seedRow.count;
    return seedTotal;
}
window.trCountSeedStock = trCountSeedStock;

/**
 * 用途：判断是否有可核收的树。
 * 职责：仅按株数与时辰判定，不负责待收数量。
 * 参数：treeRows（array）树种行数组。
 * 返回：存在株数大于 0 且时辰开放的行时返回 true，否则 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：有树但没有待收产出时仍返回 true。
 */
function trHasHarvestableTree(treeRows) {
    for (const treeRow of treeRows) {
        if (treeRow.count <= 0) continue;
        if (!treeRow.open) continue;
        return true;
    }
    return false;
}
window.trHasHarvestableTree = trHasHarvestableTree;

/**
 * 用途：判断是否有可栽的种子。
 * 职责：仅按行的 can 字段判定，不负责地块余量。
 * 参数：seedRows（array）种子行数组。
 * 返回：存在 can 为真时返回 true，否则 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：can 由 trForestSeedRows 给出，与地块余量是否同步取决于该函数。
 */
function trCanPlantSeed(seedRows) {
    for (const seedRow of seedRows) {
        if (!seedRow.can) continue;
        return true;
    }
    return false;
}
window.trCanPlantSeed = trCanPlantSeed;

/**
 * 用途：给出林地页需要的全部数据。
 * 职责：仅汇总各区块，不负责渲染与动作。
 * 参数：无。
 * 返回：含地块名、地块清单、株数、树种行、待收、库存、种子、持币与解锁名单的对象。
 * 异常：不抛出。
 * 副作用：无。trForestEnsure 会就地归一。
 * 前提：无。
 * 风险：一页内多次调用会重复计算全部行数据。
 */
function trForestUi() {
    const forest = trForestEnsure();
    const activeSite = trForestSite();

    const treeRows = trBuildTreeRows(forest);
    const seedRows = trForestSeedRows();

    const siteRows = trForestSiteRows();
    const lotResult = trBuildLotRows(forest, siteRows);
    const lotRows = lotResult.lotRows;
    const totalPendingCount = lotResult.totalPendingCount;

    const seedCount = trCountSeedStock(seedRows);
    const stockFlat = trStockGoodsFlat();

    const anyOpen = trHasHarvestableTree(treeRows);
    const canPlantAny = trCanPlantSeed(seedRows);

    let activeSiteName = "";
    let activeSiteTrait = "";
    if (activeSite) {
        activeSiteName = activeSite.cn_name;
        activeSiteTrait = activeSite.des;
    }

    return {
        site: activeSiteName,
        siteTrait: activeSiteTrait,
        lots: lotRows,
        lotsCount: lotRows.length,
        totalPendingCount,
        trees: trCountInt(forest.trees, 0),
        totalTrees: trForestTotalTrees(),
        treeRows,
        anyOpen,
        pendingFlat: trForestPendingFlat(forest.pending),
        pendingCount: trForestPendingCount(forest.pending),
        stockFlat,
        lastCollect: forest.lastCollect,
        saplings: trStockGet("sapling", "sapling"),
        seedRows,
        seedCount,
        maxTrees: trForestMaxTrees(),
        canPlantAny,
        money: trMoney(),
        noticeWeeks: forest.noticeWeeks,
        unlockNames: forest.unlockNames,
    };
}
window.trForestUi = trForestUi;

/**
 * 用途：注册一处地点解锁标记的挂载。
 * 职责：仅负责注册 gate，不负责解锁后的效果。
 * 参数：eventId（string）事件 id；passageList（array）段落名列表；flagKey（string）标记字段名。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：注册框架事件，进入地点后写 forest.flags 的对应字段。
 * 前提：maplebirch.dynamic 可用。
 * 风险：标记一经置真即不回退，条件变化也不撤销。
 */
function trRegisterUnlockFlag(eventId, passageList, flagKey) {
    maplebirch.dynamic.regStateEvent("gate", eventId, {
        cond: () => {
            const forest = trForestEnsure();
            return forest.flags[flagKey] !== true;
        },
        action: () => {
            const forest = trForestEnsure();
            forest.flags[flagKey] = true;
        },
        extra: { passage: passageList },
        priority: 14,
    });
}
window.trRegisterUnlockFlag = trRegisterUnlockFlag;

// 注册每周解锁检查与出产结算、林地入口、承租判定、周欠账补算与四处解锁标记。
maplebirch.define("mod.forest", {
    dependencies: [],
    // 注册每周的解锁查询与出产结算，以及市政厅、倒钩街的入口事件。
    Init() {
        // 每周两个事件：查新解锁、结出产，两者互不依赖。
        maplebirch.dynamic.regTimeEvent("onWeek", "tr:forestUnlock", {
            action: () => trForestCheckUnlocks(),
        });
        maplebirch.dynamic.regTimeEvent("onWeek", "tr:forestWeeklyYield", {
            action: () => trForestSettle(),
        });
        maplebirch.dynamic.regStateEvent("append", "tr:forestEntry", {
            output: "trForestEntry",
            cond: () => true,
            extra: { passage: ["Town Hall Wait"] },
        });

        // 承租判定取“sites 非空”与 contract 为真的并集，旧存档可能只写了前者。
        maplebirch.dynamic.regStateEvent("append", "tr:forestLandEntry", {
            output: "trForestLandEntry",
            cond: () => {
                const forest = trForestEnsure();
                if (forest.sites.length > 0) return true;
                return forest.contract === true;
            },
            extra: { passage: ["Forest"] },
        });

        // 周欠账补算：时间事件未触发时（读档、跳周），本页补一次结算并给出提示。
        maplebirch.dynamic.regStateEvent("gate", "tr:forestWeekly", {
            output: "trForestNotice",
            cond: () => {
                const forest = trForestEnsure();
                const currentWeek = trForestWeekIndex();

                const hasLeasedLand = forest.sites.length > 0 || forest.contract === true;
                if (!hasLeasedLand) return false;
                return currentWeek >= 0 && currentWeek > forest.settledWeek;
            },
            action: () => trForestSettle(),
            priority: 18,
        });

        // 解锁标记在地点首次进入时置真。血月没有固定段落，判定依据是天气字段，不绑定 passage。
        trRegisterUnlockFlag("tr:forestCatacombs", ["Catacombs"], "catacombs");
        trRegisterUnlockFlag("tr:forestWolfCave", ["Forest Wolf Cave Intro"], "wolfCave");

        maplebirch.dynamic.regStateEvent("gate", "tr:forestSeaEnd", {
            cond: () => {
                const forest = trForestEnsure();
                const seaDepth = trCountInt(V.sea, 0);
                return seaDepth >= 100 && forest.flags.seaEnd !== true;
            },
            action: () => {
                const forest = trForestEnsure();
                forest.flags.seaEnd = true;
            },
            extra: { passage: ["Sea"] },
            priority: 14,
        });

        maplebirch.dynamic.regStateEvent("gate", "tr:forestBloodMoon", {
            cond: () => {
                const forest = trForestEnsure();
                const isBloodMoon = window.Weather && window.Weather.bloodMoon === true;
                return isBloodMoon && forest.flags.bloodMoon !== true;
            },
            action: () => {
                const forest = trForestEnsure();
                forest.flags.bloodMoon = true;
            },
            priority: 14,
        });
    },
});

