// 玩家手上的矿石与金属锭。数量走统一库存层：矿石是 ore 分类，金属锭是 ingot 分类，
// 一件物品一个顶层键，读写经 trStockGet / trStockAdd / trStockTake。
// furnace 记阁楼里熔炉的台数，0 表示还没置办，它不属于库存，仍留在 V.tr_smelt 上。
// 矿石从矿场来（中饱私囊搬箱、押运车皮摸银金），金属锭只能自己熔或在冶炼厂买。


// 矿石的牌价、名称与图标分别来自矿场的两张表：常规矿石在 trMineOre，银金在 trMineSmuggle。
function trFindOreSource(oreId) {
    for (const ore of setup.trMineOre.LIST) {
        if (ore.id === oreId) return ore;
    }
    for (const ore of setup.trMineSmuggle.LIST) {
        if (ore.id === oreId) return ore;
    }
    return null;
}
window.trFindOreSource = trFindOreSource;

// 冶炼经手的两个库存分类，与统一库存层的分类名一致。
const trSmeltBuckets = ["ore", "ingot"];

/**
 * 用途：取得冶炼相关的非库存状态，缺失字段按缺省值补齐。
 * 职责：仅负责熔炉台数的归一，不碰矿石与金属锭的数量。
 * 参数：无，读 V.tr_smelt。
 * 返回：补齐后的 V.tr_smelt 本体，即存档上的对象。
 * 异常：不抛出。
 * 副作用：写 V.tr_smelt 的 furnace 字段。
 * 前提：无。
 * 风险：矿石与金属锭的数量已移出本对象，旧档里的 ore、ingot 两个字段不再读取。
 */
function trSmeltEnsure() {
    if (!trIsPlainObject(V.tr_smelt)) V.tr_smelt = {};
    return trEnsureFields(V.tr_smelt, [["furnace", "nonneg", 0]]);
}
window.trSmeltEnsure = trSmeltEnsure;

/**
 * 用途：给出冶炼厂经手的矿石清单，带牌价、单位、图标与可否购买。
 * 职责：仅把矿场两张表的字段并按 id 合并，不判断玩家持有多少。
 * 参数：无。
 * 返回：矿石行数组，顺序同 setup.trSmeltOre.LIST；查不到来源的 id 被跳过。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trMineOre.LIST 与 setup.trMineSmuggle.LIST 已加载。
 * 风险：跳过没有提示；配置里写错 id 时该矿石在冶炼厂整条消失。
 */
function trSmeltOres() {
    const oreRows = [];
    for (const entry of setup.trSmeltOre.LIST) {
        const source = trFindOreSource(entry.id);
        if (!source) continue;

        oreRows.push({
            id: source.id,
            cn_name: source.cn_name,
            unit: source.unit || "块",
            price: source.price,
            icon: source.icon,
            buyable: entry.buyable === true,
        });
    }
    return oreRows;
}
window.trSmeltOres = trSmeltOres;

/**
 * 用途：给出六种金属锭的清单，带市价、配方与可否出售。
 * 职责：仅把配置表按数组给出，不计算玩家能熔几锭。
 * 参数：无。
 * 返回：金属锭行数组，每项含 id、cn_name、unit、price、oreId、oreCount、coalCount、sellable、icon。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trIngot 已加载。
 * 风险：配方里的 oreId 在矿石表中不存在时，该锭的可熔数恒为 0，没有报错。
 */
function trSmeltIngots() {
    const ingotRows = [];
    for (const ingot of setup.trIngot.LIST) {
        ingotRows.push({
            id: ingot.id,
            cn_name: ingot.cn_name,
            unit: ingot.unit,
            price: ingot.price,
            oreId: ingot.oreId,
            oreCount: ingot.oreCount,
            coalCount: ingot.coalCount,
            sellable: ingot.sellable === true,
            icon: ingot.icon,
        });
    }
    return ingotRows;
}
window.trSmeltIngots = trSmeltIngots;

/**
 * 用途：读取玩家手上某一种矿石或金属锭的数量。
 * 职责：仅转发到统一库存层，不判断能否买卖。
 * 参数：bucket（string）分类名，取 "ore" 或 "ingot"；itemId（string）条目 id，可为空。
 * 返回：持有数；分类名不认识或条目不存在时返回 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：bucket 拼错时返回 0，表现为物品凭空没有。
 */
function trSmeltCount(bucket, itemId) {
    if (!trSmeltBuckets.includes(bucket)) return 0;
    return trStockGet(bucket, itemId);
}
window.trSmeltCount = trSmeltCount;

