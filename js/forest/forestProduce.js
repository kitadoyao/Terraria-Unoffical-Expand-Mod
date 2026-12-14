// 林地每周出产与收取。产出按树种分桶存在界石上（pending[树种][物产]）；
// 收取时按树种的 window 判定窗口，开窗的桶并入库存，未开窗的桶留在界石。


/**
 * 用途：把一笔数量累加到分桶表的某个物产键上。
 * 职责：只做同键累加，不校验数量的符号，也不创建新的分桶对象。
 * 参数：bucketTable（object）物产键到数量的映射，须可写，不可为空；itemKey（string）物产键名，不可为空；amount（number）待累加的数量，可为负数。
 * 返回：无返回值，结果写回 bucketTable。
 * 异常：不抛出。
 * 副作用：写 bucketTable[itemKey]。
 * 前提：调用方已确认 bucketTable 是可写对象，itemKey 在 setup.trForestGoods 中有对应配置。
 * 风险：键已存在但值不是有限数时按 0 起算，桶内原有的非数值被覆盖；该情形只出现在存档被外部改写后，当前不处理。
 */
function trAddBucketAmount(bucketTable, itemKey, amount) {
    let currentAmount = 0;
    if (Number.isFinite(bucketTable[itemKey])) currentAmount = bucketTable[itemKey];
    bucketTable[itemKey] = currentAmount + amount;
}
window.trAddBucketAmount = trAddBucketAmount;

/**
 * 用途：查出一个物产属于哪一类物产（果实、木材、种子等）。
 * 职责：只读 setup.trForestGoods 的 kind 字段，不校验该种类是否在 setup.trForestKinds 中登记。
 * 参数：itemKey（string）物产键名，可为空，空值查不到配置。
 * 返回：物产的种类键名；物产未登记或未写 kind 字段时返回 "other"。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestGoods 已加载。
 * 风险：物产登记时漏写 kind 会归入“其他物产”分组，清单仍能显示，不影响库存；配置检查可发现，当前不额外告警。
 */
function trGoodsKindOf(itemKey) {
    const goodsConfig = setup.trForestGoods[itemKey];
    if (!goodsConfig) return "other";
    if (!goodsConfig.kind) return "other";
    return goodsConfig.kind;
}
window.trGoodsKindOf = trGoodsKindOf;

/**
 * 用途：取一个物产的中文名，供界面与提示文案使用。
 * 职责：只读配置表的中文名字段，不处理别名与单复数。
 * 参数：itemKey（string）物产键名，可为空。
 * 返回：配置中的 cn_name；物产未登记时原样返回 itemKey。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestGoods 已加载。
 * 风险：未登记的物产会把英文键显示给玩家；新物产漏登记配置表时从文案即可看出，补配置即可，无需改代码。
 */
function trGoodsNameOf(itemKey) {
    const goodsConfig = setup.trForestGoods[itemKey];
    if (!goodsConfig) return itemKey;
    return goodsConfig.cn_name;
}
window.trGoodsNameOf = trGoodsNameOf;

/**
 * 用途：取一个物产种类的中文名，作为产出清单的分组标题。
 * 职责：只读 setup.trForestKinds 的中文名，不判断该种类下是否有物产。
 * 参数：goodsKind（string）种类键名，可为 "other"。
 * 返回：配置中的 cn_name；种类未登记时返回 "其他物产"。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestKinds 已加载。
 * 风险：无。
 */
function trKindNameOf(goodsKind) {
    const kindConfig = setup.trForestKinds[goodsKind];
    if (!kindConfig) return "其他物产";
    return kindConfig.cn_name;
}
window.trKindNameOf = trKindNameOf;

