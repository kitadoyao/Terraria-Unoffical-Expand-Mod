// 冶炼的静态表：熔炉价、矿石的买卖差额、八种金属锭与各自的配方。
// 矿石的牌价不在本表重复，取 矿场配置.js 的 trMineOre 与 trMineSmuggle 两张表，按 id 并进来。

// 冶炼厂对矿石的两档价：收进来按矿场牌价，卖出去加价五成。
// 卖价高于牌价，三条矿加一块煤的成本就压过一枚锭的市价，买矿再熔不划算。
setup.trSmelt = {
    furnacePrice: 5000,
    oreBuyRate: 1,
    oreSellRate: 1.5,
};

// 冶炼厂经手的矿石。矿石全部只收不卖，货架上只有金属锭。
setup.trSmeltOre = {
    LIST: [
        { id: "coal", buyable: false },
        { id: "copper", buyable: false },
        { id: "tin", buyable: false },
        { id: "iron", buyable: false },
        { id: "lead", buyable: false },
        { id: "silver", buyable: false },
        { id: "tungsten", buyable: false },
        { id: "gold", buyable: false },
        { id: "platinum", buyable: false },
    ],
};

// 熔炉与地狱熔炉都能把木材烧成煤，两处走同一条动作。
// woodPerCoal 是每块煤要的木料段数，段数从手上各树种木料里按配置顺序扣，不区分树种。
setup.trSmeltCoal = {
    woodPerCoal: 10,
};

// 八种金属锭。price 为便士，买卖同价；unit 是计量单位；sellable 全部为真。
// oreCount 是熔一锭要的矿石块数，coalCount 是同时烧掉的煤。
setup.trIngot = {
    LIST: [
        { id: "copper", cn_name: "铜锭", unit: "锭", price: 150, oreId: "copper", oreCount: 3, coalCount: 1, sellable: true, icon: "img/items/mine/ingots/copper-ingot.png" },
        { id: "tin", cn_name: "锡锭", unit: "锭", price: 225, oreId: "tin", oreCount: 3, coalCount: 1, sellable: true, icon: "img/items/mine/ingots/tin-ingot.png" },
        { id: "iron", cn_name: "铁锭", unit: "锭", price: 300, oreId: "iron", oreCount: 3, coalCount: 1, sellable: true, icon: "img/items/mine/ingots/iron-ingot.png" },
        { id: "lead", cn_name: "铅锭", unit: "锭", price: 450, oreId: "lead", oreCount: 3, coalCount: 1, sellable: true, icon: "img/items/mine/ingots/lead-ingot.png" },
        { id: "silver", cn_name: "银锭", unit: "锭", price: 600, oreId: "silver", oreCount: 4, coalCount: 1, sellable: true, icon: "img/items/mine/ingots/silver-ingot.png" },
        { id: "tungsten", cn_name: "钨锭", unit: "锭", price: 900, oreId: "tungsten", oreCount: 4, coalCount: 1, sellable: true, icon: "img/items/mine/ingots/tungsten-ingot.png" },
        { id: "gold", cn_name: "金锭", unit: "锭", price: 1200, oreId: "gold", oreCount: 4, coalCount: 1, sellable: true, icon: "img/items/mine/ingots/gold-ingot.png" },
        { id: "platinum", cn_name: "铂金锭", unit: "锭", price: 1800, oreId: "platinum", oreCount: 4, coalCount: 1, sellable: true, icon: "img/items/mine/ingots/platinum-ingot.png" },
    ],
};
