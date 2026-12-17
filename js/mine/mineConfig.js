// 矿场的全部数值。矿石按块计价，price 单位为便士，daily 是每日产量。
// CAP 是单种矿石的存量上限，BACKFILL_DAYS 是回填所需天数，GUARD_DAYS 是守卫周期。
setup.trMineOre = {

    LIST: [
        { id: "coal", name: "coal", cn_name: "煤", unit: "块", price: 50, daily: 600, short: "", icon: "img/items/mine/ores/coal.png"},
        { id: "copper", name: "copper", cn_name: "铜矿石", unit: "块", price: 50, daily: 300, short: "铜", icon: "img/items/mine/ores/copper-ore.png"},
        { id: "tin", name: "tin", cn_name: "锡矿石", unit: "块", price: 75, daily: 80, short: "锡", icon: "img/items/mine/ores/tin-ore.png"},
        { id: "iron", name: "iron", cn_name: "铁矿石", unit: "块", price: 100, daily: 400, short: "铁", icon: "img/items/mine/ores/iron-ore.png"},
        { id: "lead", name: "lead", cn_name: "铅矿石", unit: "块", price: 150, daily: 120, short: "铅", icon: "img/items/mine/ores/lead-ore.png"},
        { id: "silver", name: "silver", cn_name: "银矿石", unit: "块", price: 150, daily: 60, short: "银", icon: "img/items/mine/ores/silver-ore.png"},
        { id: "tungsten", name: "tungsten", cn_name: "钨矿石", unit: "块", price: 225, daily: 40, short: "钨", icon: "img/items/mine/ores/tungsten-ore.png"},
        { id: "gold", name: "gold", cn_name: "金矿石", unit: "块", price: 300, daily: 30, short: "金", icon: "img/items/mine/ores/gold-ore.png"},
        { id: "platinum", name: "platinum", cn_name: "铂金矿石", unit: "块", price: 450, daily: 15, short: "铂", icon: "img/items/mine/ores/platinum-ore.png"},
    ],
    CAP: 9999,
    BACKFILL_DAYS: 7,
    GUARD_DAYS: 3,

    // 中饱私囊按箱计：基础 BOX 块，诡术每 BOX_PER 点加 BOX_STEP 块，上限 BOX_MAX，
    // 未达 BOX_MIN 不搬。STEAL_WEEK 是两次之间的天数间隔，STEAL_CAP 是单次货值上限（便士）。
    BOX: 250,
    BOX_STEP: 250,
    BOX_PER: 500,
    BOX_MAX: 1000,
    BOX_MIN: 50,
    STEAL_WEEK: 7,
    STEAL_CAP: 200000,
};

// 废土车上的宝石。CHANCE 是偶遇概率，命中后按 weight 抽取，price 单位为便士。
// 这张表同时供珠宝商上架与背包显示：unit、icon、des 是展示字段。
setup.trMineGem = {
    CHANCE: 0.12,
    LIST: [
        { id: "diamond", name: "diamond", cn_name: "钻石", weight: 1, price: 3000, unit: "颗", icon: "img/items/mine/gems/diamond.png", des: "无色，棱面切得整齐，柜台里最亮的一颗。" },
        { id: "sapphire", name: "sapphire", cn_name: "蓝宝石", weight: 5, price: 1125, unit: "颗", icon: "img/items/mine/gems/sapphire.png", des: "深蓝色，放在绒布上颜色更沉。" },
        { id: "ruby", name: "ruby", cn_name: "红宝石", weight: 8, price: 2250, unit: "颗", icon: "img/items/mine/gems/ruby.png", des: "暗红色，光从棱面里透出来。" },
        { id: "jade", name: "jade", cn_name: "翡翠", weight: 8, price: 1500, unit: "颗", icon: "img/items/mine/gems/jade.png", des: "油绿色，贴在手背上发凉。" },
        { id: "topaz", name: "topaz", cn_name: "黄玉", weight: 10, price: 750, unit: "颗", icon: "img/items/mine/gems/topaz.png", des: "浅黄色，边上带一点浑浊。" },
        { id: "amethyst", name: "amethyst", cn_name: "紫水晶", weight: 10, price: 375, unit: "颗", icon: "img/items/mine/gems/amethyst.png", des: "淡紫色，棱角处泛白。" },
        { id: "amber", name: "amber", cn_name: "琥珀", weight: 14, price: 3000, unit: "颗", icon: "img/items/mine/gems/amber.png", des: "黄褐色，里面封着一点黑色碎屑。" },
        { id: "aquamarine", name: "aquamarine", cn_name: "海蓝宝石", weight: 12, price: 500, unit: "颗", icon: "img/items/mine/gems/aquamarine.png", des: "浅蓝偏绿，对着光看有一点浑。" },
        { id: "opal", name: "opal", cn_name: "蛋白石", weight: 7, price: 1000, unit: "颗", icon: "img/items/mine/gems/opal.png", des: "底色发白，转个角度就浮出橘红与青绿。" },
        { id: "onyx", name: "onyx", cn_name: "玛瑙", weight: 10, price: 1000, unit: "颗", icon: "img/items/mine/gems/onyx.png", des: "黑色，表面浮着一层暗光。" },
    ],
};