/**
 * 用途：在冶炼厂买一台熔炉，装到阁楼里。
 * 职责：仅负责余额判定、扣钱与置台数，不负责搬运与安装场景。
 * 参数：无。
 * 返回：结果对象；已有熔炉、钱不够时为对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写 V.money 与 V.tr_smelt.furnace。
 * 前提：setup.trSmelt.furnacePrice 为正整数。
 * 风险：台数上限固定为 1，熔炼速度不随台数变化；再买只会拿到“已有一台”。
 */
function trSmeltBuyFurnace() {
    const smelt = trSmeltEnsure();
    if (smelt.furnace > 0) return trSetActionResult("smelt.furnaceOwned");

    const price = setup.trSmelt.furnacePrice;
    const cash = trMoney();
    if (cash < price) return trSetActionResult("smelt.poor", { need: price, cash: cash });

    trMoneySpend(price);
    smelt.furnace = 1;
    return trSetActionResult("smelt.furnaceBuilt", { price: price });
}
window.trSmeltBuyFurnace = trSmeltBuyFurnace;

/**
 * 用途：算出某种金属锭眼下能熔几锭。
 * 职责：仅取矿石与煤两项限值的最小值，不判断有没有熔炉。
 * 参数：ingotId（string）金属锭 id。
 * 返回：可熔锭数；配方不存在、缺料时为 0。
 * 异常：不抛出。
 * 副作用：经 trSmeltEnsure 补齐 V.tr_smelt。
 * 前提：无。
 * 风险：有没有熔炉由页面判定，本函数按有熔炉的口径给数；单独调用得不到“没炉子”的结果。
 */
function trMeltMax(ingotId) {
    const ingot = trSmeltIngots().find(candidate => candidate.id === ingotId);
    if (!ingot) return 0;

    const oreLimit = Math.floor(trStockGet("ore", ingot.oreId) / ingot.oreCount);
    const coalLimit = Math.floor(trStockGet("ore", "coal") / ingot.coalCount);
    return Math.max(0, Math.min(oreLimit, coalLimit));
}
window.trMeltMax = trMeltMax;

// 熔一锭所缺的料：先列矿石，再列煤，各自给出缺额。
function trMeltMissing(ingot) {
    const missingRows = [];

    const oreOwned = trStockGet("ore", ingot.oreId);
    if (oreOwned < ingot.oreCount) {
        const ore = trSmeltOres().find(candidate => candidate.id === ingot.oreId);
        const oreName = ore ? ore.cn_name : ingot.oreId;
        missingRows.push({ cn_name: oreName, lack: ingot.oreCount - oreOwned });
    }

    const coalOwned = trStockGet("ore", "coal");
    if (coalOwned < ingot.coalCount) {
        missingRows.push({ cn_name: "煤", lack: ingot.coalCount - coalOwned });
    }
    return missingRows;
}
window.trMeltMissing = trMeltMissing;

/**
 * 用途：熔炼金属锭，矿石与煤当场换成锭。
 * 职责：仅负责上下限判定、扣料与入库，不判断有没有熔炉，也不推进时间。
 * 参数：ingotId（string）金属锭 id；requestedCount（any）熔几锭，可为空表示熔满。
 * 返回：结果对象；锭不存在、缺料、请求数为 0 时为对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写 V.tr_smelt 的 ore 与 ingot 两张分表。
 * 前提：无。
 * 风险：请求数超过上限时按上限熔，结果对象的 capped 字段给出该上限；重复点击会各熔一批。
 */
function trMeltIngot(ingotId, requestedCount) {
    const ingot = trSmeltIngots().find(candidate => candidate.id === ingotId);
    if (!ingot) return trSetActionResult("smelt.noIngot");

    const maxCount = trMeltMax(ingot.id);
    if (maxCount < 1) return trSetActionResult("melt.lack", { missing: trMeltMissing(ingot) });

    const wantCount = trStockWant(requestedCount, maxCount);
    const meltCount = Math.min(maxCount, wantCount);
    if (meltCount <= 0) return trSetActionResult("smelt.ask");

    trStockTake("ore", ingot.oreId, ingot.oreCount * meltCount);
    trStockTake("ore", "coal", ingot.coalCount * meltCount);
    const ownedAmount = trStockAdd("ingot", ingot.id, meltCount);

    let cappedCount = 0;
    if (meltCount < wantCount) cappedCount = maxCount;

    return trSetActionResult("melt.done", {
        cn_name: ingot.cn_name,
        unit: ingot.unit,
        count: meltCount,
        capped: cappedCount,
        have: ownedAmount,
        oreLeft: trStockGet("ore", ingot.oreId),
        coalLeft: trStockGet("ore", "coal"),
    });
}
window.trMeltIngot = trMeltIngot;

