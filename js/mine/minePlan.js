// 矿场主线：三段状态（0 未触发 / 1 审批出资中 / 2 开工）、审批五项、租金门槛。
// stage 的写入集中在本文件，twee 的“矿坑见市长”段落另有一处推进。


/**
 * 用途：取矿场存档，缺失字段按默认值补齐。
 * 职责：补齐结构，不校验 stage 的取值范围，也不回填历史租金。
 * 参数：无，读 V.tr_mine。
 * 返回：补齐后的 V.tr_mine 本体，即存档上的对象。
 * 异常：不抛出。
 * 副作用：写 V.tr_mine 及 paid、stage、rentTotal、rentSeenDay、rentSeenStage、barbSeen 字段。
 * 前提：V 已存在，调用发生在游戏状态初始化之后。
 * 风险：返回的是存档对象本身的引用，调用方改它等同改存档；全部调用点都按共享引用的口径使用，当前不改。
 */
// 缺省字段声明表：依赖 mod 的写法，一处声明、一处解释器（trEnsureFields）。
const trMinePlanFields = [
    ["paid", "obj", {}],
    ["stage", "num", 0],
    ["rentTotal", "num", 0],
    ["rentSeenDay", "num", -1],
    ["rentSeenStage", "num", 0],
    ["barbSeen", "bool", false],
    ["boughtMaterial", "bool", false],
    ["landfillSeen", "bool", false],
    ["golemRolledDay", "num", -1],
    ["golemDay", "num", -1],
    ["golemCleanupDay", "num", -1],
    ["golemActive", "bool", false],
];

function trMinePlanEnsure() {
    if (!trIsPlainObject(V.tr_mine)) V.tr_mine = {};
    return trEnsureFields(V.tr_mine, trMinePlanFields);
}
window.trMinePlanEnsure = trMinePlanEnsure;

/**
 * 用途：判断矿坑计划是否已经对玩家开放。
 * 职责：只看解锁条件，不看 current stage，也不处理入场卡片。
 * 参数：无。
 * 返回：满足任意一条解锁条件时为 true。
 * 异常：不抛出。
 * 副作用：经 trMinePlanEnsure 补齐 V.tr_mine。
 * 前提：setup.trMine 已加载。
 * 风险：town_projects 与 Bailey NPC 在旧档中可能尚不存在，缺失时按未满足处理。
 */
function trMinePlanUnlocked() {
    const mine = trMinePlanEnsure();

    if (mine.rentTotal >= setup.trMine.RENT_GATE) return true;
    if (mine.landfillSeen || mine.boughtMaterial) return true;
    if (Number.isFinite(V.trash)) return true;
    if (V.town_projects && trNum(V.town_projects.bridge, 0) >= 3) return true;
    if (typeof C !== "undefined" && C && C.npc && C.npc.Bailey && trNum(C.npc.Bailey.love, 0) >= 60) return true;

    return false;
}
window.trMinePlanUnlocked = trMinePlanUnlocked;

/**
 * 用途：记录玩家已经买过矿场的矿石、宝石或金属锭。
 * 职责：只置标记，不重复扣款，也不判断买了多少。
 * 参数：无。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 V.tr_mine.boughtMaterial。
 * 前提：无。
 * 风险：任何一次买入都会永久保留该标记。
 */
function trMinePlanMarkMaterialBought() {
    trMinePlanEnsure().boughtMaterial = true;
}
window.trMinePlanMarkMaterialBought = trMinePlanMarkMaterialBought;

/**
 * 用途：算已付清的审批项一共值多少钱。
 * 职责：只累加 paid 里为真的项，不校验该金额与已扣的现金是否一致。
 * 参数：无，项表与金额来自 setup.trMine.ITEMS。
 * 返回：非负数值；一项未付时返回 0。
 * 异常：不抛出。
 * 副作用：经 trMinePlanEnsure 补齐 V.tr_mine。
 * 前提：setup.trMine.ITEMS 每项都有 id 与 cost。
 * 风险：paid 里存在项表已删除的项时该笔金额不计入，总额低于实际支出；项表固定，当前不改。
 */