/**
 * 用途：把一张“物产 → 数量”的表拼成按种类分组的可读清单。
 * 职责：只做分组与文案拼接，不筛选数量上限，也不写回任何存档。
 * 参数：amountTable（object）物产键到数量的映射，可为空，空表返回空串。
 * 返回：形如“果实：苹果 ×3、梨 ×2；木材：桦木 ×5”的字符串；没有正数量条目时返回空串。
 * 异常：不抛出。数量字段非数值的条目被跳过。
 * 副作用：无。
 * 前提：调用方传入普通对象，表内键为已登记的物产名。
 * 风险：数量按向下取整显示，小数余量在文案里不可见，库存仍保留原值；当前按显示口径如此，不改。
 */
function trForestGoodsText(amountTable) {
    const kindGroups = new Map();

    for (const itemKey of Object.keys(amountTable)) {
        const rawAmount = Number(amountTable[itemKey]);
        const hasUsableAmount = Number.isFinite(rawAmount) && rawAmount > 0;
        if (!hasUsableAmount) continue;

        const goodsKind = trGoodsKindOf(itemKey);
        if (!kindGroups.has(goodsKind)) {
            kindGroups.set(goodsKind, { label: trKindNameOf(goodsKind), items: [] });
        }

        const flooredAmount = Math.floor(rawAmount);
        const itemText = `${trGoodsNameOf(itemKey)} ×${flooredAmount}`;
        kindGroups.get(goodsKind).items.push(itemText);
    }

    const groupTexts = [];
    const orderedKinds = Object.keys(setup.trForestKinds).concat("other");
    for (const goodsKind of orderedKinds) {
        const kindGroup = kindGroups.get(goodsKind);
        if (!kindGroup) continue;
        groupTexts.push(`${kindGroup.label}：${kindGroup.items.join("、")}`);
    }
    return groupTexts.join("；");
}
window.trForestGoodsText = trForestGoodsText;

/**
 * 用途：为一个树种掷出本周的产量浮动系数。
 * 职责：只掷系数，不乘基础产量，也不判断该树种的窗口是否打开。
 * 参数：treeId（string）树种 id，可为空；空值或未登记时取配置表首项的系数区间。
 * 返回：位于该树种 rate 区间内的浮点数。
 * 异常：setup.trForestTrees 为空时读取首项抛 TypeError；其余情况不抛出。
 * 副作用：消耗 maplebirch.utils.random 的随机序列。
 * 前提：setup.trForestTrees 非空，且每项的 rate 为长度 2 的数组。
 * 风险：未知树种按首项系数计算，配置漏项时该树种产量偏向首项；当前只在配置检查中发现，运行时无告警。
 */
function trForestRollRate(treeId) {
    const treeConfig = setup.trForestTrees.find(candidate => candidate.id === treeId);

    let rateRange;
    if (treeConfig) rateRange = treeConfig.rate;
    else rateRange = setup.trForestTrees[0].rate;

    return window.maplebirch.utils.random(rateRange[0], rateRange[1], true);
}
window.trForestRollRate = trForestRollRate;

/**
 * 用途：算一个树种一周里产出多少果实，按株数放大并带随机波动。
 * 职责：处理株数切捆与逐捆掷数，不决定产量如何分摊到各果种，也不写存档。
 * 参数：treeId（string）树种 id，未登记时按配置首项的系数；treeCount（number）该树种株数，可为小数，按整数截断。
 * 返回：非负整数；株数小于等于 0 时返回 0。
 * 异常：不抛出。
 * 副作用：消耗 maplebirch.utils.random 的随机序列。
 * 前提：setup.trForestYield 已加载，batchTrees 为正数。
 * 风险：株数按 batchTrees 切捆，捆数向上取整，株数少时单捆的波动被放大；株数越多偏差越小，当前不修正。
 */
