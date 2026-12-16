// 本模组 NPC 的性别与代词入口：对齐依赖 mod 的 options.terraGender + $terraNPC + <<terraPronoun>>。
// 见面与条件文案在 twee；本文件迁移旧档标记、登记 NPC 表并注册原版地点的挂载点。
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
 * 用途：把旧档的酒吧老板标记迁到两个顶层布尔字段。
 * 职责：仅在顶层字段不是布尔值时迁移一次，不负责其余旧档字段。
 * 参数：无。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 V.tr_npc、V.tr_tavern_intro、V.tr_tavern_contract 与 V.options.terraGender。
 * 前提：无。
 * 风险：迁移只在首次调用生效，之后旧字段的变化不同步到顶层字段。
 */
function trNpcEnsure() {
    if (!trIsPlainObject(V.tr_npc)) V.tr_npc = {};
    const npc = V.tr_npc;
    for (const npcKey of Object.keys(setup.trNpcGender)) {
        if (!trIsPlainObject(npc[npcKey])) npc[npcKey] = {};
    }

    const keeper = npc.Tavernkeep;
    trEnsureFields(V, [
        ["tr_tavern_intro", "bool", keeper.meet === true],
        ["tr_tavern_contract", "bool", keeper.contract === true],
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
        maplebirch.dynamic.regStateEvent("append", "tr:tavernEntry", {
            output: "trTavernEntry",
            cond: () => true,
            extra: { passage: ["Pub"] },
        });

        maplebirch.dynamic.regStateEvent("append", "tr:pubEntry", {
            output: "trBrewPubEntry",
            cond: () => true,
            extra: { passage: ["Pub"] },
        });

        // 条件不足的文案由 trMeetHint 在 twee 侧拼出。
        maplebirch.dynamic.regStateEvent("append", "tr:meetHint", {
            output: "trMeetHint",
            cond: () => {
                trNpcEnsure();
                return V.tr_tavern_intro !== true;
            },
            extra: { passage: ["Pub"] },
        });

        // 与依赖 mod 的 terraOptions 同一接法，把性别开关挂到 Options 面板。
        if (maplebirch.tool && typeof maplebirch.tool.addTo === "function") {
            maplebirch.tool.addTo("Options", "trNpcOptions");
        }
    },
});
