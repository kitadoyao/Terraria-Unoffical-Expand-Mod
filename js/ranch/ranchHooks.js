// 牧场、建筑师与动物采购在原版地点上的挂载点。
// 卡片只负责给出入口，建筑、商店与动物页面在各自 Twee 中。

maplebirch.define("mod.ranch", {
    dependencies: [],
    Init() {
        trRanchEnsure();
        if (typeof trNpcEnsure === "function") trNpcEnsure();

        maplebirch.dynamic.regStateEvent("append", "tr:ranchOrphanageEntry", {
            output: "trRanchOrphanageEntry",
            cond: () => true,
            extra: { passage: ["Orphanage"] },
        });

        maplebirch.dynamic.regStateEvent("append", "tr:ranchArchitectEntry", {
            output: "trArchitectEntry",
            cond: () => true,
            extra: { passage: ["Barb Street"] },
        });

        maplebirch.dynamic.regStateEvent("append", "tr:ranchRidingEntry", {
            output: "trRanchRidingEntry",
            cond: () => {
                if (Time.dayState === "night") return false;
                if (Time.hour === V.closinghour) return false;
                if (!Array.isArray(V.remySeen) || !V.remySeen.includes("riding_school")) return false;
                return true;
            },
            extra: { passage: ["Riding School"] },
        });
    },
});
