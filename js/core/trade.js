// 通用交易机制，写法对齐依赖 mod（Terraria Expand Mod）：
// 依赖 mod 把商品声明在 setup.terraTravelingMerchantGoods，由 <<travelingMerchantShop>>
// 一个 widget 统一执行“查条目 → 定价 → 判余额/存量 → 扣钱扣货 → 到账 → 反馈 → 重绘”。
// 这里同样把买卖声明在 setup.trTrades，由 trTrade 一个解释器执行同一套流程；
// 各商店文件只负责把行数据交给 <<trShopGrid>>，不再各自写一份买卖函数。


/**
 * 用途：声明每种可交易货品的查表、定价、库存分类与结果码。
 * 职责：仅提供数据；不执行买卖，也不判断余额与存量。
 * 说明：每项字段含义——
 *   list()       返回候选条目数组；固定货品改用 fixed()。
 *   missing      条目不存在时的结果码。
 *   price(entry) 买入单价；sellPrice(entry) 卖出单价。
 *   cat / itemId 统一库存层的分类与条目 id。
 *   gate(entry)  买入门槛，不满足时返回 gateCode。
 *   per(entry)   卖出时一组几件，缺省为 1。
 *   afterBuy()   买入到账后的可选副作用钩子，缺省无。
 *   owned / add  可选的库存读写适配器；缺省按 cat 与 itemId 走统一库存层。
 *   desBuy/desSell 货架说明文本或生成函数。
 *   codes        各步结果码；buy 请求数量为 0 时用 ask，sell 请求数量小于 1 时一律视为无效交易。
 */
setup.trTrades = {
    smeltOre: {
        list: () => trSmeltOres(),
        missing: "smelt.noOre",
        gate: entry => entry.buyable,
        gateCode: "smelt.notSold",
        price: entry => Math.round(entry.price * setup.trSmelt.oreSellRate),
        sellPrice: entry => Math.round(entry.price * setup.trSmelt.oreBuyRate),
        cat: "ore",
        itemId: entry => entry.id,
        codes: { poor: "smelt.poor", ask: "smelt.ask", bought: "smelt.bought", noStock: "smelt.noStock", sold: "smelt.sold" },
        afterBuy: () => trMinePlanMarkMaterialBought(),
        desBuy: "按块卖，整块取走，熔成锭还是留着都由你。",
        desSell: "按矿上的牌价收，不问来路。",
    },
    smeltIngot: {
        list: () => trSmeltIngots(),
        missing: "smelt.noIngot",
        gate: entry => entry.sellable,
        gateCode: "smelt.notSold",
        price: entry => entry.price,
        sellPrice: entry => entry.price,
        cat: "ingot",
        itemId: entry => entry.id,
        codes: { poor: "smelt.poor", ask: "smelt.ask", bought: "smelt.bought", noStock: "smelt.noStock", sold: "smelt.sold" },
        afterBuy: () => trMinePlanMarkMaterialBought(),
        desBuy: "浇好的金属锭，按锭卖。",
        desSell: "按市价收，银锭金锭一样收。",
    },
    gem: {
        list: () => setup.trMineGem.LIST,
        missing: "jewel.noGem",
        price: entry => Math.round(entry.price * setup.trJewel.rate),
        sellPrice: entry => Math.round(entry.price * setup.trJewel.rate),
        cat: "gem",
        itemId: entry => entry.id,
        codes: { poor: "jewel.poor", ask: "jewel.ask", bought: "jewel.bought", noStock: "jewel.noStock", sold: "jewel.sold" },
        afterBuy: () => trMinePlanMarkMaterialBought(),
    },
    pane: {
        fixed: () => ({
            id: "pane",
            cn_name: setup.trGlass.pane.cn_name,
            unit: setup.trGlass.pane.unit,
            icon: setup.trGlass.pane.icon,
            des: setup.trGlass.pane.des,
            price: setup.trGlass.panePrice,
        }),
        missing: "smelt.noOre",
        price: entry => entry.price,
        cat: "pane",
        itemId: () => "pane",
        codes: { poor: "glass.poor", ask: "smelt.ask", bought: "glass.bought", noStock: "smelt.noStock", sold: "smelt.sold" },
    },
    stained: {
        list: () => setup.trStainedGlass.LIST,
        missing: "stain.noRecipe",
        sellPrice: entry => entry.price,
        per: entry => entry.per,
        cat: "stained",
        itemId: entry => entry.id,
        codes: { ask: "smelt.ask", noStock: "smelt.noStock", sold: "stain.sold" },
    },
    forest: {
        list: () => trForestShopTable(),
        missing: "forest.noItem",
        gate: () => trForestEnsure().contract,
        gateCode: "forest.noLease",
        price: entry => entry.price,
        cat: trForestCategory,
        itemId: trForestStockId,
        owned: entry => trForestShopHeld(entry),
        add: (entry, amount) => {
            if (entry.kind === "wood") return trGoodsAdd(entry.id, amount);
            return trStockAdd(trForestCategory(entry), trForestStockId(entry), amount);
        },
        desBuy: entry => trForestShopDes(entry),
        codes: { poor: "forest.buyPoor", ask: "forest.noItem", bought: "forest.bought", noStock: "forest.noItem", sold: "forest.noItem" },
    },
};

