// 地块是一次付清租金的长期租约，年期为 999 年。
// 面积按 treesPerHectare 换算成公顷，只用于文案，不参与产量计算。


/**
 * 用途：把地块数量换算成公顷。
 * 职责：仅做除法，不参与产量计算。
 * 参数：siteId（string）地块 id。
 * 返回：公顷数。
 * 异常：地块 id 未登记时经 trForestSitePlots 抛 Error。
 * 副作用：无。
 * 前提：setup.trForestLease 已定义。
 * 风险：结果仅用于文案，与产量无关。
 */
function trForestLeaseHectares(siteId) {
    const plotCount = trForestSitePlots(siteId);
    const treesPerHectare = Number(setup.trForestLease.treesPerHectare);
    return plotCount / treesPerHectare;
}
window.trForestLeaseHectares = trForestLeaseHectares;

/**
 * 用途：取地块的一次性租金。
 * 职责：仅读配置并取整，不负责余额判定。
 * 参数：siteId（string）地块 id。
 * 返回：租金，向下取整。
 * 异常：地块 id 未登记时抛 Error。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trForestLeasePremium(siteId) {
    const siteConfig = trForestSiteById(siteId);
    if (!siteConfig) throw new Error("未知地块 id：" + siteId);

    const premiumValue = Number(siteConfig.premium);
    return Math.floor(premiumValue);
}
window.trForestLeasePremium = trForestLeasePremium;

/**
 * 用途：签约租下选定的地块。
 * 职责：仅负责扣款、登记地块与初始化快照，不负责界面提示。
 * 参数：无。
 * 返回：forest 对象；已有地块但未选新地块、或余额不足时原样返回且不改存档。
 * 异常：不抛出。
 * 副作用：写 V.tr_forest 的 sites、site、trees、pending、grove、lots、leasePaid 与 contract，写 V.money。
 * 前提：无。
 * 风险：余额不足时静默返回，没有失败结果码，调用点无法区分已签与未签。
 */
function trForestSign() {
    const forest = trForestEnsure();

    let siteId = forest.pick;
    const pickIsUsable = siteId && !forest.sites.includes(siteId);
    if (!pickIsUsable) {
        if (forest.sites.length > 0) return forest;
        siteId = setup.trForestSites[0].id;
    }
    if (!trForestSiteById(siteId)) siteId = setup.trForestSites[0].id;

    const siteConfig = trForestSiteById(siteId);
    const premium = trForestLeasePremium(siteId);
    const availableMoney = trMoney();
    if (availableMoney < premium) return forest;

    trMoneySpend(premium);
    forest.leasePaid += premium;

    const isFirstSite = forest.sites.length === 0;
    if (!isFirstSite) trForestSaveLot(forest.site);

    // 新地块上预置少量产出，进场时界石上已有可核收的内容。
    const initialPending = { forest: { acorn: 2, apple: 2 } };
    const signDay = trToday();

    forest.sites.push(siteId);
    forest.pick = "";
    forest.site = siteId;
    forest.trees = siteConfig.plots;
    forest.pending = initialPending;
    forest.grove = {};
    forest.growth = {};
    forest.lots[siteId] = {
        trees: siteConfig.plots,
        pending: initialPending,
        grove: {},
        growth: forest.growth,
        signedDay: signDay,
    };
    forest.contract = true;

    if (isFirstSite) {
        forest.signedDay = signDay;

        const currentWeek = trForestWeekIndex();
        if (currentWeek >= 0) forest.settledWeek = currentWeek;
        else forest.settledWeek = 0;

        trForestCheckUnlocks();
    }
    return forest;
}
window.trForestSign = trForestSign;

