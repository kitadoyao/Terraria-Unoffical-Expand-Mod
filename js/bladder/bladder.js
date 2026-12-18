// 膀胱：0–100 的饱尿度，数值越低越急；与 DOL 的疲劳、压力、创伤同层显示。
// 同时负责如厕、失禁事件、真实尿布服装、睡眠醒来判定、以及厕所/浴室里的清洁动作。

const TR_BLADDER_DEFAULT = 75;
const TR_BLADDER_MAX = 100;
const TR_BLADDER_HOURLY_DECAY = 5;
const TR_BLADDER_DIAPER_PRICE = 500;
const TR_BLADDER_DIAPER_PACK = 5;
const TR_BLADDER_DIAPER_NAME = "尿布";
const TR_BLADDER_DIAPER_MODDER = "Terraria.Unoffical.Expand.Mod";
// DOL 按 variable 找身体立绘目录；没有专用尿布立绘时沿用 classicbriefs 资源。
const TR_BLADDER_DIAPER_VARIABLE = "classicbriefs";

function trBladderClone(value) {
    if (typeof clone === "function") return clone(value);
    return JSON.parse(JSON.stringify(value));
}

function trBladderIsDiaper(item) {
    return Boolean(item && item.slot === "under_lower" && item.name === TR_BLADDER_DIAPER_NAME &&
        (item.modder === TR_BLADDER_DIAPER_MODDER || (Array.isArray(item.type) && item.type.includes("diaper"))));
}
window.trBladderIsDiaper = trBladderIsDiaper;

function trBladderDiaperItem() {
    if (typeof setup === "undefined" || !setup.clothes || !Array.isArray(setup.clothes.under_lower)) return null;
    return setup.clothes.under_lower.find(trBladderIsDiaper) || null;
}
window.trBladderDiaperItem = trBladderDiaperItem;

/**
 * 把尿布注册成 DOL 的真实 under_lower 服装。
 * 在 variablesStatic 的 <<clothing_data>> 之后调用；可重复调用。
 * 当前没有尿布专属立绘，借用 classicbriefs 的身体立绘和 briefs.png 图标。
 */
function trBladderRegisterClothing() {
    if (typeof setup === "undefined" || !setup.clothes || !Array.isArray(setup.clothes.under_lower)) return false;
    if (trBladderDiaperItem()) return true;
    const Clothes = typeof ClothesItem === "function" ? ClothesItem : window.ClothesItem;
    if (typeof Clothes !== "function") return false;

    const item = new Clothes({
        index: setup.clothes.under_lower.length,
        slot: "under_lower",
        name: TR_BLADDER_DIAPER_NAME,
        name_cap: TR_BLADDER_DIAPER_NAME,
        name_simple: TR_BLADDER_DIAPER_NAME,
        variable: TR_BLADDER_DIAPER_VARIABLE,
        combat: { reference: "plainpanties" },
        integrity: 100,
        integrity_max: 100,
        fabric_strength: 15,
        reveal: 400,
        rearresize: 0,
        word: "n",
        one_piece: 0,
        state: "waist",
        state_base: "waist",
        plural: 0,
        colour: 0,
        colour_options: [],
        exposed: 0,
        exposed_base: 0,
        vagina_exposed: 0,
        vagina_exposed_base: 0,
        anus_exposed: 0,
        anus_exposed_base: 0,
        no_aside: 1,
        type: ["normal", "diaper"],
        anal_shield: 0,
        set: "under_lower",
        gender: "n",
        femininity: 0,
        warmth: 2,
        cost: 100,
        description: "厚实、能吸收水分的成人尿布。",
        shop: [],
        accessory: 0,
        accessory_colour: 0,
        accessory_colour_options: [],
        penis_img: 0,
        high_img: 0,
        cursed: 0,
        location: 0,
        iconFile: "briefs.png",
        accIcon: 0,
        modder: TR_BLADDER_DIAPER_MODDER,
    });
    setup.clothes.under_lower.push(item);
    if (Array.isArray(setup.clothes.all)) setup.clothes.all.push(item);
    if (setup.moddedClothes && Array.isArray(setup.moddedClothes.under_lower)) setup.moddedClothes.under_lower.push(item);
    if (Array.isArray(setup.clothingTraits) && !setup.clothingTraits.includes("diaper")) {
        setup.clothingTraits.push("diaper");
        setup.clothingTraits.sort();
    }
    return true;
}
window.trBladderRegisterClothing = trBladderRegisterClothing;

