// 事件表：上半部分是抽签配置、场景名单与条件判定，下半部分是“事件 id → 选项 → 结果”正文。
// 两张表靠 id 对齐；调度字段在 EVENTS，文字与数值在 RESULTS。
// SCENES 中的条目为段落名，与 game/ 下的 :: 行逐字对应，段落改名时需同步。


// chance 是每次进入场景的命中率；maxPerDay 是单日总上限；
// cooldownDays 是同一事件再次出现所需间隔天数；nightHour 是天黑判定线。
setup.trBrewEventCfg = {
    chance: 0.6,
    maxPerDay: 3,
    cooldownDays: 2,
    nightHour: 19,
};

// 可出现事件的段落名。
setup.trBrewEventScenes = [
    "Pub", "Harvest Street", "Farm Work", "Farm Cottage", "Farm Fields",
    "Ocean Breeze", "Forest Shop Entrance",
    "酒吧二楼", "酒吧老板的办公室", "酒吧采购部", "发酵车间", "阁楼作坊",
];

/**
 * 用途：读取某一项名声。
 * 职责：仅负责判空与类型收敛，不解释名声种类。
 * 参数：fieldName（string）名声字段名。
 * 返回：该字段的有限数值；V.fame 缺失或字段非法时返回 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：fieldName 与 V.fame 的键一致。
 * 风险：字段名拼错时静默返回 0，条件判定随之失效。
 */
function trFameOf(fieldName) {
    if (!V.fame) return 0;
    return trNum(V.fame[fieldName]);
}
window.trFameOf = trFameOf;

/**
 * 用途：读取亚历克斯的好感。
 * 职责：仅负责逐层判空与类型收敛，不负责角色关系的业务语义。
 * 参数：无。
 * 返回：好感数值；角色表缺失时返回 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：好感为 0 与角色不存在无法区分。
 */
function trAlexLoveOf() {
    if (!C) return 0;
    if (!C.npc) return 0;
    if (!C.npc.Alex) return 0;
    return trNum(C.npc.Alex.love);
}
window.trAlexLoveOf = trAlexLoveOf;

/**
 * 用途：判断当前是否在下雨。
 * 职责：仅比对降水字段，不负责其余天气类型。
 * 参数：无。
 * 返回：降水为 "rain" 时返回 true，否则 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：天气对象缺失时按无雨处理。
 */
function trIsRaining() {
    if (!window.Weather) return false;
    return window.Weather.precipitation === "rain";
}
window.trIsRaining = trIsRaining;

/**
 * 用途：判断当前是否已入夜。
 * 职责：仅比对小时线与昼夜状态，不负责光照与室内外差异。
 * 参数：无。
 * 返回：小时超过判定线、或状态为黄昏或夜晚时返回 true，否则 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：window.Time 已初始化。
 * 风险：小时线判定与昼夜状态来自两个字段，两者不一致时以任一成立为准。
 */
function trIsLateHour() {
    const hour = window.Time.hour;
    const isPastNightHour = Number.isFinite(hour) && hour >= setup.trBrewEventCfg.nightHour;
    if (isPastNightHour) return true;
    if (window.Time.dayState === "dusk") return true;
    return window.Time.dayState === "night";
}
window.trIsLateHour = trIsLateHour;

/**
 * 用途：判断是否有在酿批次。
 * 职责：仅检查队列长度，不负责桶位与原料。
 * 参数：无。
 * 返回：队列非空时返回 true，否则 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：清洗后的队列才参与判断，被丢弃的脏批次不计入。
 */
function trHasQueuedBatches() {
    const brewQueue = trBrewEnsure().queue;
    return brewQueue.length > 0;
}
window.trHasQueuedBatches = trHasQueuedBatches;

/**
 * 用途：判断是否有成品酒库存。
 * 职责：仅检查是否存在数量为正的条目，不负责品种。
 * 参数：无。
 * 返回：存在正数条目时返回 true，否则 false。
 * 异常：不抛出。
 * 副作用：无。trBrewEnsure 会就地清洗存档。
 * 前提：无。
 * 风险：非数条目与 0 比较为 false，不计入。
 */
