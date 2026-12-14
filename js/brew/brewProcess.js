// 酿酒的动作层：签约、投料、箍桶、跨天结算。界面在 酿酒界面.js，报价在 酿酒价格表.js。
// 动作只写存档并返回结果码与数据，提示文案由 <<trFlash>> 在 twee 侧渲染。


/**
 * 用途：判断与酒吧老板的供货契约是否已经签订。
 * 职责：仅读两个布尔标记，不负责引见流程与界面。
 * 参数：无。
 * 返回：已引见且已签时返回 true，否则返回 false。
 * 异常：不抛出。
 * 副作用：经 trNpcEnsure 可能写入旧档迁移标记。
 * 前提：无。
 * 风险：无。
 */
function trBrewContractSigned() {
    trNpcEnsure();
    if (V.tr_tavern_intro !== true) return false;
    return V.tr_tavern_contract === true;
}
window.trBrewContractSigned = trBrewContractSigned;

/**
 * 用途：签订供货契约。
 * 职责：仅写契约标记，不负责引见判定之外的业务。
 * 参数：无。
 * 返回：true 表示签订成功；false 表示尚未引见。
 * 异常：不抛出。
 * 副作用：写 V.tr_tavern_contract，经 trNpcEnsure 可能写迁移标记。
 * 前提：无。
 * 风险：重复调用会重复返回 true，没有“已经签过”的区分。
 */
function trBrewSignContract() {
    trNpcEnsure();
    if (V.tr_tavern_intro !== true) return false;
    V.tr_tavern_contract = true;
    return true;
}
window.trBrewSignContract = trBrewSignContract;

/**
 * 用途：开始酿造一批酒。
 * 职责：仅负责校验、扣料、入队与结果码，不负责界面渲染。
 * 参数：recipeId（string）配方 id；isAged（boolean）是否走陈酿。
 * 返回：trSetActionResult 写入的结果对象；配方不存在、桶位不足、原料不足时返回对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写 V.tr_brew 的 queue，扣减原料库存。
 * 前提：setup.trBrew 与 setup.trBrewCask 已定义。
 * 风险：桶位判定取队列长度，队列里被清洗掉的批次会改变判定结果。
 */
function trBrewStart(recipeId, isAged) {
    const brew = trBrewEnsure();
    const recipeQuote = trBrewQuoteLive(recipeId);
    if (!recipeQuote) return trSetActionResult("brew.noRecipe");

    const caskConfig = setup.trBrewCask;

    let batchId = recipeId;
    if (isAged) {
        const busyCaskCount = brew.fineBusy;
        if (brew.caskCount <= 0) return trSetActionResult("brew.noCask");
        if (brew.caskCount <= busyCaskCount) return trSetActionResult("brew.caskBusy");
        batchId = `fine:${recipeId}`;
    }

    const kegCount = trBrewKegCount();
    if (brew.queue.length >= kegCount) {
        if (kegCount === 0) return trSetActionResult("brew.noKeg");
        return trSetActionResult("brew.kegsBusy", { kegs: kegCount });
    }

    const missingIngredients = [];
    for (const ingredient of recipeQuote.ings) {
        const availableAmount = trBrewIngredientCount(ingredient.key);
        if (availableAmount >= ingredient.count) continue;

        const lackingAmount = ingredient.count - availableAmount;
        missingIngredients.push({ cn_name: ingredient.cn_name, lack: lackingAmount });
    }
    if (missingIngredients.length > 0) return trSetActionResult("brew.missing", { missing: missingIngredients });
    if (!trBrewTakeIngredients(recipeQuote.ings)) return trSetActionResult("brew.takeFail");

    let fermentDays = setup.trBrew.fermentDays;
    if (isAged) fermentDays += caskConfig.extraDays;

    const bottleCount = setup.trBrew.bottlesPerBatch;
    const startDay = trToday();
    const readyDay = startDay + fermentDays;

    const newBatch = { id: batchId, readyDay, count: bottleCount };
    if (isAged) newBatch.fine = true;
    brew.queue.push(newBatch);

    if (isAged) {
        return trSetActionResult("brew.startedFine", {
            cn_name: recipeQuote.cn_name,
            extraDays: caskConfig.extraDays,
            days: fermentDays,
            bottles: bottleCount,
        });
    }
    return trSetActionResult("brew.started", {
        cn_name: recipeQuote.cn_name,
        days: fermentDays,
        bottles: bottleCount,
    });
}
window.trBrewStart = trBrewStart;

/**
 * 用途：用木材箍一只陈酿桶。
 * 职责：仅负责桶数与木材的变更，不负责界面与提示文案。
 * 参数：无。
 * 返回：结果对象；已达上限或木材不足时返回对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写 brew.caskCount，扣减木料库存。
 * 前提：setup.trBrewCask 与 setup.trBrewCaskMax 已定义。
 * 风险：无。
 */
function trBrewMakeCask() {
    const brew = trBrewEnsure();
    const caskConfig = setup.trBrewCask;
    if (brew.caskCount >= setup.trBrewCaskMax) return trSetActionResult("cask.full");
    if (!trBrewTakeWood(caskConfig.need)) return trSetActionResult("cask.noWood", { need: caskConfig.need });

    const newCaskCount = brew.caskCount + 1;
    brew.caskCount = newCaskCount;
    return trSetActionResult("cask.made", { count: newCaskCount });
}
window.trBrewMakeCask = trBrewMakeCask;

