// 酿造线的小事件：在固定场景里随机出现，点选项后按结果表改存档。
// 抽签状态按“场景 × 天”记录，同一天同一场景只掷一次；结果文案走 trSetActionResult，由 <<trFlash>> 渲染。


/**
 * 用途：取得可用的事件存档，跨日时重置当天抽签状态。
 * 职责：仅负责四个表的建立与跨日清零，不负责事件选取。
 * 参数：无。
 * 返回：V.tr_events 对象。
 * 异常：不抛出。
 * 副作用：写 V.tr_events 的表字段、day 与 count。
 * 前提：无。
 * 风险：跨日重置以天数为准，同一天多次调用不重复重置。
 */
function trBrewEventEnsure() {
    if (!trIsPlainObject(V.tr_events)) V.tr_events = {};
    const events = V.tr_events;

    trEnsureFields(events, [
        ["rolled", "obj", {}],
        ["offers", "obj", {}],
        ["seen", "obj", {}],
        ["last", "obj", {}],
    ]);

    const today = trToday();
    if (events.day !== today) {
        events.day = today;
        events.count = 0;
        events.rolled = {};
        events.offers = {};
    }

    trEnsureFields(events, [["count", "nonneg", 0]]);
    return events;
}
window.trBrewEventEnsure = trBrewEventEnsure;

/**
 * 用途：读取当前所处的段落名。
 * 职责：仅从 SugarCube 状态里取段落名，不判断该段落是否属于事件场景。
 * 参数：无。
 * 返回：段落名字符串；状态不可用时返回空字符串。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：两个来源都缺失时返回空串，所有场景判定随之为假。
 */
function trBrewEventPassage() {
    const sugarCubeState = window.SugarCube ? window.SugarCube.State : null;
    if (sugarCubeState && sugarCubeState.passage) return String(sugarCubeState.passage);

    const plainState = window.State;
    if (plainState && plainState.passage) return String(plainState.passage);

    return "";
}
window.trBrewEventPassage = trBrewEventPassage;

/**
 * 用途：判断当前是否处于可触发事件的状态。
 * 职责：仅做三项比对，不负责概率与场景。
 * 参数：无。
 * 返回：已引见、未暴露、压力未达上限时返回 true，否则 false。
 * 异常：不抛出。
 * 副作用：可能经 trNpcEnsure 写迁移标记。
 * 前提：setup.trCore 已定义。
 * 风险：压力上限缺失时改用配置常量，与运行时实际上限可能不同。
 */
function trBrewEventCalm() {
    trNpcEnsure();
    if (V.tr_tavern_intro !== true) return false;

    const exposureLevel = trNum(V.exposed, 0);
    if (exposureLevel >= 1) return false;

    let stressLimit = trNum(V.stressmax, 0);
    if (stressLimit === 0) stressLimit = setup.trCore.CAPS.stress;

    const stressLevel = trNum(V.stress, 0);
    if (stressLevel >= stressLimit) return false;
    return true;
}
window.trBrewEventCalm = trBrewEventCalm;

/**
 * 用途：组装事件引用。
 * 职责：仅把事件 id 与来源段落拼成一个对象，不负责其他字段。
 * 参数：eventId（string）事件 id；scenePassage（string）来源段落名。
 * 返回：{ id, back }。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：back 只记录段落名，不记录页面状态，返回时不是原样恢复。
 */
function trWithEventData(eventId, scenePassage) {
    return ({ id: eventId, back: scenePassage });
}
window.trWithEventData = trWithEventData;

/**
 * 用途：判断一条事件能否在该场景出现。
 * 职责：仅做场景、一次性、冷却与附加条件四项判定，不负责概率。
 * 参数：event（object）事件配置；scenePassage（string）场景段落名；events（object）事件存档。
 * 返回：四项全部通过时返回 true，否则返回 false。
 * 异常：不抛出。附加条件自身抛错时异常向上传递。
 * 副作用：无。
 * 前提：event 含 scenes 数组。
 * 风险：seen 与 last 以事件 id 为键，事件改名后冷却与一次性记录随之失效。
 */
function trEventEligible(event, scenePassage, events) {
    if (!event.scenes.includes(scenePassage)) return false;
    if (event.once && events.seen[event.id]) return false;

    const lastSeenDay = events.last[event.id];
    if (lastSeenDay !== undefined) {
        const daysSinceSeen = events.day - lastSeenDay;
        if (daysSinceSeen < setup.trBrewEventCfg.cooldownDays) return false;
    }

    if (event.cond && !event.cond()) return false;
    return true;
}
window.trEventEligible = trEventEligible;

