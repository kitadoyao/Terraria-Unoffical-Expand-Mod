// 棚屋货架与补植。树位为地块登记面积（plots）加补植额度（PLANT_MAX 加地块加成）；
// 森林树计入整片林地面积，其余树种逐株补进 grove。


/**
 * 用途：取树种的产出名。
 * 职责：仅按是否有木料选名，不负责果实列表。
 * 参数：tree（object）树种配置。
 * 返回：木料名或第一种果实的名称。
 * 异常：不抛出。配置缺项时读取 cn_name 抛 TypeError。
 * 副作用：无。
 * 前提：tree 来自 setup.trForestTrees。
 * 风险：无木料且果实为空时抛错。
 */
function trYieldNameOf(tree) {
    if (tree.wood) return setup.trForestGoods[tree.wood].cn_name;
    return setup.trForestGoods[tree.fruits[0]].cn_name;
}
window.trYieldNameOf = trYieldNameOf;

/**
 * 用途：按 id 找树种配置。
 * 职责：仅线性查找，不负责校验。
 * 参数：treeId（string）树种 id。
 * 返回：配置对象；没有匹配时返回 undefined。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trFindTree(treeId) {
    return setup.trForestTrees.find(tree => tree.id === treeId);
}
window.trFindTree = trFindTree;

/**
 * 用途：算出当前地块的可栽种总上限。
 * 职责：仅把地块数与补植额度相加，不负责已栽数量。
 * 参数：无。
 * 返回：上限株数；没有活动地块时为 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestPlantMax 已定义。
 * 风险：与 trForestSitePlantCap 算式相同但取值路径不同，两处改动需要同步。
 */
function trForestMaxTrees() {
    const activeSite = trForestSite();
    if (!activeSite) return 0;

    const plotCount = Math.floor(Number(activeSite.plots));
    const plantBonus = Number(activeSite.plantBonus);
    return plotCount + setup.trForestPlantMax + plantBonus;
}
window.trForestMaxTrees = trForestMaxTrees;

/**
 * 用途：取当前可购买的货架条目。
 * 职责：仅按解锁状态过滤，不负责价格与余额。
 * 参数：无。
 * 返回：货格配置数组，森林树始终在内。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestShop 已定义。
 * 风险：过滤依据是 group 的解锁标记，斧头行不受树种解锁影响。
 */
function trForestShopTable() {
    const forest = trForestEnsure();
    const shopRows = [];

    for (const goodsConfig of setup.trForestShop) {
        const isAxe = goodsConfig.kind === "axe";
        const isForestTree = goodsConfig.group === "forest";
        const isUnlocked = forest.unlocked[goodsConfig.group] === true;
        if (!isAxe && !isForestTree && !isUnlocked) continue;
        shopRows.push(goodsConfig);
    }
    return shopRows;
}
window.trForestShopTable = trForestShopTable;

/**
 * 用途：生成货格的描述文本。
 * 职责：仅取斧头的说明或拼接树苗时辰，不负责价格。
 * 参数：goodsConfig（object）货格配置；tree（object）所属树种配置，斧头行可为空。
 * 返回：描述字符串。
 * 异常：不抛出。
 * 前提：非斧头行对应的 tree 存在。
 * 风险：木材行的描述固定，不区分树种特性。
 */
function trDescribeGoods(goodsConfig, tree) {
    if (goodsConfig.kind === "axe") return goodsConfig.des;
    if (goodsConfig.kind !== "seed") {
        return `${tree.cn_name}的一段木料，箍桶与陈酿都用得上`;
    }

    const yieldName = trYieldNameOf(tree);
    return `${tree.cn_name}苗，${tree.windowText}可收，出${yieldName}`;
}
window.trDescribeGoods = trDescribeGoods;

/**
 * 用途：读取玩家手上该货品的数量。
 * 职责：仅按货品类型分流到斧头、树苗或库存，不负责校验。
 * 参数：forest（object）林地存档；goodsConfig（object）货格配置。
 * 返回：持有数量。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：forest 由 trForestEnsure 产出。
 * 风险：斧头与树苗走存档字段，木材走库存表，三处来源不同。
 */
function trReadGoodsHold(forest, goodsConfig) {
    if (goodsConfig.kind === "axe") return trStockGet("axe", goodsConfig.id);
    if (goodsConfig.kind !== "seed") return trStockCount(goodsConfig.id);
    if (goodsConfig.group === "forest") return trStockGet("sapling", "sapling");
    return trStockGet("seed", goodsConfig.group);
}
window.trReadGoodsHold = trReadGoodsHold;

function trForestShopDes(goodsConfig) {
    return trDescribeGoods(goodsConfig, trFindTree(goodsConfig.group));
}
window.trForestShopDes = trForestShopDes;
function trForestShopHeld(goodsConfig) {
    return trCountInt(trReadGoodsHold(trForestEnsure(), goodsConfig), 0);
}
window.trForestShopHeld = trForestShopHeld;