function trForestFruitYield(treeId, treeCount) {
    const yieldConfig = setup.trForestYield;
    const count = trCountInt(treeCount, 0);
    if (count <= 0) return 0;

    const rate = trForestRollRate(treeId);

    const perTreeYield = yieldConfig.basePerTree * rate;
    const expectedYield = count * perTreeYield;

    const treesPerBatch = Math.floor(yieldConfig.batchTrees);
    const rawBatchCount = count / treesPerBatch;
    const ceiledBatchCount = Math.ceil(rawBatchCount);
    const atLeastOneBatch = Math.max(1, ceiledBatchCount);
    const batchCount = Math.min(count, atLeastOneBatch);

    const yieldPerBatch = expectedYield / batchCount;
    const spread = yieldConfig.pickSpread;

    const lowMultiplier = 1 - spread;
    const highMultiplier = 1 + spread;
    const lowYield = Math.max(0, yieldPerBatch * lowMultiplier);
    const highYield = Math.max(lowYield, yieldPerBatch * highMultiplier);

    // 逐捆掷数后汇总，捆数为株数除以 batchTrees 向上取整，且不超过株数。
    let totalYield = 0;
    for (let batchIndex = 0; batchIndex < batchCount; batchIndex++) {
        totalYield += window.maplebirch.utils.random(lowYield, highYield, true);
    }

    const roundedYield = Math.round(totalYield);
    return Math.max(0, roundedYield);
}
window.trForestFruitYield = trForestFruitYield;

/**
 * 用途：按天数与盐值算一个 0～99 的稳定整数，供“每日随机”类判定使用。
 * 职责：只做整数哈希，不读游戏状态，也不缓存结果。
 * 参数：day（number）天数，可为小数，向下取整；salt（number）区分调用方的盐值，可为任意整数。
 * 返回：0～99 的整数，同一天同一盐值的返回值固定。
 * 异常：不抛出。day 为 NaN 时按 0 参与运算。
 * 副作用：无。
 * 前提：无。
 * 风险：盐值相同的两个树种会在同一天同时开窗；盐值由 trSaltOf 从树种 id 折叠而来，冲突概率低，当前不处理。
 */
function trDayRoll(day, salt) {
    const flooredDay = Math.floor(day);
    const daySeed = flooredDay + 1;
    const firstMix = daySeed ^ salt;
    let mixedValue = Math.imul(firstMix, 0x85ebca6b);
    mixedValue = Math.imul(mixedValue ^ (mixedValue >>> 13), 0xc2b2ae35);
    const foldedValue = mixedValue ^ (mixedValue >>> 16);
    return (foldedValue >>> 0) % 100;
}
window.trDayRoll = trDayRoll;

/**
 * 用途：把一个树种 id 折叠成稳定的整数盐值。
 * 职责：只做字符串到整数的折叠，不保证不同 id 得到不同盐值。
 * 参数：treeId（string）树种 id，须有 length 与 charCodeAt。
 * 返回：0～9972 的整数。
 * 异常：treeId 为 undefined 时读取 length 抛 TypeError；其余情况不抛出。
 * 副作用：无。
 * 前提：调用方传入字符串。
 * 风险：不同 id 可能折叠到同一盐值，两个树种的每日随机判定同步；树种数量有限，当前不处理。
 */
function trSaltOf(treeId) {
    let saltValue = 7;
    for (let characterIndex = 0; characterIndex < treeId.length; characterIndex++) {
        saltValue = (saltValue * 31 + treeId.charCodeAt(characterIndex)) % 9973;
    }
    return saltValue;
}
window.trSaltOf = trSaltOf;

/**
 * 用途：判断一个树种的收取窗口此刻是否打开。
 * 职责：只读天气与天数做判定，不检查界石上是否有待收产出，也不搬动产出。
 * 参数：tree（object）树种配置项，须有 window 字段，不可为空。
 * 返回：布尔值；window 为未登记的取值时返回 true。
 * 异常：不抛出。window.Weather 缺失时按空对象处理，昼夜与血月类窗口判定为 false。
 * 副作用：无。random 档读取 trToday 与 trDayRoll 均为只读。
 * 前提：树种的 window 取值在 day、night、blood、rain、dusk、random 之内。
 * 风险：window 拼错时窗口恒开，该树种每天都能收，产量高于设计值；配置检查可发现，运行时无告警。
 */
