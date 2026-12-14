// 原料读取与扣除。同一件物产可能存放在原版花园 V.plants，或统一库存层的 goods、ore、mine 分类；
// 顶层键形如 tr_stock_<分类>_<id>。旧档的 V.foodstuff、V.tr_forest.stock、V.tr_mine.stock 只在迁移时读取。
// 读取时合并，扣除时按表的顺序依次扣；条目可能是 { amount } 或裸数字。
// 扣除一律先生成整张计划再一次性落盘，中途判定失败时不写入任何一张表。


/**
 * 用途：把玩家的顶层矿石键包装成一张可按物产键读写的库存表。
 * 职责：仅暴露 tr_stock_ore_* 键，不复制数值；getter/setter 直接读写 V。
 * 参数：无。
 * 返回：物产键到当前数量的代理表；没有顶层矿石键时返回空对象。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：库存层已定义键名规则。
 * 风险：表随 V 的键集合生成，读取期间新写入的矿石键不会自动出现在同一张表里。
 */
function trProxyTable(cat) {
    const stockTable = {};
    const prefix = trStockKey(cat, "") + "_";
    for (const key of Object.keys(V)) {
        if (!key.startsWith(prefix)) continue;
        const itemKey = key.slice(prefix.length);
        Object.defineProperty(stockTable, itemKey, {
            enumerable: true,
            get: () => V[key],
            set: value => {
                V[key] = value;
            },
        });
    }
    return stockTable;
}
window.trProxyTable = trProxyTable;

/**
 * 用途：按读取与扣减的顺序收集可能存有物产的库存表。
 * 职责：仅收集已存在的表并固定顺序，不负责建表与清洗。
 * 参数：无。
 * 返回：表数组，顺序为原版花园、食材表、林地木料表、矿场仓库；缺失的表不进入数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：读取路径带有建表副作用，只读调用也会修改存档。
 */
function trCollectStockTables() {
    const tables = [];
    if (trIsPlainObject(V.plants)) tables.push(V.plants);
    for (const cat of ["goods", "ore", "mine"]) {
        const proxy = trProxyTable(cat);
        if (Object.keys(proxy).length > 0) tables.push(proxy);
    }
    return tables;
}
window.trCollectStockTables = trCollectStockTables;

/**
 * 用途：找出某个物产键在各张表里的存放位置。
 * 职责：仅收集包含该键的表，不负责读取数量。
 * 参数：itemKey（string）物产键。
 * 返回：{ table, itemKey } 数组，顺序即扣减顺序；没有命中时为空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trCollectItemSlots(itemKey) {
    const slots = [];
    for (const table of trCollectStockTables()) {
        const entry = table[itemKey];
        if (!entry) continue;
        slots.push({ table, itemKey });
    }
    return slots;
}
window.trCollectItemSlots = trCollectItemSlots;

/**
 * 用途：读取一个存放位置的当前数量。
 * 职责：仅读取并收敛，不负责更新。条目是裸数字时按数字本身读，是对象时读 amount。
 * 参数：slot（object）含 table 与 itemKey 的位置对象。
 * 返回：条目的非负整数；条目既不是数字也不是普通对象时返回 0。
 * 异常：不抛出。slot 为 null 时抛 TypeError。
 * 副作用：无。
 * 前提：slot 由 trCollectItemSlots 产出。
 * 风险：无。
 */
function trReadSlotAmount(slot) {
    const entry = slot.table[slot.itemKey];
    if (Number.isFinite(entry)) return trCountInt(entry, 0);
    if (!trIsPlainObject(entry)) return 0;
    return trCountInt(entry.amount, 0);
}
window.trReadSlotAmount = trReadSlotAmount;

/**
 * 用途：把扣减计划一次性写回各张表。
 * 职责：仅写余量，不校验条目是否仍然存在。裸数字条目按数字写回，对象条目写 amount。
 * 参数：plan（array）由 trPlanTake 产出的计划项数组。
 * 返回：无。
 * 异常：不抛出。计划与写入之间条目被删除时抛 TypeError。
 * 副作用：写各表的条目。
 * 前提：计划项中的条目仍然存在。
 * 风险：生成计划与写入之间插入其他删除操作会抛错，抛错时前面几项已经落盘。
 */
function trWritePlan(plan) {
    for (const step of plan) {
        const entry = step.table[step.itemKey];
        if (Number.isFinite(entry)) {
            step.table[step.itemKey] = step.remainingAmount;
            continue;
        }
        entry.amount = step.remainingAmount;
    }
}
window.trWritePlan = trWritePlan;

/**
 * 用途：沿表序列扣减同一个物产键，并把结果记入计划。
 * 职责：仅计算扣减量与余量并压入计划，不负责写盘。
 * 参数：itemKey（string）物产键；requestedAmount（number）需要的数量；plan（array）接收计划项的数组。
 * 返回：仍未凑齐的数量，凑齐时为 0。
 * 异常：不抛出。
 * 副作用：向 plan 追加计划项。
 * 前提：plan 由调用点提供且可追加。
 * 风险：计划项持有表对象的引用，写盘前表内容变化会使记录的余量失真。
 */
function trPlanTake(itemKey, requestedAmount, plan) {
    let remainingAmount = requestedAmount;
    for (const slot of trCollectItemSlots(itemKey)) {
        if (remainingAmount <= 0) break;

        const availableAmount = trReadSlotAmount(slot);
        const takenAmount = Math.min(availableAmount, remainingAmount);
        if (takenAmount <= 0) continue;

        const leftoverAmount = availableAmount - takenAmount;
        plan.push({ table: slot.table, itemKey, remainingAmount: leftoverAmount });
        remainingAmount -= takenAmount;
    }
    return remainingAmount;
}
window.trPlanTake = trPlanTake;

