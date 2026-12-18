// 成材树的砍伐：按栽种日满一周判定，收对应树种的木材并让出树位。


/**
 * 用途：生成砍伐页的树种行。
 * 职责：按栽种日筛出成材与未成材株数，不执行砍伐。
 * 参数：无。
 * 返回：{ axeCount, rows }；rows 只含现存树种。
 * 异常：不抛出。
 * 副作用：无。trForestEnsure 会就地归一存档。
 * 前提：setup.trForestChop.waitDays 已定义。
 * 风险：未记栽种日的树按第 0 天入册，会被直接算作成材。
 */
function trForestChopUi() {
    const forest = trForestEnsure();
    const currentDay = trToday();
    const waitDays = setup.trForestChop.waitDays;
    const axeCount = trForestAxeCount();
    const rows = [];

    for (const tree of setup.trForestTrees) {
        const plantDays = forest.growth[tree.id];
        if (!Array.isArray(plantDays) || plantDays.length === 0) continue;

        let matureCount = 0;
        let youngCount = 0;
        for (const plantDay of plantDays) {
            if (plantDay + waitDays <= currentDay) matureCount += 1;
            else youngCount += 1;
        }

        rows.push({
            id: tree.id,
            cn_name: tree.cn_name,
            iconHtml: trIconTag("sapling-" + tree.id, 24),
            wood: tree.wood || "",
            matureCount,
            youngCount,
            can: matureCount > 0 && axeCount > 0,
        });
    }
    return { axeCount, rows };
}
window.trForestChopUi = trForestChopUi;

/**
 * 用途：砍倒一棵成材树，收木料并腾出树位。
 * 职责：校验租约、斧头与树龄，执行株数与库存写入，不处理栽种与周产出。
 * 参数：treeId（string）树种 id，可为空；空值或未登记时返回对应结果码。
 * 返回：结果对象；成功时带 tree、wood 与 woodAmount，失败时带结果码。
 * 异常：不抛出。
 * 副作用：写 forest.growth、对应株数字段与木料库存。
 * 前提：setup.trForestChop 与 setup.trForestAxes 已定义。
 * 风险：蘑菇树没有木料字段，砍倒后只腾出树位，木料数为 0。
 */
function trForestChop(treeId) {
    const forest = trForestEnsure();
    if (!forest.contract) return trSetActionResult("forest.noLease");

    const tree = setup.trForestTrees.find(candidate => candidate.id === treeId);
    if (!tree) return trSetActionResult("forest.noTree");
    if (trForestAxeCount() <= 0) return trSetActionResult("forest.noAxe");

    const plantDays = forest.growth[treeId];
    if (!Array.isArray(plantDays) || plantDays.length === 0) return trSetActionResult("forest.noTree");

    const waitDays = setup.trForestChop.waitDays;
    const firstDay = plantDays[0];
    const remainingDays = firstDay + waitDays - trToday();
    if (remainingDays > 0) return trSetActionResult("forest.tooYoung", { days: Math.ceil(remainingDays) });

    plantDays.shift();
    if (treeId === "forest") {
        forest.trees = Math.max(0, trCountInt(forest.trees, 0) - 1);
    } else {
        forest.grove[treeId] = Math.max(0, trCountInt(forest.grove[treeId], 0) - 1);
    }

    let woodAmount = 0;
    if (tree.wood) {
        const woodRoll = window.maplebirch.utils.random(
            setup.trForestChop.woodMin,
            setup.trForestChop.woodMax,
            true
        );
        woodAmount = Math.round(woodRoll);
        if (woodAmount > 0) trGoodsAdd(tree.wood, woodAmount);
    }

    return trSetActionResult("forest.chopped", {
        tree: tree.cn_name,
        wood: tree.wood || "",
        woodAmount,
    });
}
window.trForestChop = trForestChop;