/**
 * 用途：生成货架的行数据。
 * 职责：仅组装价格、持有与可买状态，不负责购买。
 * 参数：无。
 * 返回：行对象数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：可买状态只比价格，不校验树位是否已满。
 */
function trForestShopRows() {
    return trTradeRows("forest", "buy");
}
window.trForestShopRows = trForestShopRows;

/**
 * 用途：读取某种树的树苗数量。
 * 职责：仅按树种分流到苗或种子表，不校验树种是否存在。
 * 参数：treeId（string）树种 id。
 * 返回：树苗数量。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：树种未登记时读到 undefined，参与比较时为 false。
 */
function trForestSeeds(treeId) {
    const forest = trForestEnsure();
    if (treeId === "forest") return trStockGet("sapling", "sapling");
    return trStockGet("seed", treeId);
}
window.trForestSeeds = trForestSeeds;

/**
 * 用途：判断某种树能否栽种。
 * 职责：仅做五项条件比对，不负责执行栽种。
 * 参数：treeId（string）树种 id。
 * 返回：五项全部成立时返回 true，否则 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：上限按全部树种合计计算，某树种占满后其他树种也无法再栽。
 */
function trForestCanPlant(treeId) {
    const forest = trForestEnsure();
    if (!forest.contract) return false;

    const treeExists = setup.trForestTrees.some(tree => tree.id === treeId);
    if (!treeExists) return false;

    const isForestTree = treeId === "forest";
    if (!isForestTree && forest.unlocked[treeId] !== true) return false;
    if (trForestSeeds(treeId) <= 0) return false;

    const plantedTrees = trForestTotalTrees();
    const treeLimit = trForestMaxTrees();
    return plantedTrees < treeLimit;
}
window.trForestCanPlant = trForestCanPlant;

/**
 * 用途：生成可栽树苗的行数据。
 * 职责：仅列出已解锁且有存量的树种，不负责排序。
 * 参数：无。
 * 返回：行对象数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：每行都调用一次 trForestCanPlant，该函数内部又重算总株数与上限。
 */
function trForestSeedRows() {
    const forest = trForestEnsure();
    const seedRows = [];

    for (const tree of setup.trForestTrees) {
        const isAlwaysUnlocked = tree.unlock === "always";
        if (!isAlwaysUnlocked && forest.unlocked[tree.id] !== true) continue;

        let seedCount = trStockGet("seed", tree.id);
        if (tree.id === "forest") seedCount = trStockGet("sapling", "sapling");
        if (seedCount <= 0) continue;

        const yieldName = trYieldNameOf(tree);
        seedRows.push({
            id: tree.id,
            cn_name: tree.sapling,
            trIconTag: trIconTag(`sapling-${tree.id}`, 24),
            count: seedCount,
            des: `${tree.windowText}可收，出${yieldName}`,
            can: trForestCanPlant(tree.id),
        });
    }
    return seedRows;
}
window.trForestSeedRows = trForestSeedRows;

/**
 * 用途：栽下一株树。
 * 职责：仅负责校验、扣苗与株数增加，不负责地块余量之外的判定。
 * 参数：treeId（string）树种 id，默认 "forest"。
 * 返回：结果对象；未承租、树种无效、未解锁、无苗或已满时返回对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写 forest.saplings、trees、seeds、grove 与 growth。
 * 前提：无。
 * 风险：森林树与其他树种分两条路径，株数分别存在活动字段与 grove 表。
 */
function trForestPlant(treeId = "forest") {
    const forest = trForestEnsure();
    if (!forest.contract) return trSetActionResult("forest.noLease");

    const tree = trFindTree(treeId);
    if (!tree) return trSetActionResult("forest.noTree");

    const isForestTree = treeId === "forest";
    if (!isForestTree && forest.unlocked[treeId] !== true) return trSetActionResult("forest.noTree");
    if (trForestSeeds(treeId) <= 0) return trSetActionResult("forest.noSeed", { sapling: tree.sapling });

    const plantedTrees = trForestTotalTrees();
    const treeLimit = trForestMaxTrees();
    if (plantedTrees >= treeLimit) return trSetActionResult("forest.full");

    if (isForestTree) {
        trStockSet("sapling", "sapling", trStockGet("sapling", "sapling") - 1);

        const plantedForestTrees = trForestTrees("forest");
        forest.trees = plantedForestTrees + 1;
        forest.growth[treeId].push(trToday());
    } else {
        trStockSet("seed", treeId, trStockGet("seed", treeId) - 1);

        const plantedGroveTrees = trForestTrees(treeId);
        forest.grove[treeId] = plantedGroveTrees + 1;
        forest.growth[treeId].push(trToday());
    }

    const activeSite = trForestSite();
    let siteName = "租地";
    if (activeSite) siteName = activeSite.cn_name;

    return trSetActionResult("forest.planted", {
        site: siteName,
        tree: tree.cn_name,
        windowText: tree.windowText,
    });
}
window.trForestPlant = trForestPlant;

