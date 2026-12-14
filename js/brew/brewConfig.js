// 每批瓶数、初始酒桶数、酒桶上限、箍桶木料段数、销量目标、统一发酵天数。
// 陈酿额外增加的天数在 setup.trBrewCask 中。
setup.trBrew = {
    bottlesPerBatch: 10,
    startingKegs: 2,
    maxKegs: 12,
    kegWood: 4,
    soldTarget: 1000,
        fermentDays: 7,
};

// 定价只有一条口径：每瓶分摊成本 × costMarkup 得零售价，不看原料贵贱，不分品级。
// wholesale 是采购部收购的折价，directSale 是吧台自售的折价。
setup.trBrewPricing = {
    costMarkup: 3,
    wholesale: 0.60,
    directSale: 0.85,
};

setup.trBrewCaskMax = 4;

// 行情系数。每项是满值时的加成比例，实际按 V 中的数值除以 setup.trCore.CAPS 折算。
// retail 影响零售价，buy 影响采购部收购价，cap 影响单日收购瓶数。capBase 是额度基数，
// capMin 与 capMax 是额度的上下限，retailMax 与 buyMax 是两个系数的上限。
setup.trBrewMarket = {
    capBase: 12,
    capMin: 6,
    capMax: 90,
    retailMax: 1.50,
    buyMax: 1.35,
    retail: {
        fameBusiness: 0.12,
        fameGood: 0.06,
        tending: 0.08,
        science: 0.06,
        traitGreenthumb: 0.05,
        traitPlantlover: 0.03,
        traitNerd: 0.02,
        featMerchant: 0.04,
        featPrideOfFarm: 0.03,
    },
    buy: {
        alexLove: 0.10,
        beauty: 0.06,
        fameSocial: 0.08,
        housekeeping: 0.04,
        featSocialButterfly: 0.03,
    },
    cap: {
        fameBusiness: 18,
        fameSocial: 12,
        fameScrap: 6,
        farmStage: 12,
        plots: 10,
        physique: 8,
        alexLove: 6,
        featFarmer: 4,
    },
};

// cost 是单件原料的折价，单位为便士，酿酒、腌菜与赠礼池共用此表。
// source 仅用于界面分组，不参与计算。
setup.trBrewIngredients = {
    wheat: { 
        name: "wheat",
        cn_name: "小麦",     
        source: "作物",   
        cost: 40 
    },
    blackberry: { 
        name: "blackberry",
        cn_name: "黑莓",     
        source: "作物",   
        cost: 7 
    },
    potato: { 
        name: "potato",
        cn_name: "马铃薯",   
        source: "作物",   
        cost: 50 
    },
    cabbage: { 
        name: "cabbage",
        cn_name: "圆白菜",   
        source: "作物",   
        cost: 90 
    },
    turnip: { 
        name: "turnip",
        cn_name: "萝卜",     
        source: "作物",   
        cost: 130 
    },
    broccoli: { 
        name: "broccoli",
        cn_name: "西兰花",   
        source: "作物",   
        cost: 100 
    },
    tomato: { 
        name: "tomato",
        cn_name: "番茄",     
        source: "作物",   
        cost: 70 
    },
    chilli_pepper: { 
        name: "chilli_pepper",
        cn_name: "辣椒",     
        source: "作物",   
        cost: 80 
    },
    pepper: { 
        name: "pepper",
        cn_name: "甜椒",     
        source: "作物",   
        cost: 100 
    },
    cherry: { 
        name: "cherry",
        cn_name: "樱桃",     
        source: "作物",   
        cost: 20 
    },
    orange: { 
        name: "orange",
        cn_name: "橙子",     
        source: "作物",   
        cost: 300 
    },
    apple: { 
        name: "apple",
        cn_name: "苹果",     
        source: "作物",   
        cost: 50 
    },
    date: { 
        name: "date",
        cn_name: "椰枣",     
        source: "作物",   
        cost: 50 
    },
    rice: { 
        name: "rice",
        cn_name: "稻米",     
        source: "作物",   
        cost: 50 
    },
    peach: { 
        name: "peach",
        cn_name: "桃子",     
        source: "作物",   
        cost: 65 
    },
    banana: { 
        name: "banana",
        cn_name: "香蕉",     
        source: "作物",   
        cost: 100 
    },
    pear: { 
        name: "pear",
        cn_name: "梨",       
        source: "作物",   
        cost: 80 
    },
    plum: { 
        name: "plum",
        cn_name: "李子",     
        source: "作物",   
        cost: 80 
    },
    lemon: { 
        name: "lemon",
        cn_name: "柠檬",     
        source: "作物",   
        cost: 120 
    },
    strawberry: { 
        name: "strawberry",
        cn_name: "草莓",     
        source: "作物",   
        cost: 180 
    },
    lime: { 
        name: "lime",
        cn_name: "青柠",     
        source: "作物",   
        cost: 250 
    },
    lotus: { 
        name: "lotus",
        cn_name: "莲花",     
        source: "作物",   
        cost: 300 
    },
    red_rose: { 
        name: "red_rose",
        cn_name: "红玫瑰",   
        source: "作物",   
        cost: 350 
    },
    blood_lemon: { 
        name: "blood_lemon",
        cn_name: "血柠",     
        source: "作物",   
        cost: 400 
    },
    orchid: { 
        name: "orchid",
        cn_name: "兰花",     
        source: "作物",   
        cost: 500 
    },
    strange_flower: { 
        name: "strange_flower",
        cn_name: "奇异花",   
        source: "作物",   
        cost: 400 
    },
    pink_rose: { 
        name: "pink_rose",
        cn_name: "粉玫瑰",   
        source: "作物",   
        cost: 400 
    },
    mushroom: { 
        name: "mushroom",
        cn_name: "蘑菇",     
        source: "采集品", 
        cost: 100 
    },
    ghostshroom: { 
        name: "ghostshroom",
        cn_name: "幽灵菇",     
        source: "采集品", 
        cost: 200 
    },
    wolfshroom: { 
        name: "wolfshroom",
        cn_name: "狼菇",     
        source: "采集品", 
        cost: 300 
    },
    truffle: { 
        name: "truffle",
        cn_name: "松露",     
        source: "采集品", 
        cost: 800 
    },
    wild_honeycomb: { 
        name: "wild_honeycomb",
        cn_name: "野生蜂巢", 
        source: "采集品", 
        cost: 12000 
    },
    sugar: { 
        name: "sugar",
        cn_name: "糖",       
        source: "采购品", 
        cost: 5 
    },
    salt: { 
        name: "salt",
        cn_name: "盐",       
        source: "采购品", 
        cost: 5 
    },
    flour: { 
        name: "flour",
        cn_name: "面粉",     
        source: "采购品", 
        cost: 10 
    },
    honey: { 
        name: "honey",
        cn_name: "蜂蜜",     
        source: "采购品", 
        cost: 10 
    },
    oats: { 
        name: "oats",
        cn_name: "燕麦",     
        source: "采购品", 
        cost: 100 
    },
    bottle_of_milk: { 
        name: "bottle_of_milk",
        cn_name: "瓶装牛奶", 
        source: "采购品", 
        cost: 100 
    },
    cocoa_powder: { 
        name: "cocoa_powder",
        cn_name: "可可粉",   
        source: "采购品", 
        cost: 200 
    },
    red_wine: { 
        name: "red_wine",
        cn_name: "红葡萄酒", 
        source: "采购品", 
        cost: 600 
    },
    white_wine: { 
        name: "white_wine",
        cn_name: "白葡萄酒", 
        source: "采购品", 
        cost: 600 
    },
};

