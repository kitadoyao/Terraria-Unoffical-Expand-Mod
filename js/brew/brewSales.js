// 吧台按当天零售价现钱收酒，不折价、不限量。单瓶、整种与全部卖出共用一套扣库与记账逻辑。


/**
 * 用途：按配方或全库卖出成品酒，当场结账。
 * 职责：仅负责扣库、计数与入账，不负责界面与提示文案。
 * 参数：recipeId（string）配方 id，缺省表示卖出全部有货的酒；requestedBottles（number）请求的瓶数。
 * 返回：结果对象；配方不存在或手上没货时返回对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写统一库存层 brew 分类、brew.sold 与 V.money。
 * 前提：trBrewEnsure 与 trBrewQuoteLive 可用。
 * 风险：请求瓶数非法时按 0 处理。
 */
function trSellBrew(recipeId, requestedBottles) {
    const brew = trBrewEnsure();

    if (recipeId !== undefined) {
        const quote = trBrewQuoteLive(recipeId);
        if (!quote) return trSetActionResult("pub.noRecipe");

        const owned = trStockGet("brew", recipeId);
        const sold = Math.max(0, Math.min(trStockWant(requestedBottles, owned), owned));
        if (sold <= 0) return trSetActionResult("pub.none");

        const income = sold * quote.retail;
        trStockSet("brew", recipeId, owned - sold);
        brew.sold += sold;
        trMoneyAdd(income);

        return trSetActionResult("pub.done", {
            cn_name: quote.cn_name,
            count: sold,
            unit: quote.retail,
            amount: income,
        });
    }

    const stockRows = trBrewUiStock();
    if (stockRows.length === 0) return trSetActionResult("pub.noneStock");

    let totalBottles = 0;
    let totalIncome = 0;
    for (const stockRow of stockRows) {
        trStockSet("brew", stockRow.id, 0);
        totalBottles += stockRow.count;
        totalIncome += stockRow.count * stockRow.retail;
    }

    brew.sold += totalBottles;
    trMoneyAdd(totalIncome);
    return trSetActionResult("pub.allDone", {
        kinds: stockRows.length,
        count: totalBottles,
        amount: totalIncome,
    });
}
window.trSellBrew = trSellBrew;