function trForestWindowOpen(tree) {
    const weather = window.Weather || {};

    switch (tree.window) {
        case "day": return weather.dayState === "day";
        case "night": return weather.dayState === "night";
        case "blood": return weather.bloodMoon === true;
        case "rain": return weather.precipitation === "rain";
        case "dusk": return weather.dayState === "dusk" && weather.precipitation !== "rain";
        case "random": {
            const dailyRoll = trDayRoll(trToday(), trSaltOf(tree.id));
            return dailyRoll < 50;
        }
        default: return true;
    }
}
window.trForestWindowOpen = trForestWindowOpen;

/**
 * 用途：取当前存档里农田地块的数量，作为解锁条件的依据。
 * 职责：只读 V.plots.farm 的长度，不判断地块是否开垦或种植。
 * 参数：无。
 * 返回：地块数量；V.plots 或 V.plots.farm 缺失时返回 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：原版若把地块记在别的字段，此处恒为 0，依赖它的 farmPlots 解锁不会成立；当前按 0.5.12 的存档结构取值。
 */
function trReadFarmPlotCount() {
    if (!V.plots) return 0;
    if (!Array.isArray(V.plots.farm)) return 0;
    return V.plots.farm.length;
}
window.trReadFarmPlotCount = trReadFarmPlotCount;

/**
 * 用途：判断一个树种解锁条件此刻是否满足。
 * 职责：只做条件判定，不写 unlocked 标记，也不指出是哪个条件未满足。
 * 参数：unlockKey（string）解锁条件键名；forest（object）林地存档，须有已补齐的 flags，不可为空。
 * 返回：布尔值；unlockKey 未登记时返回 false。
 * 异常：forest.flags 为 undefined 时访问其属性抛 TypeError；其余情况不抛出。
 * 副作用：无。
 * 前提：forest 来自 trForestEnsure，flags 已补齐。
 * 风险：条件键拼错时该树种永不解锁，玩家看不到它；配置检查可发现，运行时无告警。
 */
function trUnlockMet(unlockKey, forest) {
    switch (unlockKey) {
        case "always": return true;
        case "farmPlots": return trReadFarmPlotCount() >= 5;
        case "catacombs": return forest.flags.catacombs === true;
        case "seaEnd": return forest.flags.seaEnd === true;
        case "bloodMoon": return forest.flags.bloodMoon === true;
        case "temple": return ["initiate", "monk", "priest"].includes(V.temple_rank);
        case "smuggler": return trCountInt(V.smuggler_pub_known, 0) >= 1;
        case "wolfCave": return forest.flags.wolfCave === true;
        default: return false;
    }
}
window.trUnlockMet = trUnlockMet;

/**
 * 用途：把新达成的树种解锁条件落成标记，并给出本次新解锁的树种名。
 * 职责：只处理解锁标记与一次性提示名，不发产出，也不动界石。
 * 参数：无。
 * 返回：本次新解锁树种的中文名数组；未签租约或没有新解锁时返回空数组。
 * 异常：不抛出。
 * 副作用：写 forest.unlocked 与 forest.unlockNames。
 * 前提：setup.trForestTrees 每项都有 id、cn_name 与 unlock 字段。
 * 风险：解锁标记写入后不回退，条件调整不影响已有存档；当前按一次性解锁的口径如此。
 */
function trForestCheckUnlocks() {
    const forest = trForestEnsure();
    if (!forest.contract) return [];

    const newlyUnlocked = [];
    for (const tree of setup.trForestTrees) {
        if (tree.unlock === "always") continue;
        if (forest.unlocked[tree.id] === true) continue;
        if (!trUnlockMet(tree.unlock, forest)) continue;

        forest.unlocked[tree.id] = true;
        newlyUnlocked.push(tree.cn_name);
    }

    if (newlyUnlocked.length > 0) forest.unlockNames = newlyUnlocked;
    return newlyUnlocked;
}
window.trForestCheckUnlocks = trForestCheckUnlocks;

