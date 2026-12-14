// 珠宝商经手的宝石库存与买卖。宝石在购物中心一楼成交，矿场摸到的实物也进同一处库存。
// 数量走统一库存层的 gem 分类，一件宝石一个顶层键，读写经 trStockGet / trStockAdd / trStockTake。
// 银矿石与金矿石不进这类库存，珠宝商只收柜台认得的那几种宝石。


/**
 * 用途：给出珠宝商货架与收购栏的行数据。
 * 职责：仅合并宝石配置、持有数与牌价，不执行买卖，也不判定余额。
 * 参数：无。
 * 返回：{ buy, sell } 对象；buy 含全部宝石，sell 只含手上有货的宝石。
 * 异常：不抛出。
 * 副作用：经 trTradeRows 生成行数据。
 * 前提：setup.trJewel.rate 为正数。
 * 风险：收购栏没有单列银金矿石，矿石的拒绝文案由段落单独处理。
 */
function trJewelRows() {
    return ({
    buy: trTradeRows("gem", "buy"),
    sell: trTradeRows("gem", "sell"),
});
}
window.trJewelRows = trJewelRows;

/**
 * 用途：拒绝玩家把银矿石或金矿石卖给珠宝商。
 * 职责：仅查矿石名称并返回结果码，不扣货，也不改写钱数。
 * 参数：oreId（string）矿石 id，取 "silver" 或 "gold"。
 * 返回：结果对象，带被退回矿石的中文名；id 不在矿场私运表里时返回空结果码。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trMineSmuggle.LIST 已加载。
 * 风险：调用点传入其他 id 时会渲染成没有名称的拒绝文案。
 */
function trJewelRefuseOre(oreId) {
    const ore = setup.trMineSmuggle.LIST.find(candidate => candidate.id === oreId);
    if (!ore) return trSetActionResult("jewel.notBank", { cn_name: "" });
    return trSetActionResult("jewel.notBank", { cn_name: ore.cn_name });
}
window.trJewelRefuseOre = trJewelRefuseOre;

// 购物中心一楼挂珠宝店入口。
maplebirch.define("mod.jewel", {
    dependencies: [],
    Init() {
        maplebirch.dynamic.regStateEvent("append", "tr:jewelEntry", {
            output: "trJewelEntry",
            cond: () => true,
            extra: { passage: ["Shopping Centre"] },
        });
    },
});

