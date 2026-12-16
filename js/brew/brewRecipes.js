// 两张配方表：常备酒使用镇上可购原料，林地表使用林地树种产物。
// 条目字段为 id、name、cn_name、ings（原料到用量的映射）、icon、des。
// id 后缀统一为 _fruitwine；改 id 需同时改 icon、图标.js 的白名单与 boot.json。
// 定价不在表内，只记录用量，价格由 酿酒价格表.js 按原料折价乘以 costMarkup 计算。
setup.trBrewRecipes = [
    {
        id: "apple_fruitwine",
        name: "apple_fruitwine",
        cn_name: "苹果果酒",
        ings: { apple: 12 },
        icon: "brew-apple-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "blackberry_fruitwine",
        name: "blackberry_fruitwine",
        cn_name: "黑莓果酒",
        ings: { blackberry: 30 },
        icon: "brew-blackberry-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "pear_fruitwine",
        name: "pear_fruitwine",
        cn_name: "梨子果酒",
        ings: { pear: 12 },
        icon: "brew-pear-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "strawberry_fruitwine",
        name: "strawberry_fruitwine",
        cn_name: "草莓果酒",
        ings: { strawberry: 12 },
        icon: "brew-strawberry-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "blood_lemon_fruitwine",
        name: "blood_lemon_fruitwine",
        cn_name: "血柠果酒",
        ings: { blood_lemon: 8 },
        icon: "brew-blood-lemon-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "orange_fruitwine",
        name: "orange_fruitwine",
        cn_name: "橙子果酒",
        ings: { orange: 8 },
        icon: "brew-orange-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "date_fruitwine",
        name: "date_fruitwine",
        cn_name: "椰枣果酒",
        ings: { date: 10 },
        icon: "brew-date-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "lime_fruitwine",
        name: "lime_fruitwine",
        cn_name: "青柠果酒",
        ings: { lime: 6, sugar: 8 },
        icon: "brew-lime-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "wheat_ale",
        name: "wheat_ale",
        cn_name: "小麦艾尔酒",
        ings: { wheat: 12 },
        icon: "white_wine",
        des: "请适度饮酒"
    },
    {
        id: "oat_stout",
        name: "oat_stout",
        cn_name: "燕麦世涛",
        ings: { oats: 6, sugar: 12 },
        icon: "white_wine",
        des: "请适度饮酒"
    },
    {
        id: "honey_mead",
        name: "honey_mead",
        cn_name: "蜂蜜酒",
        ings: { honey: 60, lemon: 6 },
        icon: "honey",
        des: "请适度饮酒"
    },
    {
        id: "potato_spirit",
        name: "potato_spirit",
        cn_name: "马铃薯烈酒",
        ings: { potato: 10, sugar: 6 },
        icon: "wolfbrew",
        des: "请适度饮酒"
    },
    {
        id: "rice_ale",
        name: "rice_ale",
        cn_name: "米艾尔",
        ings: { rice: 12 },
        icon: "white_wine",
        des: "请适度饮酒"
    },
];

setup.trBrewForestRecipes = [
    {
        id: "grapefruit_fruitwine",
        name: "grapefruit_fruitwine",
        cn_name: "葡萄柚果酒",
        ings: { grapefruit: 10 },
        icon: "brew-grapefruit-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "apricot_fruitwine",
        name: "apricot_fruitwine",
        cn_name: "杏子果酒",
        ings: { apricot: 10 },
        icon: "brew-apricot-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "coconut_fruitwine",
        name: "coconut_fruitwine",
        cn_name: "椰子果酒",
        ings: { coconut: 6, sugar: 8 },
        icon: "brew-coconut-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "pineapple_fruitwine",
        name: "pineapple_fruitwine",
        cn_name: "菠萝果酒",
        ings: { pineapple: 6 },
        icon: "brew-pineapple-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "mango_fruitwine",
        name: "mango_fruitwine",
        cn_name: "芒果果酒",
        ings: { mango: 6 },
        icon: "brew-mango-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "elderberry_fruitwine",
        name: "elderberry_fruitwine",
        cn_name: "接骨木果酒",
        ings: { elderberry: 6 },
        icon: "brew-elderberry-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "blackcurrant_fruitwine",
        name: "blackcurrant_fruitwine",
        cn_name: "黑醋栗果酒",
        ings: { blackcurrant: 6, sugar: 6 },
        icon: "brew-blackcurrant-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "blood_orange_fruitwine",
        name: "blood_orange_fruitwine",
        cn_name: "血橙果酒",
        ings: { blood_orange: 6 },
        icon: "brew-blood-orange-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "rambutan_fruitwine",
        name: "rambutan_fruitwine",
        cn_name: "红毛丹果酒",
        ings: { rambutan: 6 },
        icon: "brew-rambutan-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "dragonfruit_fruitwine",
        name: "dragonfruit_fruitwine",
        cn_name: "火龙果果酒",
        ings: { dragonfruit: 4, lemon: 2 },
        icon: "brew-dragonfruit-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "starfruit_fruitwine",
        name: "starfruit_fruitwine",
        cn_name: "杨桃果酒",
        ings: { starfruit: 6 },
        icon: "brew-starfruit-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "pomegranate_fruitwine",
        name: "pomegranate_fruitwine",
        cn_name: "石榴果酒",
        ings: { pomegranate: 6, wheat: 4 },
        icon: "brew-pomegranate-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "glowshroom_liqueur",
        name: "glowshroom_liqueur",
        cn_name: "发光蘑菇药酒",
        ings: { glowshroom: 5 },
        icon: "ghostbrew",
        des: "请适度饮酒"
    },
    {
        id: "peach_fruitwine",
        name: "peach_fruitwine",
        cn_name: "桃子果酒",
        ings: { peach: 10 },
        icon: "brew-peach-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "banana_fruitwine",
        name: "banana_fruitwine",
        cn_name: "香蕉果酒",
        ings: { banana: 8, sugar: 6 },
        icon: "brew-banana-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "cherry_fruitwine",
        name: "cherry_fruitwine",
        cn_name: "樱桃果酒",
        ings: { cherry: 10 },
        icon: "brew-cherry-fruitwine",
        des: "请适度饮酒"
    },
    {
        id: "plum_fruitwine",
        name: "plum_fruitwine",
        cn_name: "李子果酒",
        ings: { plum: 10 },
        icon: "brew-plum-fruitwine",
        des: "请适度饮酒"
    },
];