/**
 * 用途：为一个地块结算某一周的产出，把果实、蘑菇、坚果与橡果记进界石的分桶。
 * 职责：处理单周的产量计算与入桶，不推进 settledWeek，也不做跨周补算。
 * 参数：forest（object）林地存档，不可为空；siteId（string）地块 id，未登记时本函数不做事；weekIndex（number）周序号，用于按该周所处季节判断汛期。
 * 返回：无返回值，结果写入该地块的 pending 分桶。
 * 异常：不抛出。siteConfig 缺失时提前返回。
 * 副作用：写界石的 pending 分桶（forest 的 pending[siteId][树种]），不改 trees 与 lots。
 * 前提：forest 已由 trForestEnsure 补齐，siteConfig 有 fruitRate 与 floodSeasons 字段。
 * 风险：同一地块重复调用会重复入桶；调用方按周只调一次，当前不处理。
 */
function trForestProduceWeek(forest, siteId, weekIndex) {
    const siteConfig = trForestSiteById(siteId);
    if (!siteConfig) return;

    const yieldConfig = setup.trForestYield;
    const lotSnapshot = forest.lots[siteId];

    let activeTreeCount = lotSnapshot.trees;
    if (siteId === forest.site) activeTreeCount = forest.trees;

    let groveTable = trForestSiteGrove(forest, siteId);
    if (!groveTable) groveTable = {};

    const pendingTable = trForestSitePending(forest, siteId);

    let fruitFactor = siteConfig.fruitRate;
    let season = window.Time.season;
    if (typeof window.DateTime === "function" && window.Time?.date) {
        const weekDate = new window.DateTime(window.Time.date.timeStamp);
        const weeksBack = trForestWeekIndex() - weekIndex;
        if (weeksBack > 0) weekDate.addDays(-weeksBack * 7);
        if (weekDate.month > 11 || weekDate.month < 3) season = "winter";
        else if (weekDate.month > 8) season = "autumn";
        else if (weekDate.month > 5) season = "summer";
        else season = "spring";
    }
    const isFloodSeason = siteConfig.floodSeasons.includes(season);
    if (isFloodSeason) fruitFactor = fruitFactor * yieldConfig.floodedFruitFactor;

    for (const tree of setup.trForestTrees) {
        let treeCount = trCountInt(groveTable[tree.id], 0);
        if (tree.id === "forest") treeCount = trCountInt(activeTreeCount, 0);
        if (treeCount <= 0) continue;

        if (!trIsPlainObject(pendingTable[tree.id])) pendingTable[tree.id] = {};
        const bucketTable = pendingTable[tree.id];

        const baseYield = trForestFruitYield(tree.id, treeCount);
        const scaledYield = baseYield * fruitFactor;
        const roundedYield = Math.round(scaledYield);
        const harvestAmount = Math.max(0, roundedYield);

        const fruitShares = trSplitEven(harvestAmount, tree.fruits.length);
        for (let fruitIndex = 0; fruitIndex < tree.fruits.length; fruitIndex++) {
            const sharedAmount = fruitShares[fruitIndex];
            if (sharedAmount <= 0) continue;

            const fruitKey = tree.fruits[fruitIndex];
            trAddBucketAmount(bucketTable, fruitKey, sharedAmount);
        }

        if (tree.bare) continue;

        const rawAcornAmount = treeCount * yieldConfig.acornPerTree;
        const acornAmount = Math.floor(rawAcornAmount);
        if (acornAmount > 0) trAddBucketAmount(bucketTable, "acorn", acornAmount);
    }
}
window.trForestProduceWeek = trForestProduceWeek;