function trHasBrewStock() {
    return trStockIds("brew").length > 0;
}
window.trHasBrewStock = trHasBrewStock;

/**
 * 用途：判断亚历克斯是否宿醉。
 * 职责：仅读周事件标记，不负责宿醉的成因与解除。
 * 参数：无。
 * 返回：标记为真值时返回 true，否则 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：标记由原版周事件维护，缺失时按未宿醉处理。
 */
function trAlexIsHungOver() {
    if (!V.weekly) return false;
    return Boolean(V.weekly.alexHungOver);
}
window.trAlexIsHungOver = trAlexIsHungOver;

/**
 * 用途：判断是否处于第一批已出瓶但销量未起的阶段。
 * 职责：仅做两项比对，不负责批次内容。
 * 参数：无。
 * 返回：上一批有出瓶且累计销量低于 60 时返回 true，否则 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：销量阈值固定为 60，与 trBrewEventEnsure 之外的其他阈值没有关联。
 */
function trFirstBatch() {
    const brew = trBrewEnsure();
    if (brew.lastHarvestBottles <= 0) return false;
    return brew.sold < 60;
}
window.trFirstBatch = trFirstBatch;

// 每条事件含 id、scenes、weight 与可选的 once、cond。
// weight 是同一场景内的相对权重；once 表示只出现一次。
setup.trBrewEvents = [
    { id: "pub_taster",          scenes: ["Pub"],                                    weight: 12 },
    { id: "pub_bartender",       scenes: ["Pub"],                                    weight: 10, cond: () => trBrewEnsure().sold >= 12 },
    { id: "pub_drunk",           scenes: ["Pub"],                                    weight: 10, cond: () => trIsLateHour() },
    { id: "street_carter",       scenes: ["Harvest Street"],                         weight: 12 },
    { id: "street_rumor",        scenes: ["Harvest Street"],                         weight: 12, cond: () => trBrewEnsure().sold >= 100, once: true },
    { id: "farm_alex_kegs",      scenes: ["Farm Work", "Farm Fields"],               weight: 12 },
    { id: "farm_alex_hungover",  scenes: ["Farm Work", "Farm Cottage"],              weight: 10, cond: () => trAlexIsHungOver() },
    { id: "farm_first_batch",    scenes: ["Farm Work"],                            weight: 10, cond: () => trFirstBatch(), once: true },
    { id: "farm_rain_keg",       scenes: ["Farm Work", "Farm Fields"],             weight: 8,  cond: () => trIsRaining() },
    { id: "office_ledger",       scenes: ["酒吧老板的办公室"],                        weight: 12, cond: () => trBrewEnsure().sold >= 30 },
    { id: "purchase_clerk",      scenes: ["酒吧采购部"],                              weight: 12 },
    { id: "workshop_bubbles",    scenes: ["发酵车间", "阁楼作坊"],                     weight: 12, cond: () => trHasQueuedBatches() },
    { id: "upstairs_hush",       scenes: ["酒吧二楼"],                                weight: 8,  cond: () => trBrewEnsure().sold >= 60 },
    { id: "pub_lastcall",        scenes: ["Pub"],                                    weight: 8,  cond: () => trIsLateHour() },
    { id: "pub_regular",         scenes: ["Pub"],                                    weight: 9,  cond: () => trBrewEnsure().sold >= 80 },
    { id: "street_stall",        scenes: ["Harvest Street"],                         weight: 9,  cond: () => trBrewEnsure().sold >= 60 },
    { id: "street_pricelist",    scenes: ["Harvest Street"],                         weight: 8,  cond: () => trBrewEnsure().sold >= 150, once: true },
    { id: "farm_alex_taste",     scenes: ["Farm Fields", "Farm Cottage"],            weight: 10, cond: () => trHasBrewStock(), once: true },
    { id: "farm_sunset_chat",    scenes: ["Farm Work", "Farm Fields"],               weight: 8,  cond: () => trBrewEnsure().sold >= 30 },
    { id: "cottage_cellar",      scenes: ["Farm Cottage"],                           weight: 8,  cond: () => trHasBrewStock() },
    { id: "purchase_scale",      scenes: ["酒吧采购部"],                              weight: 9 },
    { id: "upstairs_guest",      scenes: ["酒吧二楼"],                                weight: 9,  cond: () => trBrewEnsure().sold >= 100 },
    { id: "workshop_mouse",      scenes: ["发酵车间", "阁楼作坊"],                     weight: 8,  cond: () => trHasQueuedBatches() },
    { id: "cafe_customer",       scenes: ["Ocean Breeze"],                           weight: 9,  cond: () => trBrewEnsure().sold >= 40 },
    { id: "shop_yeast",          scenes: ["Forest Shop Entrance"],     weight: 9 },
    { id: "pub_landry",   scenes: ["Pub"],                          weight: 9,  cond: () => trBrewEnsure().sold >= 20 },
    { id: "pub_wren",     scenes: ["Pub"],                          weight: 9,  cond: () => trBrewEnsure().sold >= 40 },
    { id: "pub_gwylan",   scenes: ["Pub"],                          weight: 9,  cond: () => trHasBrewStock() },
    { id: "cafe_sam",     scenes: ["Ocean Breeze"],                  weight: 12, cond: () => trBrewEnsure().sold >= 20 },
    { id: "shop_gwylan",  scenes: ["Forest Shop Entrance"],          weight: 12 },
];
// 每个 key 对应事件页上的一个选项（a/b/…）。text 必填，其余字段都是可选的加成或代价：
// fame/skill/love/money/plant 是增量，losePlant 扣原料，bottle:-1 拿走一瓶。
// variants 按条件覆盖基础结果，命中第一条就停。
setup.trBrewEventResults = {
    pub_taster: {
        a: {
            text: "你把话接了下去。镇上开始有人记得农场的味道。", fame: { business: 1 },
            variants: [
                { cond: () => trNum(V.science) >= 600 || Array.isArray(V.backgroundTraits) && V.backgroundTraits.includes("nerd"), text: "你把发酵的事讲得头头是道，那人举着杯子愣了半天：“行，是我嘴快。”这话今晚能传半个酒吧。", fame: { business: 2 } },
                { cond: () => trFameOf("business") < 100, text: "你刚开口就被摆手打断了：“新出来的吧？等卖出名了再说。”", fame: {} },
            ],
        },
        b: { text: "你没接话，杯子很快见底了。" },
    },
    pub_bartender: {
        a: { text: "你顺手把杯子收齐，酒保点了点头。", fame: { social: 1 }, skill: { housekeeping: 1 } },
        b: { text: "你点头走开，空桶还横在地窖口。" },
    },
    pub_drunk: {
        a: {
            text: "你替他添了杯便宜的，他含糊道了声谢。", fame: { social: 1 }, money: -200,
            variants: [
                { cond: () => trMoney() < 200, text: "你摸了摸口袋，连杯便宜酒的钱都没凑出来，只好拍拍他的肩。", money: 0, fame: {} },
                { cond: () => trFameOf("social") >= 800, text: "你替他添了杯便宜的。他嗓门不小，逢人就说农场的人仗义。", fame: { social: 2 } },
            ],
        },
        b: { text: "你从他背后绕了过去。" },
    },
    street_carter: {
        a: {
            text: "你搭手扶住箱子，伙计顺手塞给你两颗落下的水果。", fame: { social: 1 }, plant: { apple: 2 },
            variants: [
                { cond: () => trNum(V.physique) >= setup.trCore.CAPS.physiqueHigh, text: "你一只手就稳住了歪斜的箱子。伙计看直了眼，塞给你一把落下的水果。", fame: { social: 2 }, plant: { apple: 3 } },
                { cond: () => trNum(V.physique) <= 4000, text: "你搭手慢了半拍，箱子磕在车沿上，滚出去几颗水果。伙计嘟囔着让你赔了 £2。", fame: {}, plant: {}, money: -200 },
            ],
        },
        b: { text: "你从货车另一边走了过去。" },
    },
    street_rumor: {
        a: { text: "你上前问了一句，那人只说“随便问问”。可本子上记的是好几家的名字。", fame: { business: 1 } },
        b: { text: "你从货车另一边走过去，本子合上的声音留在身后。" },
    },
    farm_alex_kegs: {
        a: {
            text: "你把桶挪到墙根。艾利克斯点点头，又回去干活了。", love: 1,
            variants: [
                { cond: () => trNum(V.tending) >= 600, text: "你挪桶的手法又快又稳，艾利克斯多看了一眼：“家里以前也这么搬。”", love: 2 },
                { cond: () => trNum(V.tending) <= 200, text: "你挪桶的时候闪了下腰，艾利克斯让你先歇着，自己把剩下的搬完了。", love: 0 },
            ],
        },
        b: { text: "你笑艾利克斯管得宽，对方哼了一声，没回头。" },
    },
    farm_alex_hungover: {
        a: { text: "你递了杯水过去，艾利克斯揉着太阳穴接了。", love: 1 },
        b: { text: "你装作没听见，艾利克斯也没再追问。" },
    },
    farm_first_batch: {
        a: { text: "你留了一瓶在阴影里，艾利克斯没说什么，晚上把空箱收了进去。", love: 1, bottle: -1 },
        b: { text: "你把整箱搬上车，回头再装新的。", fame: { business: 1 } },
    },
    farm_rain_keg: {
        a: {
            text: "你把桶盖压紧，雨点顺着木沿往下淌。", skill: { tending: 1 },
            variants: [
                { cond: () => Array.isArray(V.backgroundTraits) && V.backgroundTraits.includes("greenthumb"), text: "你压紧桶盖，顺手把棚边的排水也理了理。这点雨伤不着什么。", skill: { tending: 2 } },
            ],
        },
        b: { text: "你决定等雨停再说。" },
    },
    office_ledger: {
        a: { text: "你追问是谁，老板把账本往自己那边带了带：“问这个的，从来不打招呼就上门。你留神点。”", fame: { business: 1 } },
        b: { text: "你先对了账，那页数字一直压在下面，谁也没再提。" },
    },
    purchase_clerk: {
        a: { text: "你先把果酒点了瓶，伙计在单子上画了个勾。", fame: { social: 1 } },
        b: { text: "照单子来，规矩不变。" },
    },
    workshop_bubbles: {
        a: {
            text: "你掀开一角看了看气泡，又把盖压回去。", skill: { science: 1 },
            variants: [
                { cond: () => trNum(V.science) >= 600, text: "你掀开一角看了看气泡，顺手把屋里的温度也记在了本上。这一批错不了。", skill: { science: 2 } },
            ],
        },
        b: { text: "你带上了门，桶还在里头咕嘟。" },
    },
    upstairs_hush: {
        a: { text: "你敲了敲门，里头应了一声“没事”，话头没再接上。" },
        b: { text: "你转身下楼，没在门口停留。" },
    },
    pub_lastcall: {
        a: { text: "你应了一声，酒保在那桌的杯沿底下多留了半指。", fame: { social: 1 } },
        b: { text: "你摇摇头，最后一轮没你的事。" },
    },
    pub_regular: {
        a: { text: "你把箱盖掀开一角，给对方看了看瓶上的纸标。", fame: { business: 1 } },
        b: { text: "你说这批都送采购部，对方咂咂嘴，回头又点了杯便宜的。" },
    },
    street_stall: {
        a: {
            text: "你顺着摊主的话搭了两句，路过的人放慢了脚步。", fame: { business: 1 },
            variants: [
                { cond: () => trFameOf("business") >= 1000, text: "摊主一听是你，当场问能不能搭着代卖两瓶。这事今晚就能传开。", fame: { business: 2 } },
            ],
        },
        b: { text: "你只称了两颗水果就走。" },
    },
    street_pricelist: {
        a: { text: "你把几处价目都看了一遍，回去的路上心里有了数。", skill: { science: 1 } },
        b: { text: "你看完就走，什么也没说。" },
    },
    farm_alex_taste: {
        a: { text: "艾利克斯抿了一口，端着杯子愣了愣：“比想象里像样。”", love: 1 },
        b: { text: "艾利克斯摆摆手：“留着卖钱吧。”" },
    },
    farm_sunset_chat: {
        a: {
            text: "你把今天的数照实报了，艾利克斯点点头，把最后一捆草码上了车。", love: 1,
            variants: [
                { cond: () => trAlexLoveOf() >= 80, text: "你把今天的数照实报了。艾利克斯把水壶扔过来：“喝口水，明天还干。”", love: 2 },
            ],
        },
        b: { text: "你说还行，艾利克斯没追问。" },
    },
    cottage_cellar: {
        a: { text: "你找了两块砖把箱子垫高，夜里再没听见响动。", skill: { tending: 1 } },
        b: { text: "你听了半宿没起来看。早上墙角那袋料被啃开了口，糟蹋了两份。", losePlant: 2 },
    },
    purchase_scale: {
        a: {
            text: "你把箱子搬上台子，瓶数一五一十点清了。", fame: { social: 1 },
            variants: [
                { cond: () => trFameOf("business") >= 800, text: "你把箱子搬上台子。伙计认得你，把单子理了又理才提笔。", fame: { social: 2 } },
            ],
        },
        b: { text: "你只当没看见，那一格又改了回去。" },
    },
    upstairs_guest: {
        a: {
            text: "你在楼梯口站了站，把杯里的余香记了下来。", fame: { business: 1 },
            variants: [
                { cond: () => trFameOf("business") >= 1200, text: "你在楼梯口站了站。里头有客人回头问：“供货的就是这位？”", fame: { business: 2 } },
            ],
        },
        b: { text: "你没声张，退回了自己的房里。" },
    },
    workshop_mouse: {
        a: {
            text: "你把袋口扎紧，又拿石头堵了墙角的洞。", skill: { tending: 1 },
            variants: [
                { cond: () => trNum(V.tending) >= 600, text: "你堵洞的手法利落，顺手把挨着的几袋都翻检了一遍。今晚能睡踏实了。", skill: { tending: 2 } },
            ],
        },
        b: { text: "你开灯守了一会儿就回去睡了。早上看，袋口被啃大了一圈，糟蹋了两份料。", losePlant: 2 },
    },
    cafe_customer: {
        a: {
            text: "你搭了句“城外农场出的”，客人朝你举了举杯。", fame: { social: 1 },
            variants: [
                { cond: () => trNum(V.beauty) >= 5000, text: "你搭了句“城外农场出的”。那桌客人多看了你两眼，话题一下热络起来。", fame: { social: 2 } },
            ],
        },
        b: { text: "你让别人替你回答，自己先找了个位子。" },
    },
    shop_yeast: {
        a: { text: "你买了些干花回去，车间的味道确实好了点。", money: -200, skill: { science: 1 } },
        b: { text: "你说下回再看，格威岚笑着把东西摆了回去。" },
    },
    pub_landry: {
        a: {
            text: "你问了一句，对方只把瓶子推回来：“问得这么细，不像只为喝一口。”你把这句话记下了。", fame: { business: 1 },
            variants: [
                { cond: () => trFameOf("business") >= 1200, text: "你问了一句。兰德里把瓶子掂了掂又推回来：“做大了，难怪有人眼红。”你把这句话记下了。", fame: { business: 2 } },
            ],
        },
        b: { text: "你把箱子往自己这边收了收，对方也就没再开口。" },
    },
    pub_wren: {
        a: { text: "你说只按采购部的单子走。对方耸耸肩，笑着换了话题。", fame: { business: 1 } },
        b: { text: "你没接这茬，杯子在桌面上转了半圈。" },
    },
    pub_gwylan: {
        a: { text: "你留了一瓶在桌上。对方双手接过去，先闻了闻，才小口尝。", fame: { social: 1 }, bottle: -1 },
        b: { text: "你点点头走开，角落里又安静下来。" },
    },
    cafe_sam: {
        a: { text: "你多说了两句发酵的事，萨姆听得挺认真，末了笑着去招呼别的客人。", fame: { business: 1 } },
        b: { text: "你让对方先忙，柜台上的杯子叮当响了一阵。" },
    },
    shop_gwylan: {
        a: { text: "你把果渣和酒种说了一遍，格威岚听着，把干草又归了归位。", skill: { science: 1 } },
        b: { text: "你只挑了要买的东西，没多解释。" },
    },
};


