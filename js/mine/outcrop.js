// 荒原裸露矿藏。只在荒原搜索动作中出现，按荒原深度和矿石类型掷正态分布数量。
setup.trOutcrop = {
    CHANCE: 0.3,
    REGIONS: {
        edge: { cn_name: "荒原边缘", maxMoor: 20 },
        middle: { cn_name: "荒原中部", minMoor: 21, maxMoor: 50 },
        deep: { cn_name: "荒原深处", minMoor: 51 },
    },
    ORES: [
        {
            id: "copper",
            cn_name: "铜矿石",
            stats: {
                edge: { min: 3, max: 24, mean: 9.2, sd: 4.5 },
                middle: { min: 3, max: 43, mean: 13.3, sd: 7.2 },
                deep: { min: 5, max: 72, mean: 24.7, sd: 11.0 },
            },
        },
        {
            id: "tin",
            cn_name: "锡矿石",
            stats: {
                edge: { min: 3, max: 24, mean: 9.2, sd: 4.5 },
                middle: { min: 3, max: 43, mean: 13.3, sd: 7.2 },
                deep: { min: 5, max: 72, mean: 24.7, sd: 11.0 },
            },
        },
        {
            id: "iron",
            cn_name: "铁矿石",
            stats: {
                edge: { min: 3, max: 36, mean: 11.6, sd: 6.4 },
                middle: { min: 3, max: 26, mean: 9.6, sd: 4.6 },
                deep: { min: 5, max: 72, mean: 24.7, sd: 11.0 },
            },
        },
        {
            id: "lead",
            cn_name: "铅矿石",
            stats: {
                edge: { min: 3, max: 36, mean: 11.6, sd: 6.4 },
                middle: { min: 3, max: 26, mean: 9.6, sd: 4.6 },
                deep: { min: 5, max: 72, mean: 24.7, sd: 11.0 },
            },
        },
        {
            id: "silver",
            cn_name: "银矿石",
            stats: {
                middle: { min: 3, max: 26, mean: 9.6, sd: 4.6 },
                deep: { min: 5, max: 72, mean: 24.7, sd: 11.0 },
            },
        },
        {
            id: "tungsten",
            cn_name: "钨矿石",
            stats: {
                middle: { min: 3, max: 26, mean: 9.6, sd: 4.6 },
                deep: { min: 5, max: 72, mean: 24.7, sd: 11.0 },
            },
        },
        {
            id: "gold",
            cn_name: "金矿石",
            stats: {
                deep: { min: 5, max: 58, mean: 20.8, sd: 8.3 },
            },
        },
        {
            id: "platinum",
            cn_name: "铂金矿石",
            stats: {
                deep: { min: 5, max: 58, mean: 20.8, sd: 8.3 },
            },
        },
    ],
};

function trOutcropIsSearchMove(move) {
    return ["quick_search", "normal_search", "careful_search", "fly_search"].includes(move);
}

function trOutcropRegion() {
    const moor = trNum(V.moor, 0);
    if (moor <= 20) return "edge";
    if (moor <= 50) return "middle";
    return "deep";
}

function trOutcropCurrent() {
    const current = V.tr_outcrop;
    if (!trIsPlainObject(current)) return null;
    if (!current.oreId || trNum(current.remaining, 0) <= 0) {
        V.tr_outcrop = null;
        return null;
    }
    return current;
}

function trOutcropGateCond() {
    return trOutcropIsSearchMove(V.moormove) || !!trOutcropCurrent();
}

function trOutcropSample(stat) {
    const u = Math.max(Number.EPSILON, Math.random());
    const v = Math.random();
    const normal = stat.mean + stat.sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    return Math.max(stat.min, Math.min(stat.max, Math.floor(normal)));
}

function trOutcropMaybeSpawn() {
    const current = trOutcropCurrent();
    if (current) return current;
    if (!trOutcropIsSearchMove(V.moormove)) return null;
    if (Math.random() >= setup.trOutcrop.CHANCE) return null;

    const region = trOutcropRegion();
    const eligible = setup.trOutcrop.ORES.filter(ore => ore.stats[region]);
    if (!eligible.length) return null;

    const ore = eligible[Math.floor(Math.random() * eligible.length)];
    const source = setup.trMineOre.LIST.find(entry => entry.id === ore.id);
    const qty = trOutcropSample(ore.stats[region]);
    V.tr_outcrop = {
        oreId: ore.id,
        cn_name: ore.cn_name,
        icon: source ? source.icon : "",
        region,
        remaining: qty,
        total: qty,
        day: trToday(),
    };
    return V.tr_outcrop;
}

function trOutcropMine() {
    const current = trOutcropCurrent();
    if (!current) return trSetActionResult("outcrop.none");
    if (trPickaxeCount() <= 0) return trSetActionResult("outcrop.noPick");

    const count = trNum(current.remaining, 0);
    trStockAdd("ore", current.oreId, count);
    V.tr_outcrop = null;
    return trSetActionResult("outcrop.mined", {
        cn_name: current.cn_name,
        count,
        unit: "块",
    });
}
window.trOutcropIsSearchMove = trOutcropIsSearchMove;
window.trOutcropRegion = trOutcropRegion;
window.trOutcropCurrent = trOutcropCurrent;
window.trOutcropGateCond = trOutcropGateCond;
window.trOutcropMaybeSpawn = trOutcropMaybeSpawn;
window.trOutcropMine = trOutcropMine;

maplebirch.define("mod.outcrop", {
    dependencies: [],
    Init() {
        maplebirch.dynamic.regStateEvent("gate", "tr:outcropMoor", {
            output: "trMoorOutcrop",
            cond: () => trOutcropGateCond(),
            priority: 10,
            extra: { passage: ["Moor"] },
        });
    },
});
