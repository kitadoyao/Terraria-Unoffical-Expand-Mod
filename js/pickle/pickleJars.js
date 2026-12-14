// 空罐在超市购买，单价见 setup.trPickle.trJarPrice。做一瓶消耗一只，罐子随成品售出，不回收。
// 动作只写存档并返回结果码与数据，提示文案由 <<trFlash>> 在 twee 侧渲染。


/**
 * 用途：取空罐单价。
 * 职责：仅读配置，不负责校验配置值。
 * 参数：无。
 * 返回：单只空罐的便士价。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trPickle 已定义。
 * 风险：无。
 */
function trJarPrice() {
    return setup.trPickle.trJarPrice;
}
window.trJarPrice = trJarPrice;

/**
 * 用途：算出当前持币最多能买几只空罐。
 * 职责：仅做整除，不负责下单与库存。
 * 参数：无。
 * 返回：可买只数，向下取整；单价为 0 时返回 Infinity。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：unitPrice 大于 0。
 * 风险：单价为 0 时返回 Infinity，进入文案会显示 Infinity。
 */
function trPickleJarAfford() {
    const availableMoney = trMoney();
    const unitPrice = trJarPrice();
    return Math.floor(availableMoney / unitPrice);
}
window.trPickleJarAfford = trPickleJarAfford;

/**
 * 用途：购买空罐。
 * 职责：仅负责数量校验、扣款与罐数增加，不负责货架显示。
 * 参数：requestedCount（any）购买只数，可为空，为空时按配置的每次数量。
 * 返回：结果对象；数量取整为 0 或余额不足时返回对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写统一库存层的 jars 分类，写 V.money。
 * 前提：无。
 * 风险：余额不足时不扣款，仅返回差额与可买数量。
 */
function trPickleBuyJars(requestedCount) {
    const pickle = trPickleEnsure();
    const pickleConfig = setup.trPickle;

    let buyCount = pickleConfig.jarsPerBuy;
    if (requestedCount !== undefined && requestedCount !== null) {
        buyCount = trCountInt(requestedCount, 0);
    }
    if (buyCount <= 0) return trSetActionResult("jar.ask");

    const totalCost = buyCount * pickleConfig.trJarPrice;
    const availableMoney = trMoney();
    if (availableMoney < totalCost) {
        return trSetActionResult("jar.poor", {
            count: buyCount,
            cost: totalCost,
            cash: availableMoney,
            afford: trPickleJarAfford(),
        });
    }

    trMoneySpend(totalCost);
    const jarsAfterBuy = trStockAdd("jars", "jars", buyCount);

    return trSetActionResult("jar.bought", {
        count: buyCount,
        cost: totalCost,
        jars: jarsAfterBuy,
    });
}
window.trPickleBuyJars = trPickleBuyJars;

