// 无暇象牙项链被取走后的陨石事件。取走当晚零点判定玩家是否在户外，陨石坑永久保留在森林湖。
setup.trMeteor = {
    CRATER_TEMP: 50,
};

function trMeteorEnsure() {
    if (!trIsPlainObject(V.tr_meteor)) V.tr_meteor = {};
    return trEnsureFields(V.tr_meteor, [
        ["armed", "bool", false],
        ["takenDay", "num", 0],
        ["dueDay", "num", 0],
        ["fired", "bool", false],
        ["crater", "bool", false],
        ["starPending", "bool", false],
    ]);
}

function trMeteorCheckTaken() {
    const meteor = trMeteorEnsure();
    if (meteor.armed || meteor.fired) return;
    if (!V.necklaceThief) return;
    const today = trToday();
    meteor.armed = true;
    meteor.takenDay = today;
    meteor.dueDay = today + 1;
}

function trMeteorWatchNeeded() {
    const meteor = trMeteorEnsure();
    if (meteor.fired) return false;
    if (!meteor.armed) return !!V.necklaceThief;
    return trToday() >= meteor.dueDay;
}

function trMeteorProcessDue() {
    const meteor = trMeteorEnsure();
    if (!meteor.armed || meteor.fired) return false;
    if (trToday() < meteor.dueDay) return false;

    meteor.armed = false;
    meteor.fired = true;
    meteor.crater = true;
    const hour = window.Time && Number.isFinite(window.Time.hour) ? window.Time.hour : -1;
    if (trNum(V.outside, 0) === 1 && hour === 0) meteor.starPending = true;
    return true;
}

function trMeteorClearStar() {
    trMeteorEnsure().starPending = false;
}
window.trMeteorEnsure = trMeteorEnsure;
window.trMeteorCheckTaken = trMeteorCheckTaken;
window.trMeteorWatchNeeded = trMeteorWatchNeeded;
window.trMeteorProcessDue = trMeteorProcessDue;
window.trMeteorClearStar = trMeteorClearStar;

maplebirch.define("mod.meteor", {
    dependencies: [],
    Init() {
        maplebirch.dynamic.regTimeEvent("onDay", "tr:meteorDay", {
            action: () => {
                trMeteorCheckTaken();
                trMeteorProcessDue();
            },
        });

        maplebirch.dynamic.regStateEvent("append", "tr:meteorWatch", {
            cond: () => trMeteorWatchNeeded(),
            action: () => {
                trMeteorCheckTaken();
                trMeteorProcessDue();
            },
        });

        maplebirch.dynamic.regStateEvent("gate", "tr:meteorStar", {
            output: "trMeteorStarNotice",
            cond: () => trMeteorEnsure().starPending,
            priority: 11,
        });

        maplebirch.dynamic.regStateEvent("append", "tr:meteorCrater", {
            output: "trMeteorCraterLink",
            cond: () => trMeteorEnsure().crater,
            extra: { passage: ["Lake Shore"] },
        });
    },
});