function trBladderRefreshSidebar() {
    try {
        if (typeof Wikifier !== "undefined" && Wikifier && typeof Wikifier.wikifyEval === "function") {
            Wikifier.wikifyEval("<<updatesidebarimg>>");
        }
    } catch (error) {
        // 侧栏刷新失败不影响状态结算。
    }
}

function trBladderEquipDiaper(wet, refresh = true) {
    const item = trBladderDiaperItem();
    if (!item || !V.worn) return false;
    if (!trBladderIsDiaper(V.worn.under_lower)) {
        const current = V.worn.under_lower;
        V.tr_bladder_diaper_prev = current && current.name && current.name !== "naked" ? trBladderClone(current) : {};
    }
    const worn = trBladderClone(item);
    worn.trBladderWet = Boolean(wet);
    V.worn.under_lower = worn;
    if (refresh) trBladderRefreshSidebar();
    return true;
}
window.trBladderEquipDiaper = trBladderEquipDiaper;

function trBladderRestoreUnderwear() {
    if (V.worn && trBladderIsDiaper(V.worn.under_lower)) {
        const backup = trIsPlainObject(V.tr_bladder_diaper_prev) ? V.tr_bladder_diaper_prev : {};
        if (backup.name && backup.name !== "naked") {
            V.worn.under_lower = trBladderClone(backup);
        } else if (typeof setup !== "undefined" && setup.clothes && Array.isArray(setup.clothes.under_lower) &&
            trIsPlainObject(setup.clothes.under_lower[0])) {
            V.worn.under_lower = trBladderClone(setup.clothes.under_lower[0]);
        }
    }
    V.tr_bladder_diaper_prev = {};
    trBladderRefreshSidebar();
}

/**
 * 让自定义尿布旗标以真实穿着的 under_lower 为准。
 * 若玩家在 DOL 衣柜里换掉尿布，这里会清掉旧的尿布状态。
 */
function trBladderSyncDiaperWear() {
    if (!V.worn || !V.worn.under_lower) return;
    const worn = V.worn.under_lower;
    if (trBladderIsDiaper(worn)) {
        V.tr_bladder_diaper = true;
        V.tr_bladder_diaper_wet = worn.trBladderWet === true;
        V.tr_bladder_diaper_full = V.tr_bladder_diaper_wet;
    } else if (V.tr_bladder_clothing_migrated && V.tr_bladder_diaper) {
        V.tr_bladder_diaper = false;
        V.tr_bladder_diaper_wet = false;
        V.tr_bladder_diaper_full = false;
        V.tr_bladder_diaper_prev = {};
    }
}

