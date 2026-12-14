// 魔像夜袭。只判断条件与记录结果，战斗流程留在 Twee。
// 夜袭只在矿场阶段 2 以后、夜间、玩家位于非室内的矿场段落时调用。

setup.trMineGolem = {
    CHANCE: 0.03,
    NIGHT_START: 21,
    NIGHT_END: 5,
};

/**
 * 用途：判断当前是否在夜袭时段。
 * 职责：只看游戏内小时，不看日期与地点。
 * 参数：无。
 * 返回：true 表示处于配置的夜间时段。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：Time 已初始化。
 * 风险：按小时跨午夜判断，不依赖 dayState 的文案。
 */
function trMineGolemIsNight() {
    const hour = Time.hour;
    return hour >= setup.trMineGolem.NIGHT_START || hour < setup.trMineGolem.NIGHT_END;
}
window.trMineGolemIsNight = trMineGolemIsNight;

/**
 * 用途：在矿场室外段落尝试触发一次夜袭。
 * 职责：每晚只掷一次，命中后置活动标记并返回 true；不直接跳转段落。
 * 参数：无。
 * 返回：true 表示应开始魔像袭击。
 * 异常：不抛出。
 * 副作用：写 golemRolledDay、golemDay、golemActive。
 * 前提：矿场已开工、玩家不在战斗中。
 * 风险：掷骰失败也会写入 golemRolledDay，当夜不会再次尝试。
 */
function trMineGolemTrigger() {
    const mine = trMinePlanEnsure();
    if (mine.stage < 2) return false;
    if (mine.golemActive) return false;
    if (trNum(V.combat, 0) === 1) return false;
    if (!trMineGolemIsNight()) return false;
    if (mine.golemRolledDay === trToday()) return false;

    mine.golemRolledDay = trToday();
    if (Math.random() >= setup.trMineGolem.CHANCE) return false;

    mine.golemDay = trToday();
    mine.golemActive = true;
    return true;
}
window.trMineGolemTrigger = trMineGolemTrigger;

/**
 * 用途：结算魔像夜袭。
 * 职责：清除活动标记；失败时记录次日清理提示，不负责战斗结尾文案。
 * 参数：won（boolean）true 表示玩家击退附身矿工。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 golemActive、golemCleanupDay。
 * 前提：夜袭已经开始。
 * 风险：失败路径固定按当前日 +1 记录清理日；跨午夜时以当前游戏日为准。
 */
function trMineGolemFinish(won) {
    const mine = trMinePlanEnsure();
    mine.golemActive = false;
    if (!won) mine.golemCleanupDay = trToday() + 1;
}
window.trMineGolemFinish = trMineGolemFinish;

/**
 * 用途：读取并消费次日贝利的清理提示。
 * 职责：只在到达清理日后返回 true，并清掉标记，保证只提一次。
 * 参数：无。
 * 返回：true 表示本次应显示贝利的话。
 * 异常：不抛出。
 * 副作用：显示后把 golemCleanupDay 置 -1。
 * 前提：无。
 * 风险：玩家若在清理日之后才来，提示会延后显示；这是为避免漏掉而做的取舍。
 */
function trMineGolemCleanupNotice() {
    const mine = trMinePlanEnsure();
    if (mine.golemCleanupDay < 0) return false;
    if (trToday() < mine.golemCleanupDay) return false;

    mine.golemCleanupDay = -1;
    return true;
}
window.trMineGolemCleanupNotice = trMineGolemCleanupNotice;