/**
 * 用途：取一份交易声明的全部候选条目。
 * 职责：兼容 fixed（单个固定货品）与 list（配置表数组），不筛选买卖门槛。
 * 参数：spec（object）setup.trTrades 中的交易声明。
 * 返回：条目数组；fixed 返回空对象或 list 不可用时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：list 每次调用都会重新读取配置或生成数据。
 */
function trEntriesOf(spec) {
    if (spec.fixed) {
        const fixedEntry = spec.fixed();
        return fixedEntry ? [fixedEntry] : [];
    }
    if (typeof spec.list !== "function") return [];
    const entries = spec.list();
    return Array.isArray(entries) ? entries : [];
}
window.trEntriesOf = trEntriesOf;

/**
 * 用途：按声明表执行一次买入或卖出。
 * 职责：仅执行查表、定价、余额与存量判定、钱货异动与结果码写入，不做界面重绘。
 * 参数：tradeId（string）setup.trTrades 的键；mode（string）"buy" 或 "sell"；
 *       itemId（string）货品 id，固定货品忽略；requested（any）数量，可为空表示按上限。
 * 返回：写入的结果对象；任一步不满足时返回对应结果码且不改存档。
 * 异常：不抛出；交易键不存在时静默返回 smelt.ask。
 * 副作用：写 V.money 与统一库存层的对应分类。
 * 前提：setup.trTrades 已加载，库存层与结果码层已加载。
 * 风险：买卖同价的货品（锭、宝石）可原价兑现，次数只受点击次数约束。
 */