function trBladderEnsure() {
    // 旧或手写测试存档可能缺少原作时间推进需要的背景特质字段，
    // 缺这个数组时 <<pass>> 会在 minutePassed() 里读取 .includes 并弹出错误窗。
    if (!Array.isArray(V.backgroundTraits)) V.backgroundTraits = [];
    if (!trIsPlainObject(V.per_npc)) V.per_npc = {};
    if (!trIsPlainObject(V.attitudesControl)) {
        V.attitudesControl = {
            showGoldLink: false,
            unlockExhibitionismUnderwear: false,
            unlockExhibitionismNude: false,
            unlockTransformation: false,
            unlockDemonFlaunt: false,
            unlockProstitution: false,
            unlockLoveInterest1: false,
            unlockLoveInterest2: false,
            unlockLoveInterest3: false,
            unlockDefaultActions: false,
            unlockHypnosis: false,
            unlockLewd: false,
        };
    }

    trEnsureFields(V, [
        ["tr_bladder", "num", TR_BLADDER_DEFAULT],
        ["tr_bladdermax", "num", TR_BLADDER_MAX],
        ["tr_bladder_diaper", "bool", false],
        ["tr_bladder_diaper_wet", "bool", false],
        ["tr_bladder_diapers", "nonneg", 0],
        ["tr_bladder_accidents", "nonneg", 0],
        ["tr_bladder_pending", "bool", false],
        ["tr_bladder_wet", "bool", false],
        ["tr_bladder_accident_type", "str", ""],
        ["tr_bladder_diaper_full", "bool", false],
        ["tr_bladder_bedwetter", "bool", false],
        ["tr_bladder_sleeping", "bool", false],
        ["tr_bladder_sleep_wake", "str", ""],
        ["tr_bladder_sleep_start_hour", "num", 0],
        ["tr_bladder_sleep_start_day", "str", ""],
        ["tr_bladder_diaper_prev", "obj", {}],
        ["tr_bladder_clothing_migrated", "bool", false],
    ]);

    V.tr_bladdermax = TR_BLADDER_MAX;
    V.tr_bladder = Math.max(0, Math.min(TR_BLADDER_MAX, trNum(V.tr_bladder, TR_BLADDER_DEFAULT)));
    V.tr_bladder_diapers = Math.max(0, Math.floor(trNum(V.tr_bladder_diapers, 0)));
    V.tr_bladder_accidents = Math.max(0, Math.floor(trNum(V.tr_bladder_accidents, 0)));

    // 旧存档只记录自定义尿布旗标：首次遇到真实服装系统时补穿到 under_lower。
    if (!V.tr_bladder_clothing_migrated && V.worn && V.worn.under_lower && trBladderDiaperItem()) {
        if (V.tr_bladder_diaper && !trBladderIsDiaper(V.worn.under_lower)) {
            trBladderEquipDiaper(V.tr_bladder_diaper_wet, false);
        }
        V.tr_bladder_clothing_migrated = true;
    }
    trBladderSyncDiaperWear();
    return V;
}
window.trBladderEnsure = trBladderEnsure;

function trBladderSet(value) {
    trBladderEnsure();
    V.tr_bladder = Math.max(0, Math.min(TR_BLADDER_MAX, trNum(value, 0)));
    trBladderMarkPending();
    return V.tr_bladder;
}
window.trBladderSet = trBladderSet;

function trBladderAdd(delta) {
    trBladderEnsure();
    V.tr_bladder = Math.max(0, Math.min(TR_BLADDER_MAX, trNum(V.tr_bladder, TR_BLADDER_DEFAULT) + trNum(delta, 0)));
    trBladderMarkPending();
    return V.tr_bladder;
}
window.trBladderAdd = trBladderAdd;

function trBladderMarkPending() {
    if (V.tr_bladder <= 0 && !V.tr_bladder_diaper_wet) V.tr_bladder_pending = true;
    if (V.tr_bladder <= 0 && V.tr_bladder_diaper_wet) V.tr_bladder_pending = true;
}
window.trBladderMarkPending = trBladderMarkPending;

function trBladderAddBaseStat(key, maximum, amount) {
    if (!Number.isFinite(V[key])) return;
    V[key] = Math.min(trNum(maximum, V[key]), Math.max(0, trNum(V[key], 0) + trNum(amount, 0)));
}
window.trBladderAddBaseStat = trBladderAddBaseStat;

// LaaB setup.Needs.Consts.NormalBladderDR / SmallBladderDR
function trBladderHourlyDecay() {
    const mode = String(V.gamemode || "normal");
    const difficulty = mode === "soft" ? 1 : mode === "hard" ? 3 : 2;
    const traits = Array.isArray(V.backgroundTraits) ? V.backgroundTraits : [];
    const table = traits.includes("Small Bladder")
        ? [-100, 3, 8, 10]
        : [-100, 2, 5, 7];
    return table[difficulty];
}
window.trBladderHourlyDecay = trBladderHourlyDecay;