// 林地树种产物单独成表。这些原料只在解锁对应树种后可得，不与作物混在同一张表里。
setup.trBrewForestIngredients = {
    grapefruit: { 
        name: "grapefruit",
        cn_name: "葡萄柚",   
        source: "林地", 
        cost: 150 
    },
    apricot: { 
        name: "apricot",
        cn_name: "杏",       
        source: "林地", 
        cost: 90 
    },
    coconut: { 
        name: "coconut",
        cn_name: "椰子",     
        source: "林地", 
        cost: 140 
    },
    pineapple: { 
        name: "pineapple",
        cn_name: "菠萝",     
        source: "林地", 
        cost: 180 
    },
    mango: { 
        name: "mango",
        cn_name: "芒果",     
        source: "林地", 
        cost: 200 
    },
    grape: { 
        name: "grape",
        cn_name: "葡萄",     
        source: "林地", 
        cost: 160 
    },
    elderberry: { 
        name: "elderberry",
        cn_name: "接骨木果", 
        source: "林地", 
        cost: 320 
    },
    blackcurrant: { 
        name: "blackcurrant",
        cn_name: "黑醋栗",   
        source: "林地", 
        cost: 260 
    },
    blood_orange: { 
        name: "blood_orange",
        cn_name: "血橙",     
        source: "林地", 
        cost: 420 
    },
    rambutan: { 
        name: "rambutan",
        cn_name: "红毛丹",   
        source: "林地", 
        cost: 500 
    },
    dragonfruit: { 
        name: "dragonfruit",
        cn_name: "火龙果",   
        source: "林地", 
        cost: 520 
    },
    starfruit: { 
        name: "starfruit",
        cn_name: "杨桃",     
        source: "林地", 
        cost: 480 
    },
    pomegranate: { 
        name: "pomegranate",
        cn_name: "石榴",     
        source: "林地", 
        cost: 400 
    },
    glowshroom: { 
        name: "glowshroom",
        cn_name: "发光蘑菇", 
        source: "林地", 
        cost: 600 
    },
};

// need 是箍一只陈酿桶的木料段数，bonus 乘在零售价上，extraDays 加在 fermentDays 上。
setup.trBrewCask = { need: 3, bonus: 1.25, extraDays: 3 };
