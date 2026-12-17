// 牧场、建筑师与动物采购在原版地点上的挂载点。
// 卡片只负责给出入口，建筑、商店与动物页面在各自 Twee 中。

maplebirch.define("mod.ranch", {
    dependencies: [],
    Init() {
        trRanchEnsure();
        if (typeof trNpcEnsure === "function") trNpcEnsure();



    },
});
