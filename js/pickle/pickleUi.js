// 灶台页需要的全部数据：每条配方一行，另附在坛、成品、代卖与摊位的数字。
// 可做的排在前面，同档按单价从高到低。


/**
 * 用途：生成配方的原料描述文本。
 * 职责：仅拼接名称与用量，不负责渲染。
 * 参数：ingredients（array）配方原料数组，元素含 cn_name、count 与可选的 alt。
 * 返回：以顿号连接的文本，替代料写作“主料×用量（或替代料名）”。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：替代料的用量不进入文本，只显示主料用量。
 */
function trDescribeIngredients(ingredients) {
    const ingredientTexts = [];
    for (const ingredient of ingredients) {
        if (ingredient.alt) {
            ingredientTexts.push(`${ingredient.cn_name}×${ingredient.count}（或${ingredient.alt.cn_name}）`);
            continue;
        }
        ingredientTexts.push(`${ingredient.cn_name}×${ingredient.count}`);
    }
    return ingredientTexts.join("、");
}
window.trDescribeIngredients = trDescribeIngredients;

/**
 * 用途：生成配方行数据。
 * 职责：仅负责组装与排序，不负责渲染。
 * 参数：无。
 * 返回：行对象数组，可做项在前，同档按单价降序。
 * 异常：不抛出。配方失效时 recipeQuote 为 null，读取 ings 抛 TypeError。
 * 副作用：无。
 * 前提：配方与报价可用。
 * 风险：每行都各调用一次 trPickleMaxMake 与 trPickleLackOf，报价被重复计算。
 */
function trBuildRecipeRows() {
    const recipeRows = [];
    for (const recipe of trPickleRecipes()) {
        const recipeQuote = trPickleQuote(recipe.id);
        const mainIngredient = recipeQuote.ings[0];

        recipeRows.push({
            id: recipeQuote.id,
            cn_name: recipeQuote.cn_name,
            kind: recipeQuote.kind,
            kindName: recipeQuote.kindName,
            days: recipeQuote.days,
            unit: recipeQuote.unit,
            needsJar: recipeQuote.needsJar,
            price: recipeQuote.price,
            per: trDescribeIngredients(recipeQuote.ings),
            max: trPickleMaxMake(recipe.id),
            mainName: mainIngredient.cn_name,
            mainHave: trBrewIngredientCount(mainIngredient.key),
            lackName: trPickleLackOf(recipe.id),
        });
    }

    recipeRows.sort((leftRow, rightRow) => {
        const leftCanMake = leftRow.max > 0;
        const rightCanMake = rightRow.max > 0;

        if (leftCanMake !== rightCanMake) {
            if (rightCanMake) return 1;
            return -1;
        }
        return rightRow.price - leftRow.price;
    });
    return recipeRows;
}
window.trBuildRecipeRows = trBuildRecipeRows;

/**
 * 用途：生成在炉批次的行数据。
 * 职责：仅负责剩余天数、单位与排序，不负责收取。
 * 参数：pickle（object）腌菜存档；today（number）当天序号。
 * 返回：行对象数组 { idx, cn_name, count, unit, left }，按剩余天数升序。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：pickle 由 trPickleEnsure 产出。
 * 风险：idx 取自动手时的行号，排序后与原始下标失配。
 */
function trBuildReadyRows(pickle, today) {
    const readyRows = [];
    for (const queuedBatch of pickle.ready) {
        const batchQuote = trPickleQuote(queuedBatch.id);

        const remainingDays = queuedBatch.day - today;
        const clampedDays = Math.max(0, remainingDays);

        readyRows.push({
            idx: readyRows.length,
            cn_name: batchQuote.cn_name,
            kind: batchQuote.kind,
            count: queuedBatch.count,
            unit: batchQuote.unit,
            left: clampedDays,
        });
    }

    readyRows.sort((leftRow, rightRow) => leftRow.left - rightRow.left);
    return readyRows;
}
window.trBuildReadyRows = trBuildReadyRows;

