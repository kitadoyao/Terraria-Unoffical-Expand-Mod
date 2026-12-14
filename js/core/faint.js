// 各场景的昏厥遭遇人数参数。base 是常态人数，cap 是动态加成后的上限。
setup.trFaintRisk = {
    "mine": { name: "mine", base: 3, cap: 6 },
    "forest": { name: "forest", base: 1, cap: 4 },
    "home": { name: "home", base: 1, cap: 2 },
    "town": { name: "town", base: 1, cap: 2 },
};



/**
 * 用途：按场景键取该场景的人数参数。
 * 职责：仅负责查表与回退到作坊，不校验配置内容是否完整。
 * 参数：sceneKey（string）场景键，可为空。
 * 返回：对应的配置对象；键不存在时返回 setup.trFaintRisk.home。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trFaintRisk 已定义。
 * 风险：回退值是作坊，新增场景漏配时会被静默按室内场景计算。
 */
function trResolveSceneRisk(sceneKey) {
    const sceneRisk = setup.trFaintRisk[sceneKey];
    if (sceneRisk) return sceneRisk;
    return setup.trFaintRisk.home;
}
window.trResolveSceneRisk = trResolveSceneRisk;

/**
 * 用途：按场景、时段、天气与压力算出昏厥遭遇的人数。
 * 职责：仅计算人数，不负责遭遇生成与战斗初始化。
 * 参数：sceneKey（string）场景键，可为空，未知键按作坊处理。
 * 返回：1 到该场景 cap 之间的整数。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：window.Time 与 window.Weather 已初始化，V.stress 与 V.stressmax 已存在。
 * 风险：结果取决于运行时的时段与天气，同一存档在不同时间调用得到的人数不同。
 */
function trFaintCount(sceneKey) {
    const sceneRisk = trResolveSceneRisk(sceneKey);
    const hour = window.Time.hour;

    let extraCount = 0;
    const isNight = hour >= 20 || hour < 6;
    if (isNight) extraCount += 1;
    if (window.Weather.bloodMoon) extraCount += 1;
    if (window.Weather.precipitation === "rain") extraCount += 1;

    const stressCeiling = V.stressmax * 1.5;
    const isOverstressed = V.stress >= stressCeiling;
    if (isOverstressed) extraCount += 1;

    const requestedCount = sceneRisk.base + extraCount;
    const cappedCount = Math.min(sceneRisk.cap, requestedCount);
    const finalCount = Math.max(1, cappedCount);
    return finalCount;
}
window.trFaintCount = trFaintCount;