function trMinePlanPaid() {
    const mine = trMinePlanEnsure();
    let paidTotal = 0;
    for (const costItem of setup.trMine.ITEMS) {
        if (!mine.paid[costItem.id]) continue;
        paidTotal += costItem.cost;
    }
    return paidTotal;
}
window.trMinePlanPaid = trMinePlanPaid;

/**
 * 用途：算还差多少钱能把审批项全部付清。
 * 职责：只累加 paid 里为假的项，不判断玩家当前是否有这笔钱。
 * 参数：无，项表与金额来自 setup.trMine.ITEMS。
 * 返回：非负数值；全部付清时返回 0。
 * 异常：不抛出。
 * 副作用：经 trMinePlanEnsure 补齐 V.tr_mine。
 * 前提：setup.trMine.ITEMS 每项都有 id 与 cost。
 * 风险：与 trMinePlanPaid 各自遍历一次项表，两处口径必须同时改；当前项表固定，重复计算的开销可忽略。
 */
function trMinePlanMissing() {
    const mine = trMinePlanEnsure();
    let missingTotal = 0;
    for (const costItem of setup.trMine.ITEMS) {
        if (mine.paid[costItem.id]) continue;
        missingTotal += costItem.cost;
    }
    return missingTotal;
}
window.trMinePlanMissing = trMinePlanMissing;

/**
 * 用途：一次性付清所有未付的审批项，并把矿场推进到出资阶段。
 * 职责：处理扣款、置标记与 stage 推进，不处理逐项付款，也不发提示文案。
 * 参数：无。
 * 返回：{ ok, reason, paid } 对象；ok 为 true 时 paid 是本次扣掉的金额，全部付清时 reason 为 "done"，钱不够时 reason 为 "poor"。
 * 异常：不抛出。
 * 副作用：经 trMoneySpend 扣钱，写 mine.paid 与 mine.stage。
 * 前提：setup.trMine.ITEMS 已加载，调用发生在可扣款的游戏状态。
 * 风险：扣款与置标记之间没有回滚，扣款成功后若中断，钱已扣而标记未齐；两步相邻且无异步插入，当前不处理。
 */
function trMinePlanPayAll() {
    const mine = trMinePlanEnsure();

    const unpaidItems = [];
    for (const costItem of setup.trMine.ITEMS) {
        if (mine.paid[costItem.id]) continue;
        unpaidItems.push(costItem);
    }
    if (unpaidItems.length === 0) return { ok: false, reason: "done" };

    const missingCost = trMinePlanMissing();
    const availableMoney = trMoney();
    if (availableMoney < missingCost) return { ok: false, reason: "poor" };

    trMoneySpend(missingCost);
    for (const unpaidItem of unpaidItems) mine.paid[unpaidItem.id] = true;
    if (mine.stage < 1) mine.stage = 1;

    return { ok: true, paid: missingCost };
}
window.trMinePlanPayAll = trMinePlanPayAll;

/**
 * 用途：单独付清一项审批费，把矿场推进到出资阶段。
 * 职责：只处理单项扣款、置标记与 stage 推进，不处理一次性付清，也不发提示文案。
 * 参数：itemId（string）审批项 id，取自 setup.trMine.ITEMS。
 * 返回：{ ok, reason, paid } 对象；ok 为 true 时 paid 是本次扣掉的金额；
 *      项不存在或已付时 reason 为 "done"，钱不够时 reason 为 "poor"。
 * 异常：不抛出。
 * 副作用：经 trMoneySpend 扣钱，写 mine.paid 与 mine.stage。
 * 前提：setup.trMine.ITEMS 已加载，调用发生在可扣款的游戏状态。
 * 风险：扣款与置标记之间没有回滚，扣款成功后若中断，钱已扣而标记未置；两步相邻且无异步插入，当前不处理。
 */
function trMinePlanPay(itemId) {
    const mine = trMinePlanEnsure();

    const costItem = setup.trMine.ITEMS.find(candidate => candidate.id === itemId);
    if (!costItem) return { ok: false, reason: "done" };
    if (mine.paid[costItem.id]) return { ok: false, reason: "done" };

    if (trMoney() < costItem.cost) return { ok: false, reason: "poor" };

    trMoneySpend(costItem.cost);
    mine.paid[costItem.id] = true;
    if (mine.stage < 1) mine.stage = 1;

    return { ok: true, paid: costItem.cost };
}
window.trMinePlanPay = trMinePlanPay;

