// 隧道里的三件事：押运车皮摸银金、废土车捡宝石、每天第一次进来的骚扰判定。
// 前两件不限次数，时间闸门由段落推进（多看一眼 5 分钟、掀帆布 10 分钟）。


/**
 * 用途：按权重从宝石表里抽一枚。
 * 职责：只掷权重，不判断命中概率，也不写存档。
 * 参数：无，读 setup.trMineGem.LIST。
 * 返回：宝石配置项；权重和不为正时返回末项。
 * 异常：LIST 为空时返回 undefined，调用方访问其字段会抛 TypeError。
 * 副作用：消耗 maplebirch 的随机序列。
 * 前提：setup.trMineGem.LIST 非空，每项有 weight。
 * 风险：权重和不为正时末项必中，既不报错也无提示；权重配置错误只能在配置检查里发现。
 */
function trGemPick() {
    const gemList = setup.trMineGem.LIST;
    const picked = window.maplebirch.utils.either(gemList, gemList.map(gem => gem.weight));
    return picked || gemList[gemList.length - 1];
}
window.trGemPick = trGemPick;

/**
 * 用途：掷一次“摸到宝石”的判定，命中时给出抽中的那一枚。
 * 职责：只做命中判定并转调 trGemPick，不写入库存，也不写钱。
 * 参数：无。
 * 返回：命中时返回宝石配置项，未命中返回 null。
 * 异常：不抛出。
 * 副作用：消耗 maplebirch 的随机序列。
 * 前提：setup.trMineGem.CHANCE 在 0～1 之间。
 * 风险：CHANCE 取 1 或更大时恒命中，宝石分布退化为纯权重；概率由配置决定，当前不改。
 */
function trMineGemRoll() {
    const hitChance = setup.trMineGem.CHANCE;
    if (window.maplebirch.utils.random(0, 1, true) >= hitChance) return null;
    return trGemPick();
}
window.trMineGemRoll = trMineGemRoll;

/**
 * 用途：取走一枚宝石，放进随身的宝石清单。
 * 职责：处理查表与入袋，不校验这枚宝石是否取过，也不限制取用次数。
 * 参数：gemId（string）宝石 id，可为空；查不到时返回 null。
 * 返回：{ gem, pennies, count } 对象，pennies 为牌价便士数，count 为入袋后的持有数；未命中时返回 null。
 * 异常：不抛出。
 * 副作用：写统一库存层的 gem 分类。
 * 前提：setup.trMineGem.LIST 每项都有 id 与 price。
 * 风险：没有取走记录，同一枚宝石可以反复取得实物，次数只受段落里的时间闸门约束；闸门在 twee，本函数不自带冷却。
 */
function trMineGemTake(gemId) {
    const gem = setup.trMineGem.LIST.find(candidate => candidate.id === gemId);
    if (!gem) return null;

    const ownedAmount = trStockAdd("gem", gem.id, 1);
    return { gem: gem, pennies: gem.price, count: ownedAmount };
}
window.trMineGemTake = trMineGemTake;

/**
 * 用途：从押运车皮上摸走一批银矿石或金矿石，塞进自己的矿石堆。
 * 职责：处理银金二选一、技能加成与入库，不判断时间闸门，也不判断是否被抓。
 * 参数：无。
 * 返回：{ cn_name, qty, pennies } 对象，qty 为摸走块数，pennies 为按矿场牌价算出的货值。
 * 异常：setup.trMineSmuggle.LIST 不足两项时读取首项抛 TypeError；其余情况不抛出。
 * 副作用：写 mine.smuggleCount 与统一库存层 ore 分类。
 * 前提：setup.trMineSmuggle 有 LIST、SILVER_RATE、QTY_BASE、QTY_PER 字段。
 * 风险：技能值按 1000 封顶，超过部分不提升数量；银金只能卖给冶炼厂，换钱要另跑一趟麋鹿街。
 */
function trMineSmuggleTake() {
    const mine = trMineStockEnsure();
    const smuggleConfig = setup.trMineSmuggle;

    let ore = smuggleConfig.LIST[1];
    if (window.maplebirch.utils.random(0, 1, true) < smuggleConfig.SILVER_RATE) ore = smuggleConfig.LIST[0];

    const skillValue = trNum(V.skulduggery, 0);
    const cappedSkill = Math.min(skillValue, 1000);
    const skillUnits = Math.floor(cappedSkill / smuggleConfig.QTY_PER);
    const takenCount = smuggleConfig.QTY_BASE + skillUnits;

    const oreValue = ore.price * takenCount;
    mine.smuggleCount += 1;
    trStockAdd("ore", ore.id, takenCount);

    return { cn_name: ore.cn_name, qty: takenCount, pennies: oreValue };
}
window.trMineSmuggleTake = trMineSmuggleTake;

/**
 * 用途：掷出当天是否有人来骚扰，并给出骚扰类型。
 * 职责：处理每日一次的判定与当天缓存，不发遭遇，也不清缓存。
 * 参数：无。
 * 返回：'bailey'、'alone' 或空串；当天已掷过且缓存已读走时返回空串。
 * 异常：不抛出。
 * 副作用：写 mine.harass 与 mine.harassDay，经 trMineStockEnsure 补齐 V.tr_mine。
 * 前提：setup.trMineHarass.CHANCE 与 BAILEY_RATE 在 0～1 之间。
 * 风险：结果按天缓存在 mine.harass 上，由段落读走并清空；段落漏清时当天每次翻页都会重放同一场遭遇。
 */
function trMineHarassRoll() {
    const mine = trMineStockEnsure();
    const today = trToday();
    if (mine.harassDay === today) return mine.harass || "";

    mine.harassDay = today;
    mine.harass = "";
    if (window.maplebirch.utils.random(0, 1, true) >= setup.trMineHarass.CHANCE) return "";
    if (window.maplebirch.utils.random(0, 1, true) < setup.trMineHarass.BAILEY_RATE) mine.harass = "bailey";
    else mine.harass = "alone";

    return mine.harass;
}
window.trMineHarassRoll = trMineHarassRoll;