/**
 * 用途：生成成品库存的行数据。
 * 职责：仅列出有货条目并按数量降序，不负责出售。
 * 参数：pickle（object）腌菜存档。
 * 返回：行对象数组 { id, cn_name, count, price }。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trBuildStockRows(pickle) {
    const stockRows = [];
    for (const recipeId of trStockIds("pickle")) {
        const storedAmount = trStockGet("pickle", recipeId);
        if (storedAmount <= 0) continue;

        const recipeQuote = trPickleQuote(recipeId);
        stockRows.push({
            id: recipeId,
            cn_name: recipeQuote.cn_name,
            kind: recipeQuote.kind,
            count: storedAmount,
            unit: recipeQuote.unit,
            price: recipeQuote.price,
        });
    }

    stockRows.sort((leftRow, rightRow) => rightRow.count - leftRow.count);
    return stockRows;
}
window.trBuildStockRows = trBuildStockRows;

/**
 * 用途：生成代卖库存的行数据。
 * 职责：仅列出有量条目并按数量降序，不负责结算。
 * 参数：pickle（object）腌菜存档。
 * 返回：行对象数组 { id, cn_name, count }。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：无。
 */
function trBuildConsignRows(pickle) {
    const consignRows = [];
    for (const recipeId of trStockIds("consign")) {
        const consignedAmount = trStockGet("consign", recipeId);
        if (consignedAmount <= 0) continue;

        const recipeQuote = trPickleQuote(recipeId);
        consignRows.push({
            id: recipeId,
            cn_name: recipeQuote.cn_name,
            kind: recipeQuote.kind,
            count: consignedAmount,
            unit: recipeQuote.unit,
        });
    }

    consignRows.sort((leftRow, rightRow) => rightRow.count - leftRow.count);
    return consignRows;
}
window.trBuildConsignRows = trBuildConsignRows;

/**
 * 用途：给出灶台与烘干间两页需要的全部数据。
 * 职责：仅汇总各区块，不负责渲染与动作。
 * 参数：无。
 * 返回：含阶段、罐数、配方（按占罐与否分成 canned 与 dried）、在炉（ready 与其中的 driedReady）、成品、代卖、销量、摊位、罐价、档位与烘干机的对象。
 * 异常：不抛出。档位越界时 tierConfig 为 undefined，读取 count 抛 TypeError。
 * 副作用：无。
 * 前提：setup.trPickle、setup.trPickleSkillCaps 与 setup.trDryer 已定义。
 * 风险：档位表为空或越界时该页抛错并中断渲染。
 */
function trPickleUi() {
    const pickle = trPickleEnsure();
    const today = trToday();

    const skillCaps = setup.trPickleSkillCaps;
    const skillTier = trPickleSkillTier();
    const tierConfig = skillCaps[skillTier];

    const consignConfig = setup.trPickle.consign;
    const consignPercent = Math.round(consignConfig.rate * 100);

    const cannedRows = [];
    const driedRows = [];
    for (const recipeRow of trBuildRecipeRows()) {
        if (recipeRow.kind === "dried") driedRows.push(recipeRow);
        else cannedRows.push(recipeRow);
    }

    const readyRows = trBuildReadyRows(pickle, today);
    const driedReadyRows = [];
    for (const readyRow of readyRows) {
        if (readyRow.kind === "dried") driedReadyRows.push(readyRow);
    }

    return {
        stage: pickle.stage,
        jars: trStockGet("jars", "jars"),
        canned: cannedRows,
        dried: driedRows,
        ready: readyRows,
        driedReady: driedReadyRows,
        stock: trBuildStockRows(pickle),
        consign: trBuildConsignRows(pickle),
        sold: pickle.sold,
        // 摊位行只显示今日需求与剩余可售。
        stall: {
            demand: trPickleDemand(),
            left: trPickleStallLeft(),
        },
        jarPrice: setup.trPickle.jarPrice,
        jarPerBuy: setup.trPickle.jarsPerBuy,
        jarAfford: trPickleJarAfford(),
        skillCap: tierConfig.count,
        skillTier: tierConfig.cn_name,
        consignRate: consignPercent,
        consignPerDay: consignConfig.perDay,
        dryer: pickle.dryer,
        dryerCap: pickle.dryer * setup.trDryer.perMachine,
        dryerPerMachine: setup.trDryer.perMachine,
        dryerWood: setup.trDryer.wood,
        dryerRuby: setup.trDryer.ruby,
        dryerRubyHave: trCountInt(trStockGet("gem", "ruby"), 0),
        woodHave: trBrewWoodTotal(),
    };
}
window.trPickleUi = trPickleUi;

