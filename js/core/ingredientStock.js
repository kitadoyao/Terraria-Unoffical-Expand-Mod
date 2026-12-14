// 食材与木料的统一读写入口。数量走统一库存层的 goods 分类，一件物品一个顶层键。
// 读取时把原版花园的 V.plants 一并计入，写入只涉及本模组的键，原版存量保持不变。
// 旧档的 V.foodstuff 与 V.tr_forest.stock 只在库存迁移时读取一次。
/**
 * 用途：从一张库存表里读取某件物品的数量。
 * 职责：仅处理“表 → 条目 → amount”的取值与类型收敛，不负责选择哪张表。
 * 参数：table（object）库存表，可为空；itemKey（string）物品 id。
 * 返回：条目 amount 收敛后的非负整数；表或条目不是普通对象时返回 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：itemKey 与该表的键一致。
 * 风险：条目写成裸数字时读到 0，与“数量为 0”无法区分。
 */
function trReadItemAmount(table, itemKey) {
    if (!trIsPlainObject(table)) return 0;
    const entry = table[itemKey];
    if (!trIsPlainObject(entry)) return 0;
    return trCountInt(entry.amount, 0);
}
window.trReadItemAmount = trReadItemAmount;

/**
 * 用途：判断物品是否属于木料。
 * 职责：仅查配置表的 kind 字段，不负责数量与来源。
 * 参数：itemKey（string）物品 id，可为空。
 * 返回：配置存在且 kind 为 "wood" 时返回 true，否则返回 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestGoods 已定义。
 * 风险：配置表未登记的物产一律按普通食材处理。
 */
function trIsWoodItem(itemKey) {
    const goodsConfig = setup.trForestGoods[itemKey];
    if (!goodsConfig) return false;
    return goodsConfig.kind === "wood";
}
window.trIsWoodItem = trIsWoodItem;

/**
 * 用途：读取某件食材的可用总量。
 * 职责：仅把原版花园与本模组的食材表相加，不负责木料分流。
 * 参数：itemKey（string）物品 id。
 * 返回：两张表数量之和，任一表缺失按 0 计。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：原版花园的存量计入读取但不计入写入，两处数字可能不同步。
 */
function trFoodCount(itemKey) {
    const gardenAmount = trReadItemAmount(V.plants, itemKey);
    const foodAmount = trStockGet("goods", itemKey);
    return gardenAmount + foodAmount;
}
window.trFoodCount = trFoodCount;

;

/**
 * 用途：按物产种类读取数量。
 * 职责：仅在木料表与食材表之间分流，不负责表缺失时的初始化。
 * 参数：itemKey（string）物品 id。
 * 返回：对应库存的数量；林地存档缺失时木料返回 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：不调用 trForestEnsure，林地存档未初始化时木料读数为 0，与“没有木料”同义。
 */
function trStockCount(itemKey) {
    if (!trIsWoodItem(itemKey)) return trFoodCount(itemKey);
    return trStockGet("goods", itemKey);
}
window.trStockCount = trStockCount;

/**
 * 用途：按物产种类写入数量（trGoodsAdd；顶层库存的 trStockAdd 是三参数版本）。
 * 职责：仅负责分流与写入，不负责调用方的业务条件。
 * 参数：itemKey（string）物品 id，可为空；amount（any）增加的数量，可为空。
 * 返回：写入后的数量；itemKey 为空或增加量取整为 0 时返回 0 且不写入。
 * 异常：不抛出。
 * 副作用：写 goods 分类的顶层存档键。
 * 前提：无。
 * 风险：无；木料分支与食材分支都落在同一库存层。
 */
function trGoodsAdd(itemKey, amount) {
    const addedAmount = trCountInt(amount, 0);
    if (!itemKey) return 0;
    if (addedAmount === 0) return 0;
    return trStockAdd("goods", itemKey, addedAmount);
}
window.trGoodsAdd = trGoodsAdd;

