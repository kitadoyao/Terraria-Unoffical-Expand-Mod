// 晶洞。搜索时可找到，珠宝商处可打开或收购。
// 打开时从宝石表里等概率取两种，每种数量独立地在 3 到 6 之间。

setup.trGeode = {
    id: "geode",
    cn_name: "晶洞",
    unit: "个",
    price: 500,
    icon: "img/items/mine/geode.png",
    FIND_CHANCE: 0.12,
    TYPES: 2,
    MIN_PER_TYPE: 3,
    MAX_PER_TYPE: 6,
};

/**
 * 用途：取晶洞存量。
 * 职责：只读库存层，不补档。
 * 参数：无。
 * 返回：非负整数。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：库存层已加载。
 * 风险：存档未初始化时读作 0。
 */
function trGeodeCount() {
    return trStockGet("geode", "geode");
}
window.trGeodeCount = trGeodeCount;

/**
 * 用途：执行一次搜索掉落判定。
 * 职责：按配置的概率增加一个晶洞，不负责文案。
 * 参数：无。
 * 返回：true 表示本次找到，false 表示没有。
 * 异常：不抛出。
 * 副作用：命中时写 geode 库存。
 * 前提：setup.trGeode 已加载。
 * 风险：使用 Math.random，测试只能验证分支，不能固定实际结果。
 */
function trGeodeFind() {
    if (Math.random() >= setup.trGeode.FIND_CHANCE) return false;
    trStockAdd("geode", "geode", 1);
    return true;
}
window.trGeodeFind = trGeodeFind;

/**
 * 用途：从宝石表里等概率抽两种不同的宝石。
 * 职责：只做部分洗牌，不写库存。
 * 参数：无。
 * 返回：两个宝石配置对象的数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trMineGem.LIST 至少有两种宝石。
 * 风险：宝石表不足两种时返回少于两种的结果，调用方按现有结果发放。
 */
function trGeodePickGems() {
    const pool = setup.trMineGem.LIST.slice();
    for (let i = pool.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const swap = pool[i];
        pool[i] = pool[j];
        pool[j] = swap;
    }
    return pool.slice(0, setup.trGeode.TYPES);
}
window.trGeodePickGems = trGeodePickGems;

function trGeodeRandomAmount() {
    const span = setup.trGeode.MAX_PER_TYPE - setup.trGeode.MIN_PER_TYPE + 1;
    return setup.trGeode.MIN_PER_TYPE + Math.floor(Math.random() * span);
}
window.trGeodeRandomAmount = trGeodeRandomAmount;

/**
 * 用途：耗掉一个晶洞，随机开出两种宝石。
 * 职责：负责库存扣减、宝石发放与结果码写入，不渲染文案。
 * 参数：无。
 * 返回：trSetActionResult 写入的结果对象；没有晶洞时返回 geode.none。
 * 异常：不抛出。
 * 副作用：扣 geode，加 gem，写 V.tr_flash。
 * 前提：宝石表与库存层已加载。
 * 风险：库存足够时扣减与发放之间没有事务，同一次同步调用中完成。
 */
function trGeodeOpen() {
    if (!trStockTake("geode", "geode", 1)) return trSetActionResult("geode.none");

    const openedGems = [];
    for (const gem of trGeodePickGems()) {
        const amount = trGeodeRandomAmount();
        trStockAdd("gem", gem.id, amount);
        openedGems.push({ id: gem.id, cn_name: gem.cn_name, unit: gem.unit, count: amount });
    }

    return trSetActionResult("geode.opened", { gems: openedGems });
}
window.trGeodeOpen = trGeodeOpen;

/**
 * 用途：把一个晶洞卖给珠宝商。
 * 职责：按每个 500 便士结算，不处理批量与文案。
 * 参数：无。
 * 返回：结果对象；没有晶洞时返回 geode.none。
 * 异常：不抛出。
 * 副作用：扣 geode，加钱，写 V.tr_flash。
 * 前提：库存层与金钱层已加载。
 * 风险：价格固定取自配置，买卖双方都用这一处。
 */
function trGeodeSell() {
    if (!trStockTake("geode", "geode", 1)) return trSetActionResult("geode.none");
    const income = setup.trGeode.price;
    trMoneyAdd(income);
    return trSetActionResult("geode.sold", { count: 1, income: income });
}
window.trGeodeSell = trGeodeSell;

/**
 * 用途：把全部晶洞卖给珠宝商。
 * 职责：按持有量一次性结算，不发文案。
 * 参数：无。
 * 返回：结果对象；没有晶洞时返回 geode.none。
 * 异常：不抛出。
 * 副作用：清空 geode 库存，加钱，写 V.tr_flash。
 * 前提：库存层与金钱层已加载。
 * 风险：批量出售不可撤销。
 */
function trGeodeSellAll() {
    const owned = trGeodeCount();
    if (owned < 1) return trSetActionResult("geode.none");
    trStockTake("geode", "geode", owned);
    const income = owned * setup.trGeode.price;
    trMoneyAdd(income);
    return trSetActionResult("geode.soldAll", { count: owned, income: income });
}
window.trGeodeSellAll = trGeodeSellAll;
