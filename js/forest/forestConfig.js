// 林地的静态表：租约、产量、三块地、九种树、物产与货架。
// 树表驱动货架、种植上限、收取判定与图标，增加树种时改动集中在树表这一段。
setup.trForestLease = {
    years: 999,
    treesPerHectare: 250,
};

// 产量口径：期望 = 树数 × basePerTree × 树种的 rate，再按 batchTrees 一捆掷随机，
// pickSpread 是每捆的上下浮动比例。acornPerTree 出橡果率，maxWeeks 是界石上最多压几周的产出，
// floodedFruitFactor 是汛期果实打折。木料改由砍伐取得，不进周产出。
setup.trForestYield = {
    basePerTree: 12,
    pickSpread: 1,
    batchTrees: 6,

    acornPerTree: 0.25,

    maxWeeks: 4,
    floodedFruitFactor: 0.5,
};

setup.trForestPlantMax = 20;

// 砍伐口径：栽种日满 waitDays 天后可砍，收取 woodMin 到 woodMax 段对应木材。
// 斧头只决定手上有没有砍伐工具，八种斧头的出材区间相同。
setup.trForestChop = {
    waitDays: 7,
    woodMin: 80,
    woodMax: 100,
};

setup.trForestAxes = [
    { id: "copper_axe", name: "copper_axe", cn_name: "铜斧", price: 80, icon: "axe_copper", des: "铜箍斧头，砍法与其他斧头一样。" },
    { id: "tin_axe", name: "tin_axe", cn_name: "锡斧", price: 120, icon: "axe_tin", des: "锡刃发白，出材不因斧头变色。" },
    { id: "iron_axe", name: "iron_axe", cn_name: "铁斧", price: 320, icon: "axe_iron", des: "铁头沉手，砍出来的木料按树种计算。" },
    { id: "lead_axe", name: "lead_axe", cn_name: "铅斧", price: 480, icon: "axe_lead", des: "铅斧软，外观厚重，产量不增加。" },
    { id: "silver_axe", name: "silver_axe", cn_name: "银斧", price: 800, icon: "axe_silver", des: "银斧亮，木料不会因此多出一段。" },
    { id: "tungsten_axe", name: "tungsten_axe", cn_name: "钨斧", price: 1200, icon: "axe_tungsten", ingotNeed: 8, des: "钨钢斧头，砍法与其他斧头一样。" },
    { id: "gold_axe", name: "gold_axe", cn_name: "金斧", price: 1600, icon: "axe_gold", des: "金斧好看，伐木的力气仍要自己出。" },
    { id: "platinum_axe", name: "platinum_axe", cn_name: "铂金斧", price: 2400, icon: "axe_platinum", ingotNeed: 8, des: "铂金斧刃，砍法与其他斧头一样。" },
];

// 三块地。plots 是树位上限，fruitRate 乘果实产量，premium 是一次付清的地块款，
// plantBonus 是种植上限的加成，floodSeasons 是果实减半的季节。
setup.trForestSites = [
    {
        id: "road",
        name: "road",
        cn_name: "旧林道边",
        plots: 30,
        premium: 55000,
        fruitRate: 0.85,
        plantBonus: 0,
        floodSeasons: [],
        des: "接既有运材道路，车马可直达界址，砍下的木料运得出去；土层偏薄，果实结得少。",
    },
    {
        id: "creek",
        name: "creek",
        cn_name: "溪湾洼地",
        plots: 40,
        premium: 75000,
        fruitRate: 1.35,
        plantBonus: 0,
        floodSeasons: ["winter"],
        des: "水源与土层条件优，果实结得比别处都多；冬季溪水漫溢，本季果实减半。",
    },
    {
        id: "slope",
        name: "slope",
        cn_name: "背风缓坡",
        plots: 50,
        premium: 90000,
        fruitRate: 0.9,
        plantBonus: 20,
        floodSeasons: [],
        des: "坡度平缓、界石完整、地块连片，核准树位最多，界石以内补植空档加倍；距镇较远，果实运回时略有折损。",
    },
];

