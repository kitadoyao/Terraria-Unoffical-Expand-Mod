// 本模组 NPC 的性别与代词入口：对齐依赖 mod 的 options.terraGender + $terraNPC + <<terraPronoun>>。
// 见面与条件文案在 twee；本文件登记 NPC 表并注册原版地点的挂载点。
// trTavernMeet.minSold 是见面所需的累计销量；trTavernHours 是酒吧营业时段。
setup.trTavernMeet = {
    minSold: 60,
};

setup.trTavernHours = {
    start: 8,
    end: 16,
};

// 本模组具名 NPC。键沿用依赖 mod 的英文 PascalCase 风格，值用于选项面板显示。
setup.trNpcGender = {
    Tavernkeep: "酒吧老板",
    Lumberjack: "伐木工",
    Jeweler: "珠宝商",
    Architect: "建筑师",
};



/**
 * 用途：确保本模组 NPC 与酒吧老板的存档状态存在。
 * 职责：补齐两个布尔标记与依赖模组共用的性别表。
 * 参数：无。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 V.tr_tavern_intro、V.tr_tavern_contract 与 V.options.terraGender。
 * 前提：无。
 * 风险：无。
 */
function trNpcEnsure() {
    trEnsureFields(V, [
        ["tr_tavern_intro", "bool", false],
        ["tr_tavern_contract", "bool", false],
    ]);

    // 与依赖 mod 共用同一张性别表；已有键（例如 Angler）保持原值。
    if (!trIsPlainObject(V.options)) V.options = {};
    if (!trIsPlainObject(V.options.terraGender)) V.options.terraGender = {};
    for (const npcKey of Object.keys(setup.trNpcGender)) {
        if (!["m", "f"].includes(V.options.terraGender[npcKey])) V.options.terraGender[npcKey] = "m";
    }
}
window.trNpcEnsure = trNpcEnsure;

// 注册酒吧内的三处挂载：老板入口、酒吧入口、条件不足的提示。
maplebirch.define("mod.tavernkeep", {
    dependencies: [],
    // 在酒吧页面插入老板的入口卡片。
    Init() {


        // 条件不足的文案由 trMeetHint 在 twee 侧拼出。

        // 与依赖 mod 的 terraOptions 同一接法，把性别开关挂到 Options 面板。
        maplebirch.tool.addTo("Options", "trNpcOptions");
    },
});