/**
 * 按分钟推进膀胱衰减。timeData.passed 单位是秒。
 * 使用 LaaB 的 BladderDR 表：DOL easier/soft 对应 Easy，normal 对应 Normal，hard 对应 Hard。
 * 睡眠期间也照常运行，因此醒来时可能已经接近失禁。
 */
function trBladderMinute(timeData) {
    trBladderEnsure();
    const passedSeconds = Math.max(0, trNum(timeData && timeData.passed, 0));
    if (passedSeconds <= 0) return;
    const passedHours = passedSeconds / 3600;
    V.tr_bladder = Math.max(0, V.tr_bladder - trBladderHourlyDecay() * passedHours);
    trBladderMarkPending();
}
window.trBladderMinute = trBladderMinute;

function trBladderDateKey() {
    if (typeof Time === "undefined" || !Time.date) return "";
    return [Time.date.year, Time.date.month, Time.date.day].join("-");
}

function trBladderIsLateForSchool() {
    if (typeof Time === "undefined" || !Time.schoolDay) return false;
    const hour = trNum(Time.hour, 0);
    const startHour = trNum(V.tr_bladder_sleep_start_hour, 0);
    const startedBeforeSchool = startHour >= 0 && startHour < 7;
    const dayChanged = Boolean(V.tr_bladder_sleep_start_day) && V.tr_bladder_sleep_start_day !== trBladderDateKey();
    return hour >= 7 && (startedBeforeSchool || dayChanged);
}

/**
 * 移植 LaaB Sleep/Wake-up 的判定：
 * - 普通体质：睡到下个小时会憋不住时提前醒来；
 * - 尿床体质（tr_bladder_bedwetter）：让这一小时走完并在睡眠中失禁，再按事故醒来。
 */
function trBladderSleepStart() {
    trBladderEnsure();
    V.tr_bladder_sleeping = true;
    V.tr_bladder_sleep_wake = "";
    V.tr_bladder_sleep_start_hour = typeof Time === "undefined" ? 0 : trNum(Time.hour, 0);
    V.tr_bladder_sleep_start_day = trBladderDateKey();
}
window.trBladderSleepStart = trBladderSleepStart;

function trBladderSleepAccident() {
    V.tr_bladder_pending = true;
    const type = trBladderTriggerAccident();
    if (type !== "diaper") V.hygiene = 0;
    V.tr_bladder_sleep_wake = trBladderIsLateForSchool() ? "late_school_accident" : "accident";
    if (V.tr_bladder_sleep_wake === "late_school_accident" && V.location === "home" && trIsPlainObject(V.daily)) {
        V.daily.baileyWake = true;
    }
    return type;
}

/** 在每个睡眠小时开始前调用；返回 true 时由 Twee 的 <<break>> 结束睡眠循环。 */
function trBladderSleepHour() {
    trBladderEnsure();
    if (!V.tr_bladder_sleeping) return false;
    if (V.tr_bladder_sleep_wake) return true;
    const rate = trBladderHourlyDecay();
    if (rate <= 0) return false;
    const current = trNum(V.tr_bladder, 0);

    if (V.tr_bladder_bedwetter) {
        // 先让当前小时耗尽；下一轮循环再结算睡眠中的失禁。
        if (current <= 0) {
            trBladderSleepAccident();
            return true;
        }
        return false;
    }

    if (current <= 0) {
        V.tr_bladder_sleep_wake = "bladder_full";
        V.tr_bladder_pending = false;
        return true;
    }
    return false;
}
window.trBladderSleepHour = trBladderSleepHour;

/**
 * 睡眠循环结束后、显示醒来文本前调用。
 * 主要补上“最后一小时恰好尿湿”的情况。
 */
function trBladderPrepareSleepNotice() {
    trBladderEnsure();
    if (!V.tr_bladder_sleeping) return "";
    if (!V.tr_bladder_sleep_wake && V.tr_bladder_bedwetter && trNum(V.tr_bladder, 0) <= 0) {
        trBladderSleepAccident();
    } else if (!V.tr_bladder_sleep_wake && !V.tr_bladder_bedwetter && trNum(V.tr_bladder, 0) <= 0) {
        // 睡满预设小时数时刚好憋到极限：以醒来收尾，不算睡眠失禁。
        V.tr_bladder_sleep_wake = "bladder_full";
        V.tr_bladder_pending = false;
    }
    return V.tr_bladder_sleep_wake;
}
window.trBladderPrepareSleepNotice = trBladderPrepareSleepNotice;