// 树种按收取窗口区分，不按季节。window 是判定用的键：
// day / night / blood（血月）/ rain / dusk（黄昏无雨）/ random（按日期哈希，一天一次）/ any；
// windowText 是同一件事给玩家看的说法。
// fruits 里的物产在本周产量内平摊；bare 为真的树不结橡果也不出木材，wood 为 null 时同样不出木材。
// unlock 是解锁条件的键（判定在 林地产出.js 的 unlockMet），unlockText 是给玩家看的说法。
setup.trForestTrees = [
    {
        id: "forest", name: "forest", cn_name: "森林树", sapling: "森林树苗", wood: "wood",
        fruits: ["apple", "apricot", "grapefruit", "lemon", "peach", "mushroom"],
        window: "day", rate: [0.053047, 0.054722],
        windowText: "白天",
        unlock: "always", unlockText: "",
        des: "在镇上四处都见得到的老林子树种，白天结实，木料什么活都能用。",
    },
    {
        id: "conifer", name: "conifer", cn_name: "针叶树", sapling: "针叶树苗", wood: "conifer",
        fruits: ["cherry", "plum"],
        window: "random", rate: [0.059821, 0.061580],
        windowText: "每日随机",
        unlock: "catacombs", unlockText: "走进老教堂地下的墓穴",
        des: "常绿耐寒，结果要碰运气，不是每天都有。",
    },
    {
        id: "palm", name: "palm", cn_name: "棕榈树", sapling: "棕榈树苗", wood: "palmwood",
        fruits: ["coconut", "banana"],
        window: "rain", rate: [0.066022, 0.068941],
        windowText: "雨天",
        unlock: "seaEnd", unlockText: "游到海的尽头",
        des: "海边的树种，只有下雨天才肯出水。",
    },
    {
        id: "redwood", name: "redwood", cn_name: "红木树", sapling: "红木树苗", wood: "redwood",
        fruits: ["mango", "pineapple", "grape", "wild_honeycomb", "truffle"],
        window: "night", rate: [0.066022, 0.068941],
        windowText: "夜晚",
        unlock: "farmPlots", unlockText: "农场扩到 5 块地",
        des: "树身高大，果实在夜里才摘得下来；枝杈间挂着蜂巢，得等蜂归巢才敢伸手。",
    },
    {
        id: "ebony", name: "ebony", cn_name: "乌木树", sapling: "乌木树苗", wood: "ebony",
        fruits: ["blackcurrant", "elderberry", "ghostshroom"],
        window: "blood", rate: [0.053509, 0.072569],
        windowText: "血月夜",
        unlock: "bloodMoon", unlockText: "在血月下走过一夜",
        des: "只在血月的夜里结实，木色黑沉。",
    },
    {
        id: "shadow", name: "shadow", cn_name: "暗影木树", sapling: "暗影木树苗", wood: "shadowwood",
        fruits: ["blood_orange", "rambutan", "wolfshroom"],
        window: "blood", rate: [0.053509, 0.072569],
        windowText: "血月夜",
        unlock: "bloodMoon", unlockText: "在血月下走过一夜",
        des: "与乌木树同期，枝叶在血月里才显出轮廓。",
    },
    {
        id: "pearl", name: "pearl", cn_name: "珍珠木树", sapling: "珍珠木树苗", wood: "pearlwood",
        fruits: ["dragonfruit", "starfruit"],
        window: "any", rate: [0.066022, 0.068941],
        windowText: "全天",
        unlock: "temple", unlockText: "加入神殿",
        des: "树干泛白，不分时辰都能收。",
    },
    {
        id: "ash", name: "ash", cn_name: "灰烬树", sapling: "灰烬树苗", wood: "ashwood",
        fruits: ["chilli_pepper", "pomegranate"],
        window: "dusk", rate: [0.053509, 0.072569],
        windowText: "黄昏且无雨",
        unlock: "smuggler", unlockText: "走到海盗隧道最深处",
        des: "只在黄昏、且没有下雨的时候结实。",
    },
    {
        id: "mushroom", name: "mushroom", cn_name: "蘑菇树", sapling: "蘑菇树苗", wood: null, bare: true,
        fruits: ["glowshroom"],
        window: "any", rate: [0.053509, 0.072569],
        windowText: "全天",
        unlock: "wolfCave", unlockText: "进过狼穴",
        des: "不出木材也不结橡果，只长发光蘑菇。",
    },
];

// 物产分类用于清单的分组标题，以及入库表的选择：kind 为 wood 的进木料表，其余进食材表
// （判定在 食材库存.js 的 isWoodItem）。
setup.trForestKinds = {
    fruit: { name: "fruit", cn_name: "果实" },
    nut: { name: "nut", cn_name: "坚果" },
    spice: { name: "spice", cn_name: "香辛料" },
    fungus: { name: "fungus", cn_name: "蘑菇" },
    wood: { name: "wood", cn_name: "木料" },
    special: { name: "special", cn_name: "特产" },
};