/**
 * 用途：用木材做一只发酵桶。
 * 职责：仅负责桶数与木材的变更，不负责界面。
 * 参数：无。
 * 返回：结果对象；已达上限或木材不足时返回对应结果码且不改存档。
 * 异常：不抛出。
 * 副作用：写 V.keg_counts，扣减木料库存。
 * 前提：setup.trBrew 已定义。
 * 风险：无。
 */
function trBrewMakeKeg() {
    const brewConfig = setup.trBrew;
    trBrewEnsure();

    const kegCount = trBrewKegCount();
    if (kegCount >= brewConfig.maxKegs) return trSetActionResult("keg.max", { max: brewConfig.maxKegs });
    if (!trBrewTakeWood(brewConfig.kegWood)) return trSetActionResult("keg.noWood", { need: brewConfig.kegWood });

    const newKegCount = kegCount + 1;
    V.keg_counts = newKegCount;
    return trSetActionResult("keg.made", { count: newKegCount });
}
window.trBrewMakeKeg = trBrewMakeKeg;

/**
 * 用途：结算已到期批次、发放待付款并把当日计数归零。
 * 职责：仅处理出桶与结算，不负责提示文案与显示时机。
 * 参数：force（boolean）为真时跳过“今天已结算”的判定，默认 false。
 * 返回：本次发放的便士数；已结算过或没有待付款时返回 0。
 * 异常：不抛出。
 * 副作用：写 V.tr_brew 的 queue、stock、计数与 settledDay，写 V.money。
 * 前提：window.Time 已初始化。
 * 风险：force 为真时不受 settledDay 保护，若 pending 未归零会重复发放。
 */
function trBrewSettle(force = false) {
    const brew = trBrewEnsure();
    const today = trToday();
    const midnight = window.Time.date.midnight.timeStamp;

    const alreadySettledToday = brew.settledDay >= midnight;
    if (!force && alreadySettledToday) return 0;

    const readyBatches = [];
    const pendingBatches = [];
    for (const queuedBatch of brew.queue) {
        const isReady = queuedBatch.readyDay <= today;
        if (isReady) readyBatches.push(queuedBatch);
        else pendingBatches.push(queuedBatch);
    }
    brew.queue = pendingBatches;

    let market = null;
    if (readyBatches.length > 0) market = trBrewMarket();

    let harvestedBottles = 0;
    const harvestedNames = [];
    for (const readyBatch of readyBatches) {
        const newAmount = trStockAdd("brew", readyBatch.id, readyBatch.count);
        harvestedBottles += readyBatch.count;

        const batchQuote = trBrewQuoteLive(readyBatch.id, market);
        harvestedNames.push(batchQuote.cn_name);
    }

    brew.lastHarvestBottles = harvestedBottles;
    const uniqueNames = [...new Set(harvestedNames)];
    brew.lastHarvestNames = uniqueNames.join("、");

    brew.lastSoldToday = brew.soldToday;
    brew.soldToday = 0;

    const payout = brew.pending;
    brew.lastPayout = payout;
    if (payout > 0) trMoneyAdd(payout);
    brew.pending = 0;
    brew.settledDay = midnight;
    return payout;
}
window.trBrewSettle = trBrewSettle;

// 注册三个框架事件：跨天结算、结算通知、作坊入口与阁楼路径标记。
// trBrewSettle 自身按 settledDay 幂等，重复触发不重复发放。
maplebirch.define("mod.brew", {
    dependencies: [],
    // 注册每日结算，并在时间事件未触发的页面上补算结算通知。
    Init() {
        maplebirch.dynamic.regTimeEvent("onDay", "tr:brewDaily", {
            action: () => trBrewSettle(),
        });

        // 结算通知在渲染层显示一次后推进游标。时间事件未触发时（读档、跳天），
        // 该分支补算一次并同样推进游标。
        maplebirch.dynamic.regStateEvent("gate", "tr:dailySettlement", {
            output: "trBrewPayoutNotice",
            cond: () => {
                const brew = trBrewEnsure();
                const midnight = window.Time.date.midnight.timeStamp;
                const needsSettlement = midnight > brew.settledDay;

                const noticeCursor = brew.noticeShownDay;
                const hasUnshownSettlement = brew.settledDay > noticeCursor;
                const hasSomethingToReport = brew.lastHarvestBottles > 0
                    || brew.lastPayout > 0
                    || brew.lastSoldToday > 0;
                const needsNotice = hasUnshownSettlement && hasSomethingToReport;

                return needsSettlement || needsNotice;
            },
            action: () => {
                trBrewSettle();
                const brew = trBrewEnsure();
                brew.noticeShownDay = brew.settledDay;
            },
            priority: 20,
        });

        // 作坊挂在原版阁楼段落，阁楼层本身没有其他内容。
        maplebirch.dynamic.regStateEvent("append", "tr:loftWorkshop", {
            output: "trLoftWorkshop",
            cond: () => true,
            extra: { passage: ["Orphanage Loft"] },
        });

        // 原版阁楼要靠一次随机家庭事件才解锁路径。此处只记录该路径已通，
        // 阁楼的其他支线（厨房、实验室、Whitney 的布置）各有条件，不在此处理。
        maplebirch.dynamic.regStateEvent("gate", "tr:loftKnown", {
            cond: () => V.loft_known !== 1,
            action: () => {
                V.loft_known = 1;
                if (V.loft_upgrade === undefined) V.loft_upgrade = 0;
            },
            priority: 6,
        });
    },
});