/**
 * 用途：把上次结算到现在的欠账周一次补算，并推进结算周。
 * 职责：处理周数差与补算上限，不收取产出，也不判断窗口是否打开。
 * 参数：无。
 * 返回：布尔值；未签租约、周序号无效、或已结算到当前周时返回 false。
 * 异常：不抛出。
 * 副作用：写 forest.settledWeek 与 forest.noticeWeeks，并经 trForestProduceWeek 写各地块的 pending 分桶。
 * 前提：trForestWeekIndex 能读到有效天数，setup.trForestYield.maxWeeks 为正整数。
 * 风险：补算周数被 maxWeeks 截断，长期不游玩时少算的周数不补回；上限由 setup.trForestYield.maxWeeks 决定，调配置即可。
 */
function trForestSettle() {
    const forest = trForestEnsure();
    if (!forest.contract) return false;

    const currentWeek = trForestWeekIndex();
    if (currentWeek < 0) return false;
    if (currentWeek <= forest.settledWeek) return false;

    const missedWeeks = currentWeek - forest.settledWeek;
    const catchUpWeeks = Math.min(missedWeeks, setup.trForestYield.maxWeeks);

    const siteIds = forest.sites.slice();
    for (let weekOffset = 0; weekOffset < catchUpWeeks; weekOffset++) {
        const weekIndex = forest.settledWeek + weekOffset + 1;
        for (const siteId of siteIds) trForestProduceWeek(forest, siteId, weekIndex);
    }

    forest.settledWeek = currentWeek;
    forest.noticeWeeks = catchUpWeeks;
    return true;
}
window.trForestSettle = trForestSettle;

/**
 * 用途：把界石上已开窗的产出搬进库存，并记下本次收取与仍在等待的树种。
 * 职责：处理窗口筛选与入库，清掉旧档留在界石上的木料桶，不补算欠账周，也不推进 settledWeek。
 * 参数：无。
 * 返回：{ gain, waiting } 对象，gain 为物产键到数量的映射，waiting 为等待中的树种中文名数组；没有可收产出时两项都为空。
 * 异常：不抛出。
 * 副作用：写各地块的 pending 分桶，经 trGoodsAdd 写库存，写 forest.lastCollect。
 * 前提：setup.trForestTrees 每项都有 id、cn_name 与 window 字段。
 * 风险：waiting 只记树种名不记积压数量，玩家无法从提示得知积压多少；提示按树种名展示，当前不扩展。
 */
function trForestCollect() {
    const forest = trForestEnsure();
    const collectedGain = {};
    const waitingTreeNames = [];

    for (const siteId of forest.sites) {
        const pendingTable = trForestSitePending(forest, siteId);

        for (const tree of setup.trForestTrees) {
            const bucketTable = pendingTable[tree.id];
            if (!trIsPlainObject(bucketTable)) continue;

            let readyAmount = 0;
            for (const itemKey of Object.keys(bucketTable)) {
                if (trGoodsKindOf(itemKey) === "wood") {
                    bucketTable[itemKey] = 0;
                    continue;
                }
                readyAmount += trCountInt(bucketTable[itemKey], 0);
            }
            if (readyAmount <= 0) continue;

            if (!trForestWindowOpen(tree)) {
                if (!waitingTreeNames.includes(tree.cn_name)) {
                    waitingTreeNames.push(tree.cn_name);
                }
                continue;
            }

            for (const itemKey of Object.keys(bucketTable)) {
                if (trGoodsKindOf(itemKey) === "wood") continue;
                const amount = trCountInt(bucketTable[itemKey], 0);
                if (amount <= 0) continue;
                trAddBucketAmount(collectedGain, itemKey, amount);
            }
            pendingTable[tree.id] = {};
        }
    }

    for (const itemKey of Object.keys(collectedGain)) {
        trGoodsAdd(itemKey, collectedGain[itemKey]);
    }

    forest.lastCollect = { gain: collectedGain, waiting: waitingTreeNames };
    return forest.lastCollect;
}
window.trForestCollect = trForestCollect;

