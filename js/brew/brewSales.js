// 两条零售渠道：采购部按当天额度收货并记 pending；酒吧不占额度、当场付现。
// 单瓶、整种与全部卖出共用一套库存扣减与记账逻辑，差异只在渠道配置。


const trBrewSaleChannels = {
    council: {
        priceKey: "buy",
        quota: true,
        trCredit: "pending",
        codes: {
            noRecipe: "sale.none",
            none: "sale.none",
            noneStock: "sale.noneStock",
            limit: "sale.limit",
            done: "sale.done",
            allDone: "sale.allDone",
        },
    },
    pub: {
        priceKey: "pub",
        quota: false,
        trCredit: "money",
        codes: {
            noRecipe: "pub.noRecipe",
            none: "pub.none",
            noneStock: "pub.noneStock",
            done: "pub.done",
            allDone: "pub.allDone",
        },
    },
};

function trQuotaOf(config, brew) {
    if (!config.quota) return Infinity;
    const market = trBrewMarket();
    return Math.max(0, Math.floor(market.cap - brew.soldToday));
}
window.trQuotaOf = trQuotaOf;

function trCredit(config, brew, income) {
    if (config.trCredit === "pending") brew.pending += income;
    else trMoneyAdd(income);
}
window.trCredit = trCredit;

function trSellBrew(channel, recipeId, requestedBottles) {
    const config = trBrewSaleChannels[channel];
    const brew = trBrewEnsure();

    if (recipeId !== undefined) {
        const quote = trBrewQuoteLive(recipeId);
        if (!quote) return trSetActionResult(config.codes.noRecipe);

        const quota = trQuotaOf(config, brew);
        const quotaLeft = config.quota ? quota : Infinity;
        if (config.quota && quotaLeft <= 0) return trSetActionResult(config.codes.limit);

        const owned = trStockGet("brew", recipeId);
        const wanted = trStockWant(requestedBottles, owned);
        const sold = Math.max(0, Math.min(wanted, owned, quotaLeft));
        if (sold <= 0) return trSetActionResult(config.codes.none);

        trStockSet("brew", recipeId, owned - sold);
        brew.sold += sold;
        if (config.quota) brew.soldToday += sold;

        const price = quote[config.priceKey];
        const income = sold * price;
        trCredit(config, brew, income);

        const result = {
            cn_name: quote.cn_name,
            count: sold,
            unit: price,
            amount: income,
        };
        if (config.quota) {
            result.left = quotaLeft - sold;
            result.partial = sold >= owned || sold === quotaLeft;
        }
        return trSetActionResult(config.codes.done, result);
    }

    const stockRows = trBrewUiStock();
    if (stockRows.length === 0) return trSetActionResult(config.codes.noneStock);

    let quotaLeft = trQuotaOf(config, brew);
    if (config.quota && quotaLeft <= 0) return trSetActionResult(config.codes.limit);

    let totalBottles = 0;
    let totalIncome = 0;
    let kindsSold = 0;

    for (const stockRow of stockRows) {
        if (quotaLeft <= 0) break;
        const sold = Math.min(stockRow.count, quotaLeft);
        if (sold <= 0) continue;

        trStockSet("brew", stockRow.id, trStockGet("brew", stockRow.id) - sold);
        totalBottles += sold;
        totalIncome += sold * stockRow[config.priceKey];
        kindsSold += 1;
        if (config.quota) quotaLeft -= sold;
    }

    brew.sold += totalBottles;
    if (config.quota) brew.soldToday += totalBottles;
    trCredit(config, brew, totalIncome);

    const result = {
        kinds: kindsSold,
        count: totalBottles,
        amount: totalIncome,
    };
    if (config.quota) {
        result.left = quotaLeft;
        result.leftover = trStockIds("brew").length > 0;
    }
    return trSetActionResult(config.codes.allDone, result);
}
window.trSellBrew = trSellBrew;

function trBrewSell(recipeId, requestedBottles) {
    return trSellBrew("council", recipeId, requestedBottles);
}
window.trBrewSell = trBrewSell;
function trBrewSellAll() {
    return trSellBrew("council");
}
window.trBrewSellAll = trBrewSellAll;
function trBrewSellPub(recipeId, requestedBottles) {
    return trSellBrew("pub", recipeId, requestedBottles);
}
window.trBrewSellPub = trBrewSellPub;
function trBrewSellPubAll() {
    return trSellBrew("pub");
}
window.trBrewSellPubAll = trBrewSellPubAll;