setup.trForestGoods = {
    acorn: { name: "acorn", cn_name: "橡果", kind: "nut"},
    apple: { name: "apple", cn_name: "苹果", kind: "fruit"},
    grapefruit: { name: "grapefruit", cn_name: "葡萄柚", kind: "fruit"},
    peach: { name: "peach", cn_name: "桃子", kind: "fruit"},
    apricot: { name: "apricot", cn_name: "杏", kind: "fruit"},
    lemon: { name: "lemon", cn_name: "柠檬", kind: "fruit"},
    wood: { name: "wood", cn_name: "常规木材", kind: "wood"},
    coconut: { name: "coconut", cn_name: "椰子", kind: "fruit"},
    banana: { name: "banana", cn_name: "香蕉", kind: "fruit"},
    pineapple: { name: "pineapple", cn_name: "菠萝", kind: "fruit"},
    mango: { name: "mango", cn_name: "芒果", kind: "fruit"},
    grape: { name: "grape", cn_name: "葡萄", kind: "fruit"},
    redwood: { name: "redwood", cn_name: "红木", kind: "wood"},
    palmwood: { name: "palmwood", cn_name: "棕榈木", kind: "wood"},
    cherry: { name: "cherry", cn_name: "樱桃", kind: "fruit"},
    plum: { name: "plum", cn_name: "李子", kind: "fruit"},
    conifer: { name: "conifer", cn_name: "针叶木", kind: "wood"},
    elderberry: { name: "elderberry", cn_name: "接骨木果", kind: "fruit"},
    blackcurrant: { name: "blackcurrant", cn_name: "黑醋栗", kind: "fruit"},
    blood_orange: { name: "blood_orange", cn_name: "血橙", kind: "fruit"},
    rambutan: { name: "rambutan", cn_name: "红毛丹", kind: "fruit"},
    dragonfruit: { name: "dragonfruit", cn_name: "火龙果", kind: "fruit"},
    starfruit: { name: "starfruit", cn_name: "杨桃", kind: "fruit"},
    chilli_pepper: { name: "chilli_pepper", cn_name: "辣椒", kind: "spice"},
    pomegranate: { name: "pomegranate", cn_name: "石榴", kind: "fruit"},
    glowshroom: { name: "glowshroom", cn_name: "发光蘑菇", kind: "fungus"},
    mushroom: { name: "mushroom", cn_name: "蘑菇", kind: "fungus"},
    ghostshroom: { name: "ghostshroom", cn_name: "幽灵菇", kind: "fungus"},
    wolfshroom: { name: "wolfshroom", cn_name: "狼菇", kind: "fungus"},
    truffle: { name: "truffle", cn_name: "松露", kind: "fungus"},

    wild_honeycomb: { name: "wild_honeycomb", cn_name: "野蜂巢", kind: "special"},
    ebony: { name: "ebony", cn_name: "乌木", kind: "wood"},
    shadowwood: { name: "shadowwood", cn_name: "暗影木", kind: "wood"},
    pearlwood: { name: "pearlwood", cn_name: "珍珠木", kind: "wood"},
    ashwood: { name: "ashwood", cn_name: "灰烬木", kind: "wood"},
};

// 货架由树表推导：每种树一行苗、一行木材，价格分“森林树”与其余两档。
// 该表在加载时一次性算出，手工在运行期追加的条目会在下次加载时被重新计算结果覆盖。
setup.trForestShop = (() => {
    const shopRows = [];
    for (const tree of setup.trForestTrees) {
        const isForestTree = tree.id === "forest";

        let seedPrice = 600;
        let woodPrice = 400;
        if (isForestTree) {
            seedPrice = 200;
            woodPrice = 120;
        }

        shopRows.push({
            id: `seed_${tree.id}`,
            name: `seed_${tree.id}`,
            cn_name: tree.sapling,
            price: seedPrice,
            kind: "seed",
            group: tree.id,
            icon: `sapling-${tree.id}`,
        });
        if (!tree.wood) continue;

        const woodConfig = setup.trForestGoods[tree.wood];
        shopRows.push({
            id: tree.wood,
            name: tree.wood,
            cn_name: woodConfig.cn_name,
            price: woodPrice,
            kind: "wood",
            group: tree.id,
            icon: tree.wood,
        });
    }

    for (const axe of setup.trForestAxes) {
        shopRows.push({
            id: axe.id,
            name: axe.name,
            cn_name: axe.cn_name,
            price: axe.price,
            kind: "axe",
            group: "axe",
            icon: axe.icon,
            des: axe.des,
        });
    }
    return shopRows;
})();