function trBladderEndSleep() {
    V.tr_bladder_sleeping = false;
    V.tr_bladder_sleep_wake = "";
    V.tr_bladder_sleep_start_hour = 0;
    V.tr_bladder_sleep_start_day = "";
}
window.trBladderEndSleep = trBladderEndSleep;

/**
 * 把一次失禁结算成三种结果：
 * - diaper：穿着干爽尿布，尿液被兜住；
 * - leak：尿布本已湿透，液体漏到衣物上；
 * - clothes：没穿尿布，衣物被浸湿。
 */
function trBladderTriggerAccident() {
    trBladderEnsure();
    if (!V.tr_bladder_pending) return "";
    let type = "clothes";
    const hadDiaper = V.tr_bladder_diaper;
    const hadWetDiaper = V.tr_bladder_diaper_wet;

    if (hadDiaper && !hadWetDiaper) {
        type = "diaper";
        V.tr_bladder_diaper_wet = true;
        V.tr_bladder_diaper_full = true;
        V.tr_bladder_wet = false;
        trBladderAddBaseStat("hygiene", 2000, 100);
        trBladderAddBaseStat("stress", trNum(V.stressmax, 1000), 40);
    } else if (hadDiaper) {
        type = "leak";
        V.tr_bladder_diaper_wet = true;
        V.tr_bladder_diaper_full = true;
        V.tr_bladder_wet = true;
        trBladderAddBaseStat("hygiene", 2000, 600);
        trBladderAddBaseStat("stress", trNum(V.stressmax, 1000), 160);
    } else {
        type = "clothes";
        V.tr_bladder_wet = true;
        trBladderAddBaseStat("hygiene", 2000, 700);
        trBladderAddBaseStat("stress", trNum(V.stressmax, 1000), 220);
    }
    if (type !== "clothes" && V.worn && trBladderIsDiaper(V.worn.under_lower)) {
        V.worn.under_lower.trBladderWet = true;
    }

    if (window.settings && window.settings.watersportsEnabled) {
        trBladderAddBaseStat("arousal", trNum(V.arousalmax, 1000), type === "diaper" ? 40 : 90);
    }

    V.tr_bladder_accidents = Math.max(0, Math.floor(trNum(V.tr_bladder_accidents, 0))) + 1;
    V.tr_bladder_accident_type = type;
    V.tr_bladder_pending = false;
    V.tr_bladder = TR_BLADDER_MAX;
    return type;
}
window.trBladderTriggerAccident = trBladderTriggerAccident;

function trBladderUseToilet() {
    trBladderEnsure();
    V.tr_bladder = TR_BLADDER_MAX;
    V.tr_bladder_pending = false;
    V.tr_bladder_accident_type = "";
    return trSetActionResult(V.tr_bladder_diaper ? "bladder.toiletDiaper" : "bladder.toilet");
}
window.trBladderUseToilet = trBladderUseToilet;

function trBladderDrink() {
    trBladderEnsure();
    trBladderAdd(-15);
    return trSetActionResult("bladder.drank");
}
window.trBladderDrink = trBladderDrink;

function trBladderClean() {
    trBladderEnsure();
    if (!V.tr_bladder_wet) return trSetActionResult("bladder.alreadyClean");
    V.tr_bladder_wet = false;
    trBladderAddBaseStat("hygiene", 2000, -600);
    return trSetActionResult("bladder.cleaned");
}
window.trBladderClean = trBladderClean;