/**
 * 用途：为一个场景掷一次事件签。
 * 职责：仅负责当日去重、概率与加权抽取，不负责结果应用。
 * 参数：scenePassage（string）场景段落名；events（object）事件存档。
 * 返回：{ id, back }；当日已掷过或未命中时返回 null。
 * 异常：不抛出。
 * 副作用：写 events.rolled、offers、count、last、seen。
 * 前提：setup.trBrewEvents 与 setup.trBrewEventCfg 已定义。
 * 风险：已抽出的事件在离开后返回仍是同一条，玩家无法换一条。
 */
function trRoll(scenePassage, events) {
    const offeredEventId = events.offers[scenePassage];
    if (offeredEventId) return trWithEventData(offeredEventId, scenePassage);
    if (events.rolled[scenePassage] === events.day) return null;

    events.rolled[scenePassage] = events.day;
    if (events.count >= setup.trBrewEventCfg.maxPerDay) return null;
    if (window.maplebirch.utils.random(0, 1, true) > setup.trBrewEventCfg.chance) return null;

    const eligibleEvents = [];
    for (const event of setup.trBrewEvents) {
        if (!trEventEligible(event, scenePassage, events)) continue;
        eligibleEvents.push(event);
    }
    if (eligibleEvents.length === 0) return null;

    const eventWeights = [];
    for (const event of eligibleEvents) eventWeights.push(event.weight || 1);

    const chosenEvent = window.maplebirch.utils.either(eligibleEvents, eventWeights);
    if (!chosenEvent) return null;

    events.offers[scenePassage] = chosenEvent.id;
    events.count += 1;
    events.last[chosenEvent.id] = events.day;

    let seenCount = 0;
    if (Number.isFinite(events.seen[chosenEvent.id])) seenCount = events.seen[chosenEvent.id];
    events.seen[chosenEvent.id] = seenCount + 1;

    return trWithEventData(chosenEvent.id, scenePassage);
}
window.trRoll = trRoll;

/**
 * 用途：取当前段落应显示的事件。
 * 职责：仅负责场景与状态判定后调用掷签，不负责渲染。
 * 参数：无。
 * 返回：{ id, back }；不在事件场景、状态不满足或未命中时返回 null。
 * 异常：不抛出。
 * 副作用：经 trRoll 写事件存档。
 * 前提：setup.trBrewEventScenes 已定义。
 * 风险：每次调用都可能推进掷签状态，同一页多次调用只有第一次有效。
 */
function trBrewEventCurrent() {
    const events = trBrewEventEnsure();
    const currentPassage = trBrewEventPassage();

    if (!setup.trBrewEventScenes.includes(currentPassage)) return null;
    if (!trBrewEventCalm()) return null;
    return trRoll(currentPassage, events);
}
window.trBrewEventCurrent = trBrewEventCurrent;

/**
 * 用途：给目标的数值字段加上增量并夹到区间。
 * 职责：仅负责增量校验、累加与夹取，不解释业务含义。
 * 参数：target（object）目标对象，可为空；fieldName（string）字段名；delta（number）增量；
 *       lowerBound（number）下界；upperBound（number）上界。
 * 返回：无。
 * 异常：增量非有限数时抛 Error。
 * 副作用：写 target 的字段。
 * 前提：delta 为有限数。
 * 风险：target 为空时静默跳过，事件效果不生效也不报错。
 */
function trAddClamped(target, fieldName, delta, lowerBound, upperBound) {
    if (!Number.isFinite(delta)) {
        throw new Error("事件效果 " + fieldName + " 数值非法：" + delta);
    }
    if (!target) return;

    let baseValue = 0;
    if (Number.isFinite(target[fieldName])) baseValue = target[fieldName];

    const rawValue = baseValue + delta;
    target[fieldName] = Math.clamp(rawValue, lowerBound, upperBound);
}
window.trAddClamped = trAddClamped;

/**
 * 用途：把命中的条件变体字段覆盖到结果上。
 * 职责：仅负责挑选第一个命中的变体并合并，不负责数值校验。
 * 参数：result（object）基础结果对象。
 * 返回：合并后的结果对象；没有变体或没有命中时返回原对象。
 * 异常：不抛出。变体条件自身抛错时异常向上传递。
 * 副作用：无。
 * 前提：无。
 * 风险：只应用第一个命中的变体，后续命中的被忽略。
 */
