// 腌菜、果酱与蘑菇干的全部数值。三类的定价口径写在 setup.trPickleKinds 的 price 字段：
// 果酱与腌菜按原料成本 ×2，蘑菇干按（原料成本 + 50）×1.5。
// 科学高于门槛后按 scienceScale 逐级加价，上限为 scienceBonusCap，三类共用这一加成。
setup.trPickle = {

    jarPrice: 20,
    // 开局与解锁时各发放一批罐子。罐子是一次性道具，随成品一起售出。
    giftJars: 24,
    jarsPerBuy: 12,

    scienceScale: 1200,
    scienceBonusCap: 0.5,

    // 家政每增加 skillStep 点，对应 setup.trPickleSkillCaps 的一级。
    skillStep: 100,

    // 代卖分成比例与单日上限。
    consign: { rate: 0.7, perDay: 8 },

    // 摆摊时段与需求计算：base 是基础需求，perTier 是每档技能加量，
    // perLove 是每 loveStep 点好感加量，cap 是需求上限。
    stall: {
        open: 9,
        close: 16,
        demand: {
            base: 24, 
            perTier: 5, 
            perLove: 2, 
            cap: 60, 
            loveStep: 20 
        },
    },
};

// 烘干机：作坊里的第四件家什，可以一添再添。wood 是每添一台要箍机身的木料段数，
// ruby 是每添一台要交出的红宝石颗数，perMachine 是一台一炉最多烘出的包数。
// 红宝石在矿场摸到的是实物，珠宝商也收同一种；装机时从宝石清单里扣。
setup.trDryer = {
    wood: 30,
    ruby: 1,
    perMachine: 24,
};

// 解锁门槛：家政与科学两项技能均需达到 minSkill，罗宾好感需达到 minLove，
// 另需在罗宾摊前消费过。后一项涉及的两个 intro 标记由 trPickleGateCheck 单独判定。
setup.trPickleGate = {
    minSkill: 301,
    minLove: 60,
};

// 三类成品的参数。suffix 用于成品名后缀，aux 与 auxAlt 是辅料与替代辅料，
// mainCount 是每份成品消耗的主料数，unit 是该类的计量单位。
// needsJar 为真的类占用空罐并在出售时随货带走；为假的类只受烘干机单批上限约束。
// price.markup 乘在原料成本上，price.flat 先加到原料成本里再乘；
// price.science 为假时这一类不受科学加成影响，缺省为真。
setup.trPickleKinds = {
    jam:    { 
        name: "jam",
        cn_name: "果酱", 
        suffix: "果酱", 
        aux: { sugar: 1 }, 
        auxAlt: { honey: 1 }, 
        days: 3,
        mainCount: 1,
        unit: "瓶",
        needsJar: true,
        price: { markup: 2 },
    },
    pickle: { 
        name: "pickle",
        cn_name: "腌渍", 
        suffix: "腌菜", 
        aux: { salt: 1 },  
        days: 3,
        mainCount: 1,
        unit: "瓶",
        needsJar: true,
        price: { markup: 2 },
    },
    dried: {
        name: "dried",
        cn_name: "烘干",
        suffix: "干",
        aux: { coal: 1 },
        days: 1,
        mainCount: 5,
        unit: "包",
        needsJar: false,
        price: { flat: 50, markup: 1.5, science: false },
    },
};

// 档位表。下标由家政超过门槛的档数算出，count 是单锅最多瓶数。
setup.trPickleSkillCaps = [
{ name: "c", cn_name: "C", count: 24 },
{ name: "c+", cn_name: "C+", count: 32 },
{ name: "b", cn_name: "B", count: 48 },
{ name: "b+", cn_name: "B+", count: 64 },
{ name: "a", cn_name: "A", count: 96 },
{ name: "a+", cn_name: "A+", count: 128 },
{ name: "s", cn_name: "S", count: 192 },
];

// 主料到成品类型的对应表。配方按此表生成，新增主料即新增一条配方。
// 松露不进烘干，四样蘑菇每份用 5 个，见 setup.trPickleKinds 的 mainCount。
setup.trPickleSources = {
    jam: [
        "strawberry", 
        "blackberry", 
        "cherry", 
        "orange", 
        "apple", 
        "date",
        "peach", 
        "banana", 
        "pear", 
        "plum", 
        "lemon", 
        "lime", 
        "blood_lemon",
        "grapefruit", 
        "apricot", 
        "pineapple", 
        "mango", 
        "grape", 
        "elderberry",
        "blackcurrant", 
        "blood_orange", 
        "rambutan", 
        "dragonfruit",
        "starfruit", 
        "pomegranate",
    ],
    pickle: [
        "potato", 
        "cabbage", 
        "turnip", 
        "broccoli", 
        "tomato", 
        "chilli_pepper", 
        "pepper",
        "mushroom", 
        "ghostshroom", 
        "wolfshroom", 
        "truffle", 
        "glowshroom",
    ],
    dried: [
        "mushroom", 
        "ghostshroom", 
        "wolfshroom", 
        "glowshroom",
    ],
};