function trBladderBuyDiaper() {
    trBladderEnsure();
    if (trMoney() < TR_BLADDER_DIAPER_PRICE) {
        return trSetActionResult("bladder.diaperPoor", {
            need: TR_BLADDER_DIAPER_PRICE,
            cash: trMoney(),
        });
    }
    trMoneySpend(TR_BLADDER_DIAPER_PRICE);
    V.tr_bladder_diapers += TR_BLADDER_DIAPER_PACK;
    return trSetActionResult("bladder.diaperBought", {
        count: TR_BLADDER_DIAPER_PACK,
        total: V.tr_bladder_diapers,
    });
}
window.trBladderBuyDiaper = trBladderBuyDiaper;

function trBladderWearDiaper() {
    trBladderEnsure();
    if (V.tr_bladder_diaper) return trSetActionResult("bladder.diaperAlready");
    if (V.tr_bladder_diapers <= 0) return trSetActionResult("bladder.diaperNone");
    V.tr_bladder_diapers -= 1;
    trBladderEquipDiaper(false);
    V.tr_bladder_diaper = true;
    V.tr_bladder_diaper_wet = false;
    V.tr_bladder_diaper_full = false;
    V.tr_bladder_clothing_migrated = true;
    return trSetActionResult("bladder.diaperWorn", { total: V.tr_bladder_diapers });
}
window.trBladderWearDiaper = trBladderWearDiaper;

function trBladderChangeDiaper() {
    trBladderEnsure();
    if (!V.tr_bladder_diaper) return trSetActionResult("bladder.diaperNotWorn");
    if (V.tr_bladder_diapers <= 0) return trSetActionResult("bladder.diaperNone");
    V.tr_bladder_diapers -= 1;
    trBladderEquipDiaper(false);
    V.tr_bladder_diaper_wet = false;
    V.tr_bladder_diaper_full = false;
    V.tr_bladder_diaper = true;
    return trSetActionResult("bladder.diaperChanged", { total: V.tr_bladder_diapers });
}
window.trBladderChangeDiaper = trBladderChangeDiaper;

function trBladderRemoveDiaper() {
    trBladderEnsure();
    if (!V.tr_bladder_diaper) return trSetActionResult("bladder.diaperNotWorn");
    const wasWet = V.tr_bladder_diaper_wet;
    V.tr_bladder_diaper = false;
    V.tr_bladder_diaper_wet = false;
    V.tr_bladder_diaper_full = false;
    trBladderRestoreUnderwear();
    if (!wasWet) {
        V.tr_bladder_diapers += 1;
        return trSetActionResult("bladder.diaperRemoved", { total: V.tr_bladder_diapers });
    }
    V.tr_bladder_wet = true;
    trBladderAddBaseStat("hygiene", 2000, 150);
    return trSetActionResult("bladder.diaperRemovedWet", { total: V.tr_bladder_diapers });
}
window.trBladderRemoveDiaper = trBladderRemoveDiaper;

function trBladderDiaperStateText() {
    trBladderEnsure();
    if (!V.tr_bladder_diaper) return "未穿";
    if (V.tr_bladder_diaper_wet) return "已湿";
    return "干爽";
}
window.trBladderDiaperStateText = trBladderDiaperStateText;

// 预留的尿床体质入口；当前项目没有角色创建/特质界面接入点，默认关闭。
function trBladderSetBedwetter(value) {
    trBladderEnsure();
    V.tr_bladder_bedwetter = Boolean(value);
    return V.tr_bladder_bedwetter;
}
window.trBladderSetBedwetter = trBladderSetBedwetter;

function trBladderRegister() {
    maplebirch.dynamic.regTimeEvent("onMin", "tr:bladderMinute", {
        action: (timeData) => trBladderMinute(timeData),
    });

    maplebirch.dynamic.regStateEvent("gate", "tr:bladderAccident", {
        output: "trBladderAccidentNotice",
        cond: () => trBladderEnsure().tr_bladder_pending === true && V.tr_bladder_sleeping !== true,
        action: () => trBladderTriggerAccident(),
        priority: 21,
    });
}
window.trBladderRegister = trBladderRegister;

maplebirch.define("mod.bladder", {
    dependencies: [],
    Init() {
        trBladderRegisterClothing();
        trBladderEnsure();
        trBladderRegister();
    },
});