/**
 * 用途：把木材烧成煤，烧出的煤进冶炼的矿石分表。
 * 职责：仅负责上下限判定、扣木材与入库，不判断有没有熔炉，也不推进时间。
 * 参数：requestedCount（any）烧几块，可为空表示烧满。
 * 返回：结果对象；木材不足、请求数为 0 时为对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写各树种的木材库存与统一库存层 ore 分类的 coal。
 * 前提：setup.trSmeltCoal.woodPerCoal 为正整数。
 * 风险：木材按 trBrewTakeWood 的配置顺序扣，玩家无法选择烧哪一种；请求数超过上限时按上限烧，capped 给出该上限。
 */
function trBurnCoal(requestedCount) {
    const woodPerCoal = setup.trSmeltCoal.woodPerCoal;
    const woodOwned = trBrewWoodTotal();
    const maxCount = Math.floor(woodOwned / woodPerCoal);
    if (maxCount < 1) return trSetActionResult("coal.lack", { need: woodPerCoal, wood: woodOwned });

    const wantCount = trStockWant(requestedCount, maxCount);
    const burnCount = Math.min(maxCount, wantCount);
    if (burnCount <= 0) return trSetActionResult("smelt.ask");

    trBrewTakeWood(woodPerCoal * burnCount);
    const ownedAmount = trStockAdd("ore", "coal", burnCount);

    let cappedCount = 0;
    if (burnCount < wantCount) cappedCount = maxCount;

    return trSetActionResult("coal.done", {
        count: burnCount,
        capped: cappedCount,
        have: ownedAmount,
        woodLeft: trBrewWoodTotal(),
    });
}
window.trBurnCoal = trBurnCoal;

/**
 * 用途：给出冶炼厂货架的行数据，供买入用。
 * 职责：仅组装矿石与金属锭两段行与各自的买入回调，不判断点击时的余额。
 * 参数：无。
 * 返回：{ ore, ingot } 两段行数组，各行按统一货架契约给出 cn_name、unit、des、iconHtml、price、owned、limit、mode 与 act。
 * 异常：不抛出。
 * 副作用：经 trSmeltEnsure 补齐 V.tr_smelt。
 * 前提：无。
 * 风险：余额不在行里判定，钱不够时点击由动作函数给出 smelt.poor。
 */
function trSmeltBuyRows() {
    return ({
    ore: trTradeRows("smeltOre", "buy"),
    ingot: trTradeRows("smeltIngot", "buy"),
});
}
window.trSmeltBuyRows = trSmeltBuyRows;
/**
 * 用途：给出冶炼厂收购的行数据，供卖出用。
 * 职责：仅组装手上持有的矿石与金属锭与各自的卖出回调，不判断点击时的库存。
 * 参数：无。
 * 返回：{ ore, ingot } 两段行数组，各行按统一货架契约给出 cn_name、unit、des、iconHtml、price、owned、limit、mode 与 act。
 * 异常：不抛出。
 * 副作用：经 trSmeltEnsure 补齐 V.tr_smelt。
 * 前提：无。
 * 风险：行在生成后库存被扣，点击时动作函数按当时库存再判一次，可能得到“手上没有”。
 */
function trSmeltSellRows() {
    return ({
    ore: trTradeRows("smeltOre", "sell"),
    ingot: trTradeRows("smeltIngot", "sell"),
});
}
window.trSmeltSellRows = trSmeltSellRows;

maplebirch.define("mod.smelt", {
    dependencies: [],
    // 注册麋鹿街的入口与依赖模组地狱熔炉的借用点。
    Init() {
        maplebirch.dynamic.regStateEvent("append", "tr:smeltEntry", {
            output: "trSmeltEntry",
            cond: () => true,
            extra: { passage: ["Elk Street"] },
        });

        // 地狱熔炉自带一套制作表，这里只挂本模组的熔锭工位。
        maplebirch.dynamic.regStateEvent("append", "tr:hellforge", {
            output: "trHellforgeSmelt",
            cond: () => true,
            extra: { passage: ["Underground Lava Lake Hellforge"] },
        });
    },
});

