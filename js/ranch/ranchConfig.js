// 牧场、建筑师与动物采购的静态表。
// 建筑等级、动物价格、成熟期和产物都在这里；运行状态统一放在 V.tr_ranch。

setup.trRanch = {
    PRODUCT_CAP: 999,
    FEATHER_CHANCE: 0.35,
    MACHINE_PRICE: 150000,
    MACHINE_DEVIANCY: 55,
    WOOD_MARKUP: 2,

    MATERIALS: [
        { id: "stone", cn_name: "石头", unit: "块", icon: "img/items/ranch/stone.png" },
        { id: "sand", cn_name: "沙子", unit: "块", icon: "img/items/ranch/sand.png" },
        { id: "clay", cn_name: "黏土", unit: "块", icon: "img/items/ranch/clay.png" },
        { id: "marble", cn_name: "大理石", unit: "块", icon: "img/items/ranch/marble.png" },
        { id: "granite", cn_name: "花岗岩", unit: "块", icon: "img/items/ranch/granite.png" },
        { id: "obsidian", cn_name: "黑曜石", unit: "块", icon: "img/items/ranch/obsidian.png" },
    ],

    BUILDINGS: {
        coop: {
            cn_name: "鸡舍",
            kind: "poultry",
            levels: [
                { level: 1, name: "鸡舍", capacity: 4, wood: 300, stone: 100, money: 400000, days: 3 },
                { level: 2, name: "大鸡舍", capacity: 8, wood: 400, stone: 150, money: 600000, days: 2 },
                { level: 3, name: "高级鸡舍", capacity: 12, wood: 500, stone: 200, money: 750000, days: 2 },
            ],
        },
        barn: {
            cn_name: "畜棚",
            kind: "livestock",
            levels: [
                { level: 1, name: "畜棚", capacity: 4, wood: 350, stone: 150, money: 600000, days: 3 },
                { level: 2, name: "大畜棚", capacity: 8, wood: 450, stone: 200, money: 750000, days: 2 },
                { level: 3, name: "高级畜棚", capacity: 12, wood: 550, stone: 300, money: 800000, days: 2 },
            ],
        },
    },

    ANIMALS: {
        chicken: {
            id: "chicken", cn_name: "鸡", kind: "poultry", price: 8000, matureDays: 3,
            product: "chicken_egg", des: "小鸡长大后每天下一枚鸡蛋。",
        },
        duck: {
            id: "duck", cn_name: "鸭", kind: "poultry", price: 12000, matureDays: 5,
            product: "bird_egg", featherChance: 0.35, des: "鸭子每天下一枚鸟蛋，偶尔还会掉下三根羽毛。",
        },
        cow: {
            id: "cow", cn_name: "奶牛", kind: "livestock", price: 15000, matureDays: 5,
            product: "bottle_of_milk", des: "奶牛每天产出一瓶牛奶。",
        },
        pig: {
            id: "pig", cn_name: "家猪", kind: "livestock", price: 16000, matureDays: 10,
            product: "truffle", des: "家猪长大后每天拱出一颗松露。",
        },
    },

    PRODUCTS: {
        chicken_egg: { cn_name: "鸡蛋", unit: "个", lewd: false },
        bird_egg: { cn_name: "鸟蛋", unit: "个", lewd: false },
        feathers: { cn_name: "羽毛", unit: "根", lewd: false, special: "feathers" },
        bottle_of_milk: { cn_name: "瓶装牛奶", unit: "瓶", lewd: false },
        bottle_of_semen: { cn_name: "瓶装精液", unit: "瓶", lewd: true },
        bottle_of_breast_milk: { cn_name: "瓶装母乳", unit: "瓶", lewd: true },
        truffle: { cn_name: "松露", unit: "颗", lewd: false },
    },
};

// 建筑师材料商店。建筑材料按块卖，木料按伐木工棚价的倍率卖。
(function () {
    if (!setup.trTrades) setup.trTrades = {};

    setup.trTrades.architect = {
        list: () => trArchitectMaterialRows(),
        missing: "architect.noItem",
        price: entry => entry.price,
        cat: entry => entry.cat,
        itemId: entry => entry.id,
        codes: {
            poor: "smelt.poor",
            ask: "smelt.ask",
            bought: "smelt.bought",
            noStock: "smelt.noStock",
            sold: "smelt.sold",
        },
        desBuy: entry => entry.des,
    };
})();

/**
 * 用途：生成建筑师材料商店的货架条目。
 * 职责：只按现有木料价与固定石头价拼表，不检查库存与金钱。
 * 参数：无。
 * 返回：建筑材料与各木料条目数组，条目带 cat、id、price、unit、icon。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestShop 与 setup.trRanch 已加载。
 * 风险：森林货架以后若调整木料价格，这里会随基础价同步变化。
 */
function trArchitectMaterialRows() {
    const rows = setup.trRanch.MATERIALS.map(material => ({
        id: material.id,
        cn_name: material.cn_name,
        unit: material.unit,
        cat: "stone",
        icon: material.icon,
        price: 100,
        des: "运来的粗料，按块卖。",
    }));

    for (const woodRow of setup.trForestShop) {
        if (woodRow.kind !== "wood") continue;
        const woodConfig = setup.trForestGoods[woodRow.id];
        rows.push({
            id: woodRow.id,
            cn_name: woodRow.cn_name,
            unit: "段",
            cat: "goods",
            icon: woodConfig ? woodRow.icon || woodRow.id : woodRow.id,
            price: woodRow.price * setup.trRanch.WOOD_MARKUP,
            des: "按伐木工棚价的两倍卖；任何木料都可以用来搭鸡舍或畜棚。",
        });
    }
    return rows;
}
window.trArchitectMaterialRows = trArchitectMaterialRows;
