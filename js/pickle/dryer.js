// 烘干机的置办动作。机器装在阁楼作坊，装好后才开得出烘干卡；蘑菇的配方与定价在 腌菜 一组文件里。
// 行动只写存档并返回结果码与数据，提示文案由 <<trFlash>> 在 twee 侧渲染。


/**
 * 用途：在作坊里再添一台烘干机。
 * 职责：校验灶台、木料与红宝石，扣掉对应实物并累计台数，不负责后续的烘干制作。
 * 参数：无。
 * 返回：结果对象；灶台未开、木料不足、红宝石不足时返回对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写 pickle.dryer、扣减各木料库存与红宝石的库存键。
 * 前提：setup.trDryer 与 setup.trPickle 已定义。
 * 风险：木料按树种在配置表里的顺序扣，玩家无法指定消耗哪一种。
 */
function trDryerBuild() {
    const pickle = trPickleEnsure();
    if (pickle.stage < 1) return trSetActionResult("dryer.noStage");

    const dryerConfig = setup.trDryer;
    const ownedWood = trBrewWoodTotal();
    if (ownedWood < dryerConfig.wood) {
        return trSetActionResult("dryer.noWood", { need: dryerConfig.wood, have: ownedWood });
    }

    const ownedRubies = trStockGet("gem", "ruby");
    if (ownedRubies < dryerConfig.ruby) {
        return trSetActionResult("dryer.noRuby", { need: dryerConfig.ruby, have: ownedRubies });
    }

    if (!trBrewTakeWood(dryerConfig.wood)) {
        return trSetActionResult("dryer.noWood", { need: dryerConfig.wood, have: trBrewWoodTotal() });
    }
    trStockTake("gem", "ruby", dryerConfig.ruby);
    pickle.dryer += 1;

    return trSetActionResult("dryer.done", { count: pickle.dryer, cap: pickle.dryer * dryerConfig.perMachine });
}
window.trDryerBuild = trDryerBuild;

