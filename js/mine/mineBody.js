// 下矿前的体力与压力档位。本文件只读状态，不扣体力、不判昏迷，
// 扣减与遭遇由段落和原版系统承担。


/**
 * 用途：给出玩家体力与压力所处的档位，供下矿前的限制与提示使用。
 * 职责：只做档位判定，不扣体力、不改压力，也不判断禁足状态。
 * 参数：无，读 V.tiredness、V.stress、V.stressmax、C.tiredness.max 与 setup.trMineBody.STRAIN。
 * 返回：stressed、exhausted、tense、strained 之一；四项阈值都未触及时返回空串。
 * 异常：不抛出。C 或 C.tiredness 缺失时按回退值判定。
 * 副作用：无。
 * 前提：无。
 * 风险：压力上限读不到时取 10000，与真实上限不符会推迟 stressed 档；该取值只在 V.stressmax 不为正数时生效。
 */
function trMineBodyState() {
    // 体力上限取自 C.tiredness.max。读不到时取 2000：
    // 阈值若为 0，所有状态判定都会落入力竭。
    let tirednessMax = 2000;
    if (window.C) {
        if (window.C.tiredness) {
            const rawMax = Number(window.C.tiredness.max);
            const hasUsableMax = Number.isFinite(rawMax) && rawMax > 0;
            if (hasUsableMax) tirednessMax = rawMax;
        }
    }

    const configuredStressMax = trNum(V.stressmax, 0);
    let stressLimit = configuredStressMax;
    if (stressLimit === 0) stressLimit = 10000;

    const tiredness = Math.max(0, trNum(V.tiredness, 0));
    const stressLevel = Math.max(0, trNum(V.stress, 0));

    if (stressLevel >= stressLimit) return "stressed";
    if (tiredness >= tirednessMax) return "exhausted";

    const tenseThreshold = stressLimit * 0.8;
    if (stressLevel >= tenseThreshold) return "tense";

    const strainThreshold = tirednessMax * setup.trMineBody.STRAIN;
    if (tiredness >= strainThreshold) return "strained";

    return "";
}
window.trMineBodyState = trMineBodyState;