/**
 * 用途：统计某件原料在全部库存表里的总量。
 * 职责：仅做求和，不判断是否足够。
 * 参数：itemKey（string）原料键。
 * 返回：各表数量之和，缺失按 0 计。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trBrewIngredientCount(itemKey) {
    let totalAmount = 0;
    for (const slot of trCollectItemSlots(itemKey)) {
        totalAmount += trReadSlotAmount(slot);
    }
    return totalAmount;
}
window.trBrewIngredientCount = trBrewIngredientCount;

/**
 * 用途：列出当前有存量且属于酿酒原料的物产键。
 * 职责：仅做过滤与去重，不负责排序与展示。
 * 参数：无。
 * 返回：键数组，顺序按首次出现的表与键顺序。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：trBrewAllIngredients 与 setup.trForestGoods 已定义。
 * 风险：无。
 */
function trBrewStockKeys() {
    const allowedIngredients = trBrewAllIngredients();
    const itemKeys = new Set();

    for (const table of trCollectStockTables()) {
        for (const itemKey of Object.keys(table)) {
            if (!allowedIngredients[itemKey]) continue;
            const entry = table[itemKey];
            let amount = 0;
            if (trIsPlainObject(entry)) amount = trCountInt(entry.amount, 0);
            else amount = trCountInt(entry, 0);
            if (amount <= 0) continue;
            itemKeys.add(itemKey);
        }
    }
    return [...itemKeys];
}
window.trBrewStockKeys = trBrewStockKeys;

/**
 * 用途：按配方扣除原料。
 * 职责：仅负责扣除，不判断原料充足之外的业务条件。
 * 参数：ingredients（array）配方原料清单，元素含 key 与 count；allowPartial（boolean）是否允许部分扣除。
 * 返回：true 表示全部扣除完成且已写盘；false 表示存在原料不足，且未写入任何一张表。
 * 异常：不抛出。
 * 副作用：写各库存表的 amount。
 * 前提：ingredients 的 key 与库存键一致。
 * 风险：allowPartial 为真时不足的原料被跳过，实际扣减量少于配方需求。
 */
function trBrewTakeIngredients(ingredients, allowPartial) {
    const plan = [];
    for (const ingredient of ingredients) {
        const remainingAmount = trPlanTake(ingredient.key, ingredient.count, plan);
        if (remainingAmount <= 0) continue;
        if (allowPartial) continue;
        return false;
    }
    trWritePlan(plan);
    return true;
}
window.trBrewTakeIngredients = trBrewTakeIngredients;

/**
 * 用途：列出全部木料物产键。
 * 职责：仅按配置表的 kind 过滤，不判断存量。
 * 参数：无。
 * 返回：木料键数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestGoods 已定义。
 * 风险：无。
 */
function trBrewWoodKeys() {
    const woodKeys = [];
    for (const itemKey of Object.keys(setup.trForestGoods)) {
        const goodsConfig = setup.trForestGoods[itemKey];
        if (goodsConfig.kind !== "wood") continue;
        woodKeys.push(itemKey);
    }
    return woodKeys;
}
window.trBrewWoodKeys = trBrewWoodKeys;

/**
 * 用途：统计全部木料的总段数。
 * 职责：仅求和，不区分木料种类。
 * 参数：无。
 * 返回：各木料数量之和。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：不同木料按段数相加，种类之间的价格差没有计入。
 */
function trBrewWoodTotal() {
    let totalAmount = 0;
    for (const itemKey of trBrewWoodKeys()) {
        totalAmount += trBrewIngredientCount(itemKey);
    }
    return totalAmount;
}
window.trBrewWoodTotal = trBrewWoodTotal;

/**
 * 用途：按段数从各木料种类里扣除木材。
 * 职责：仅负责扣除，不判断木料是否充足。
 * 参数：requestedAmount（any）需要的段数，可为空。
 * 返回：true 表示扣足并已写盘；false 表示木料不足，未写入。
 * 异常：不抛出。
 * 副作用：写各库存表的 amount。
 * 前提：无。
 * 风险：扣除顺序由配置表顺序决定，玩家无法选择消耗哪种木料。
 */
function trBrewTakeWood(requestedAmount) {
    const plan = [];
    let remainingAmount = trCountInt(requestedAmount, 0);

    for (const itemKey of trBrewWoodKeys()) {
        if (remainingAmount <= 0) break;
        remainingAmount = trPlanTake(itemKey, remainingAmount, plan);
    }
    if (remainingAmount > 0) return false;

    trWritePlan(plan);
    return true;
}
window.trBrewTakeWood = trBrewTakeWood;

/**
 * 用途：生成当前木材存量的文本描述。
 * 职责：仅拼接文本，不负责格式化之外的逻辑。
 * 参数：无。
 * 返回：形如“橡木 3 段、松木 1 段”的文本；没有木材时返回“手上没有木材”。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestGoods 已定义。
 * 风险：无。
 */
function trBrewWoodText() {
    const woodLabels = [];
    for (const itemKey of trBrewWoodKeys()) {
        const amount = trBrewIngredientCount(itemKey);
        if (amount <= 0) continue;
        const goodsConfig = setup.trForestGoods[itemKey];
        woodLabels.push(`${goodsConfig.cn_name} ${amount} 段`);
    }
    if (woodLabels.length === 0) return "手上没有木材";
    return woodLabels.join("、");
}
window.trBrewWoodText = trBrewWoodText;