function trMergeVariant(result) {
    if (!Array.isArray(result.variants)) return result;

    const matchedVariant = result.variants.find(variant => {
        return typeof variant.cond === "function" && variant.cond();
    });
    if (!matchedVariant) return result;

    const variantFields = { ...matchedVariant };
    delete variantFields.cond;

    return { ...result, ...variantFields };
}
window.trMergeVariant = trMergeVariant;

/**
 * 用途：校验事件结果里的数值字段。
 * 职责：仅检查三类单值与三类分组值是否为有限数，不负责字段是否存在。
 * 参数：result（object）事件结果对象。
 * 返回：无。
 * 异常：任一数值非法时抛 Error。
 * 副作用：无。
 * 前提：result 由 trMergeVariant 产出。
 * 风险：只覆盖清单内的字段名，新增字段不参与校验。
 */
function trValidateNumericFields(result) {
    const numericFields = ["money", "love", "losePlant"];
    for (const fieldName of numericFields) {
        const fieldValue = result[fieldName];
        if (fieldValue === undefined) continue;
        if (Number.isFinite(fieldValue)) continue;
        throw new Error("事件结果 " + fieldName + " 数值非法：" + fieldValue);
    }

    const groupedFields = ["fame", "skill", "plant"];
    for (const fieldName of groupedFields) {
        const group = result[fieldName];
        if (group === undefined) continue;

        for (const value of Object.values(group)) {
            if (Number.isFinite(value)) continue;
            throw new Error("事件结果 " + fieldName + " 数值非法：" + value);
        }
    }
}
window.trValidateNumericFields = trValidateNumericFields;

/**
 * 用途：按结果修改名声。
 * 职责：仅负责逐项加增量并夹取，不负责数值合法性。
 * 参数：fameChange（object）字段名到增量的映射。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 V.fame。
 * 前提：setup.trCore 已定义。
 * 风险：V.fame 缺失时新建对象，原有引用失效。
 */
function trApplyFameChange(fameChange) {
    if (!trIsPlainObject(V.fame)) V.fame = {};
    for (const [fieldName, value] of Object.entries(fameChange)) {
        trAddClamped(V.fame, fieldName, value, 0, setup.trCore.CAPS.fame);
    }
}
window.trApplyFameChange = trApplyFameChange;

/**
 * 用途：按结果修改技能。
 * 职责：仅负责逐项加增量并夹取，不负责数值合法性。
 * 参数：skillChange（object）字段名到增量的映射。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 V 上的对应技能字段。
 * 前提：setup.trCore 已定义。
 * 风险：字段名写在 V 上，拼错的名字会在存档里留下无用键。
 */
function trApplySkillChange(skillChange) {
    for (const [fieldName, value] of Object.entries(skillChange)) {
        trAddClamped(V, fieldName, value, 0, setup.trCore.CAPS.skill);
    }
}
window.trApplySkillChange = trApplySkillChange;

/**
 * 用途：按结果修改亚历克斯的好感。
 * 职责：仅负责一次加增量并夹取，不负责角色存在之外的判定。
 * 参数：loveChange（number）好感增量。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 C.npc.Alex.love。
 * 前提：无。
 * 风险：角色表缺失时静默跳过，事件效果不生效。
 */
function trApplyLoveChange(loveChange) {
    const npcTable = window.C ? window.C.npc : null;
    if (!npcTable) return;
    if (!npcTable.Alex) return;

    const loveMin = setup.trCore.CAPS.loveMin;
    const loveMax = setup.trCore.CAPS.loveMax;
    trAddClamped(npcTable.Alex, "love", loveChange, loveMin, loveMax);
}
window.trApplyLoveChange = trApplyLoveChange;

/**
 * 用途：按结果增减持币。
 * 职责：仅负责方向判定与调用写入口，不负责余额校验。
 * 参数：moneyChange（number）金额增量，可为负。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 V.money。
 * 前提：无。
 * 风险：扣款余额不足时把余额压到 0，差额被静默吞掉。
 */
function trApplyMoneyChange(moneyChange) {
    if (moneyChange >= 0) {
        trMoneyAdd(moneyChange);
        return;
    }
    trMoneySpend(-moneyChange);
}
window.trApplyMoneyChange = trApplyMoneyChange;