function trTrade(tradeId, mode, itemId, requested) {
    const spec = setup.trTrades[tradeId];
    if (!spec) return trSetActionResult("trade.invalid");
    if (mode !== "buy" && mode !== "sell") return trSetActionResult("trade.invalid");

    const entries = trEntriesOf(spec);
    const entry = spec.fixed ? entries[0] : entries.find(candidate => candidate.id === itemId);
    if (!entry) return trSetActionResult(spec.missing, { cn_name: "" });

    const goodsName = entry.cn_name;
    const goodsUnit = entry.unit;
    const category = typeof spec.cat === "function" ? spec.cat(entry) : spec.cat;
    const stockId = spec.itemId(entry);
    const codes = spec.codes;

    if (mode === "buy") {
        if (typeof spec.price !== "function") return trSetActionResult("trade.invalid");
        if (spec.gate && !spec.gate(entry)) return trSetActionResult(spec.gateCode, { cn_name: goodsName });

        const unitPrice = spec.price(entry);
        if (!Number.isFinite(unitPrice) || unitPrice <= 0) return trSetActionResult("trade.invalid");
        const cash = trMoney();
        const affordableCount = Math.floor(cash / unitPrice);
        if (affordableCount < 1) return trSetActionResult(codes.poor, { cn_name: goodsName, need: unitPrice, cash: cash });

        const buyCount = Math.min(affordableCount, trStockWant(requested, affordableCount));
        if (buyCount <= 0) return trSetActionResult(codes.ask);

        const totalCost = unitPrice * buyCount;
        trMoneySpend(totalCost);
        const ownedAmount = spec.add
            ? spec.add(entry, buyCount)
            : trStockAdd(category, stockId, buyCount);
        if (spec.afterBuy && typeof spec.afterBuy === "function") spec.afterBuy(entry, buyCount);

        return trSetActionResult(codes.bought, {
            cn_name: goodsName,
            unit: goodsUnit,
            count: buyCount,
            cost: totalCost,
            have: ownedAmount,
        });
    }

    if (typeof spec.sellPrice !== "function") return trSetActionResult("trade.invalid");
    const unitsPerSale = spec.per ? spec.per(entry) : 1;
    if (!Number.isInteger(unitsPerSale) || unitsPerSale <= 0) return trSetActionResult("trade.invalid");
    const ownedAmount = spec.owned ? spec.owned(entry) : trStockGet(category, stockId);
    const maxSales = Math.floor(ownedAmount / unitsPerSale);
    if (maxSales < 1) return trSetActionResult(codes.noStock, { cn_name: goodsName });

    const saleCount = Math.min(maxSales, trStockWant(requested, maxSales));
    if (saleCount <= 0) return trSetActionResult("trade.invalid");

    const sellPrice = spec.sellPrice(entry);
    if (!Number.isFinite(sellPrice) || sellPrice <= 0) return trSetActionResult("trade.invalid");
    const soldAmount = saleCount * unitsPerSale;
    if (!trStockTake(category, stockId, soldAmount)) return trSetActionResult(codes.noStock, { cn_name: goodsName });
    const income = sellPrice * saleCount;
    trMoneyAdd(income);

    const result = {
        cn_name: goodsName,
        unit: goodsUnit,
        count: soldAmount,
        income: income,
        have: spec.owned ? spec.owned(entry) : trStockGet(category, stockId),
    };
    if (unitsPerSale > 1) result.bundles = saleCount;
    return trSetActionResult(codes.sold, result);
}
window.trTrade = trTrade;

/**
 * 用途：按交易声明生成货架行。
 * 职责：仅组装行数据与单个买/卖回调；余额、库存与重绘仍由 trTrade 和 trShopGrid 处理。
 * 参数：tradeId（string）交易键；mode（string）"buy" 或 "sell"。
 * 返回：符合 trShopGrid 契约的行数组；不支持的交易或模式返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：交易声明、库存层与图标辅助已加载。
 * 风险：行生成时的可卖/售罄状态只是快照，点击时 trTrade 会重新判定。
 */
function trTradeRows(tradeId, mode) {
    const spec = setup.trTrades[tradeId];
    if (!spec) return [];
    if (mode !== "buy" && mode !== "sell") return [];
    if (mode === "buy" && typeof spec.price !== "function") return [];
    if (mode === "sell" && typeof spec.sellPrice !== "function") return [];

    const entries = trEntriesOf(spec);
    const rows = [];

    for (const entry of entries) {
        if (!entry) continue;
        const category = typeof spec.cat === "function" ? spec.cat(entry) : spec.cat;
        const stockId = spec.itemId(entry);
        const ownedAmount = spec.owned ? spec.owned(entry) : trStockGet(category, stockId);

        if (mode === "buy") {
            if (spec.gate && !spec.gate(entry)) continue;
        } else {
            const unitsPerSale = spec.per ? spec.per(entry) : 1;
            if (!Number.isInteger(unitsPerSale) || unitsPerSale <= 0) continue;
            if (ownedAmount < unitsPerSale) continue;
        }

        const des = mode === "buy" ? spec.desBuy : spec.desSell;
        const price = mode === "buy" ? spec.price(entry) : spec.sellPrice(entry);
        if (!Number.isFinite(price) || price <= 0) continue;
        rows.push({
            id: entry.id,
            cn_name: entry.cn_name,
            unit: entry.unit || "份",
            des: typeof des === "function" ? des(entry) : (des || entry.des || ""),
            iconHtml: trShopIcon(entry.icon, entry.cn_name),
            price,
            per: spec.per ? spec.per(entry) : 1,
            owned: ownedAmount,
            limit: null,
            mode,
            act: () => trTrade(tradeId, mode, entry.id, 1),
        });
    }
    return rows;
}
window.trTradeRows = trTradeRows;