/**
 * 用途：判断当前存档是否拿到“Down Below”成就。
 * 职责：只查成就表，不判断玩家是否走过倒钩街。
 * 参数：无。
 * 返回：布尔值；V.feats 或 currentSave 缺失时返回 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：成就按原版英文键匹配，原版改名后此处恒为 false；当前按 0.5.12 的键名取值。
 */
function trHasDownBelowFeat() {
    if (!V.feats) return false;
    const currentSaveFeats = V.feats.currentSave;
    if (!currentSaveFeats) return false;
    return Boolean(currentSaveFeats["Down Below"]);
}
window.trHasDownBelowFeat = trHasDownBelowFeat;

maplebirch.define("mod.mine", {
    dependencies: [],
    // 注册租金累计、倒钩街标记、入场卡片、矿场入口与旷课清零五处钩子。
    Init() {
        // 租金累计：同一天同一 rentstage 只记一次，反复进出交租页不会重复累加。
        // 弟弟那份 babyRent 一并计入交给贝利的钱。
        maplebirch.dynamic.regStateEvent("gate", "tr:mineRentTrack", {
            cond: () => {
                const mine = trMinePlanEnsure();
                const today = trToday();
                const rentStage = trNum(V.rentstage, 1);

                const alreadyRecorded = today === mine.rentSeenDay && rentStage === mine.rentSeenStage;
                if (alreadyRecorded) return false;

                const paidRent = trNum(V.rentmoney, 0);
                return paidRent > 0;
            },
            action: () => {
                const mine = trMinePlanEnsure();

                const paidRent = trNum(V.rentmoney, 0);
                const brotherRent = trNum(V.babyRent, 0);
                const addedRent = paidRent + brotherRent;
                mine.rentTotal += addedRent;

                mine.rentSeenDay = trToday();
                mine.rentSeenStage = trNum(V.rentstage, 1);
            },
            extra: { passage: ["Rent Pay", "Rent Pay Robin"] },
            priority: 3,
        });

        // 在倒钩街露过面即视为知道这条路存在，标记只写一次，之后条件恒为 false。
        maplebirch.dynamic.regStateEvent("gate", "tr:mineBarbSeen", {
            cond: () => !trMinePlanEnsure().barbSeen,
            action: () => {
                const mine = trMinePlanEnsure();
                mine.barbSeen = true;
            },
            extra: { passage: ["Barb Street"] },
            priority: 2,
        });

        // 入场条件：累计租金或新增的四种替代条件之一，矿场尚未开工。
        maplebirch.dynamic.regStateEvent("append", "tr:mineEntry", {
            output: "trMinePlanEntryCard",
            cond: () => {
                const mine = trMinePlanEnsure();
                return trMinePlanUnlocked() && mine.stage < 2;
            },
            extra: { passage: ["Orphanage"] },
        });

        // 进入垃圾填埋场后留下永久标记，后续可从矿坑计划的替代入口进入。
        maplebirch.dynamic.regStateEvent("gate", "tr:mineLandfillSeen", {
            cond: () => !trMinePlanEnsure().landfillSeen,
            action: () => {
                trMinePlanEnsure().landfillSeen = true;
            },
            extra: { passage: ["Trash"] },
            priority: 2,
        });

        maplebirch.dynamic.regStateEvent("append", "tr:mineGate", {
            output: "trMineGateLink",
            cond: () => {
                const mine = trMinePlanEnsure();
                if (mine.stage < 2) return false;

                const stockState = trMineStockEnsure();
                return trToday() >= stockState.groundUntil;
            },
            extra: { passage: ["Barb Street"] },
        });

        // 开工之后旷课不计过：人正在矿上上工，性质不同于逃学。
        // 实现上清空原版的两个计数，time.js 保持原状。
        maplebirch.dynamic.regStateEvent("gate", "tr:mineTruancy", {
            cond: () => {
                const mine = trMinePlanEnsure();
                if (mine.stage < 2) return false;
                return trNum(V.lessonmissed, 0) > 0;
            },
            action: () => {
                V.lessonmissed = 0;
                V.lessonmissedtext = 0;
            },
            priority: 1,
        });
    },
});