/**
 * 用途：随机扣掉一批原料。
 * 职责：仅负责随机抽取与扣除，不判断数量是否足够。
 * 参数：loseAmount（number）扣除数量。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写原料库存。
 * 前提：无。
 * 风险：允许部分扣除，实际扣减量可能少于 loseAmount。
 */
function trApplyLosePlant(loseAmount) {
    const stockedKeys = trBrewStockKeys();
    if (stockedKeys.length === 0) return;

    const lostKey = window.maplebirch.utils.either(stockedKeys);
    trBrewTakeIngredients([{ key: lostKey, count: loseAmount }], true);
}
window.trApplyLosePlant = trApplyLosePlant;

/**
 * 用途：拿走一瓶有货的成品酒。
 * 职责：仅负责扣减第一个有货的条目，不负责选择品种。
 * 参数：无。
 * 返回：true 表示已扣一瓶；库存中没有成品时返回 false。
 * 异常：不抛出。
 * 副作用：写统一库存层 brew 分类。
 * 前提：brew 由 trBrewEnsure 产出。
 * 风险：按库存键的遍历顺序取第一瓶，品种不由玩家选择。
 */
function trLoseOneBottle() {
    for (const recipeId of trStockIds("brew")) {
        if (trStockGet("brew", recipeId) <= 0) continue;

        trStockSet("brew", recipeId, trStockGet("brew", recipeId) - 1);
        return true;
    }
    return false;
}
window.trLoseOneBottle = trLoseOneBottle;

/**
 * 用途：把一条事件结果写入存档。
 * 职责：仅负责把字段分派到各自的写入函数，不负责文案渲染。
 * 参数：rawResult（object）事件结果对象。
 * 返回：结果对象；需要扣瓶但没有成品时返回 event.noBottle。
 * 异常：数值非法时抛 Error。
 * 副作用：写名声、技能、好感、持币、库存、在酿批次与 V.tr_flash。
 * 前提：rawResult 来自结果表。
 * 风险：各字段按顺序应用，中途抛错时前面已应用的字段不回滚。
 */
function trApplyResult(rawResult) {
    const result = trMergeVariant(rawResult);
    trValidateNumericFields(result);

    if (result.fame) trApplyFameChange(result.fame);
    if (result.skill) trApplySkillChange(result.skill);
    if (result.love) trApplyLoveChange(result.love);
    if (result.money !== undefined) trApplyMoneyChange(result.money);
    if (result.plant) {
        for (const [itemKey, amount] of Object.entries(result.plant)) trGoodsAdd(itemKey, amount);
    }
    if (result.losePlant > 0) trApplyLosePlant(result.losePlant);

    // bottle 为 -1 表示代价是拿走一瓶。库存为空时不扣瓶，结果码改为 noBottle。
    if (result.bottle === -1) {
        const bottleLost = trLoseOneBottle();
        if (!bottleLost) return trSetActionResult("event.noBottle");
    }

    return trSetActionResult("event.result", { text: result.text });
}
window.trApplyResult = trApplyResult;

/**
 * 用途：结算玩家在事件中的选择。
 * 职责：仅负责清除待办事件并应用结果，不负责文案渲染。
 * 参数：eventId（string）事件 id；choice（string）选项键。
 * 返回：结果对象；选项不存在时返回默认结果。
 * 异常：数值非法时抛 Error。
 * 副作用：删除当前段落的事件待办，写存档与 V.tr_flash。
 * 前提：无。
 * 风险：delete 以当前段落名为键，结算时段落已改变则待办不会被清除。
 */
function trBrewEventResolve(eventId, choice) {
    const events = trBrewEventEnsure();
    delete events.offers[trBrewEventPassage()];

    const resultTable = setup.trBrewEventResults[eventId];
    const chosenResult = resultTable[choice] || { text: "你没再多问。" };
    return trApplyResult(chosenResult);
}
window.trBrewEventResolve = trBrewEventResolve;

// 注册场景事件的挂载点，条件是状态平静且已签契约。
maplebirch.define("mod.sceneEvent", {
    dependencies: [],
    // 在酿酒场景段落插入事件卡片，条件为当日平静且已签酿酒契约。
    Init() {
        maplebirch.dynamic.regStateEvent("append", "tr:sceneEvent", {
            output: "trSceneEvent",
            cond: () => trBrewEventCalm() && trBrewContractSigned(),
            priority: 5,
            extra: { passage: setup.trBrewEventScenes },
        });
    },
});

