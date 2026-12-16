// 矿场裸露矿藏使用的镐。镐只作为持有判定，不改变每一处矿藏的产出量。
setup.trPickaxes = [
    { id: "copper_pick", name: "copper_pick", cn_name: "铜镐", icon: "pick-copper", ingotId: "copper", ingotNeed: 8, woodNeed: 4 },
    { id: "tin_pick", name: "tin_pick", cn_name: "锡镐", icon: "pick-tin", ingotId: "tin", ingotNeed: 8, woodNeed: 4 },
    { id: "iron_pick", name: "iron_pick", cn_name: "铁镐", icon: "pick-iron", ingotId: "iron", ingotNeed: 10, woodNeed: 4 },
    { id: "lead_pick", name: "lead_pick", cn_name: "铅镐", icon: "pick-lead", ingotId: "lead", ingotNeed: 10, woodNeed: 4 },
    { id: "silver_pick", name: "silver_pick", cn_name: "银镐", icon: "pick-silver", ingotId: "silver", ingotNeed: 10, woodNeed: 4 },
    { id: "tungsten_pick", name: "tungsten_pick", cn_name: "钨镐", icon: "pick-tungsten", ingotId: "tungsten", ingotNeed: 10, woodNeed: 4 },
    { id: "gold_pick", name: "gold_pick", cn_name: "金镐", icon: "pick-gold", ingotId: "gold", ingotNeed: 10, woodNeed: 4 },
    { id: "platinum_pick", name: "platinum_pick", cn_name: "铂金镐", icon: "pick-platinum", ingotId: "platinum", ingotNeed: 10, woodNeed: 4 },
];

/**
 * 用途：统计手上镐的数量。
 * 职责：仅按镐表求和，不区分种类。
 */
function trPickaxeCount() {
    let total = 0;
    for (const pick of setup.trPickaxes) {
        total += trStockGet("pick", pick.id);
    }
    return total;
}
window.trPickaxeCount = trPickaxeCount;

/**
 * 用途：在铁砧上打造一把镐。
 * 职责：校验金属锭与任意木料，扣料并入库。
 */
function trCraftPick(pickId) {
    const pick = setup.trPickaxes.find(candidate => candidate.id === pickId);
    if (!pick) return trSetActionResult("axe.noRecipe");
    const ingot = setup.trIngot.LIST.find(candidate => candidate.id === pick.ingotId);
    if (!ingot) return trSetActionResult("axe.noRecipe");

    const ingotHave = trStockGet("ingot", pick.ingotId);
    if (ingotHave < pick.ingotNeed) {
        return trSetActionResult("axe.noIngot", { cn_name: ingot.cn_name, need: pick.ingotNeed, have: ingotHave });
    }

    const woodHave = trBrewWoodTotal();
    if (woodHave < pick.woodNeed) {
        return trSetActionResult("axe.noWood", { need: pick.woodNeed, have: woodHave });
    }

    trStockTake("ingot", pick.ingotId, pick.ingotNeed);
    trBrewTakeWood(pick.woodNeed);
    trStockAdd("pick", pick.id, 1);
    return trSetActionResult("axe.done", { cn_name: pick.cn_name, have: trStockGet("pick", pick.id) });
}
window.trCraftPick = trCraftPick;