// 珠宝商的买卖都按矿场宝石牌价，rate 为 1 表示原价进出。
setup.trJewel = {
    rate: 1,
};

// 运输隧道里摸车皮的银与金。SILVER_RATE 是抽到银的比例，QTY_BASE 是基础块数，
// QTY_PER 是每多少点诡术加一块。
setup.trMineSmuggle = {
    LIST: [
        { id: "silver", name: "silver", cn_name: "银矿石", price: 150, unit: "块", icon: "img/items/mine/ores/silver-ore.png"},
        { id: "gold", name: "gold", cn_name: "金矿石", price: 300, unit: "块", icon: "img/items/mine/ores/gold-ore.png"},
    ],
    SILVER_RATE: 0.7,
    QTY_BASE: 2,
    QTY_PER: 250,
};

// 弃土。DIRT 与 ROCK 是每日堆量，CAP 是堆场上限，CUBIC 是换算为方的系数，
// LOW、FULL、BURIED 是不同堆高下的顺畅度系数。
setup.trMineWaste = {
    DIRT: 45,
    ROCK: 30,
    CAP: 1000,
    CUBIC: 0.6,
    LOW: 0.8,
    FULL: 0.5,
    BURIED: 0.3,
};

// 体力消耗系数。STRAIN 乘在劳动耗时上。
setup.trMineBody = {
    STRAIN: 0.85,
};

// 每日首次进隧道的遭遇。CHANCE 是命中概率，命中后 BAILEY_RATE 的比例被贝利轰走，
// 其余进入战斗。
setup.trMineHarass = {
    CHANCE: 0.35,
    BAILEY_RATE: 0.5,
};

// RENT_GATE 是触发审批线所需的累计租金，600000 便士等于 £6,000。
// ITEMS 是审批五项，cost 合计 5,000,000 便士，即 £50,000。
setup.trMine = {

    RENT_GATE: 600000,

    ITEMS: [
        { id: "consult", name: "consult", cn_name: "预申请咨询费", cost: 120000, short: "咨", icon: "img/misc/icon/manila-envelope.png", des: "把材料递给规划局之前，先找人看一眼有没有硬伤。" },
        { id: "planner", name: "planner", cn_name: "规划顾问", cost: 1000000, short: "规", icon: "img/misc/icon/field-office.png", des: "一个说话很慢的男人，收费按小时，不保证结果。" },
        { id: "survey", name: "survey", cn_name: "水文地质与环境评估", cost: 3000000, short: "测", icon: "img/misc/icon/investigate.png", des: "抽水、钻探、采样。报告厚得像砖头，没有一页是给外行看的。" },
        { id: "apply", name: "apply", cn_name: "正式规划申请", cost: 380000, short: "申", icon: "img/misc/icon/assignment.png", des: "表格、附图、公告期。窗口后面的人连头都没抬。" },
        { id: "bribe", name: "bribe", cn_name: "贝利的“贿赂”", cost: 500000, short: "贿", icon: "img/misc/icon/cash-register.png", des: "用旧信封包着，封口没有写字。" },
    ],

    // 账簿线索阈值 £10,000。该值按累计出货额计，与审批支出分属两个口径，互不抵扣。
    DARK_LEDGER: 1000000,
};
