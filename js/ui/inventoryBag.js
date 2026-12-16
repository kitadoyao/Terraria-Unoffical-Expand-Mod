// 背包浮层的行数据。所有分类返回同一种行：{ icon, cn_name, n }，
// 图标缺失时的首字母标记与 tooltip 由 <<trBagGrid>> 从 cn_name 得出。
// 行内的 n 是 twee 侧的约定字段名，js 内部一律叫 amount。


/**
 * 用途：生成背包里成品酒的行数据。
 * 职责：仅读取库存并组装行，不负责浮层渲染与排序。
 * 参数：无。
 * 返回：行对象数组 { icon, cn_name, n }；没有成品时返回空数组。
 * 异常：不抛出。
 * 副作用：无。trBrewEnsure 会就地清洗存档。
 * 前提：trBrewQuote 已定义。
 * 风险：行字段 n 是 twee 侧的约定名，与 js 内部的 amount 不同名。
 */
function trBagBrew() {
    const bagRows = [];
    for (const recipeId of trStockIds("brew")) {
        const amount = trStockGet("brew", recipeId);
        if (amount <= 0) continue;

        const recipeQuote = trBrewQuote(recipeId);
        if (!recipeQuote) continue;

        const iconKey = recipeQuote.icon;
        bagRows.push({ icon: trBagIcon(iconKey), cn_name: recipeQuote.cn_name, n: amount });
    }
    return bagRows;
}
window.trBagBrew = trBagBrew;

/**
 * 用途：生成背包里在酿酒的行数据。
 * 职责：仅读取队列并组装行，不负责排序。
 * 参数：无。
 * 返回：行对象数组 { cn_name, left, count }；队列为空时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：left 为负数时被压到 0，已过期的批次显示为“0 天”而不是已被收取。
 */
function trBagBrewPending() {
    const brewQueue = trBrewEnsure().queue;
    const today = trToday();
    const bagRows = [];
    for (const queuedBatch of brewQueue) {
        if (queuedBatch.count <= 0) continue;

        const recipeQuote = trBrewQuote(queuedBatch.id);
        if (!recipeQuote) continue;

        const readyDay = trNum(queuedBatch.readyDay, today);
        const remainingDays = readyDay - today;
        const clampedDays = Math.max(0, remainingDays);

        bagRows.push({
            cn_name: recipeQuote.cn_name,
            left: clampedDays,
            count: queuedBatch.count,
        });
    }
    return bagRows;
}
window.trBagBrewPending = trBagBrewPending;

/**
 * 用途：建立腌菜配方 id 到报价的索引。
 * 职责：仅组装索引，不负责过滤与展示。
 * 参数：无。
 * 返回：以配方 id 为键的报价对象表。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：trPickleRecipes 与 trPickleQuote 已定义。
 * 风险：每次调用都重算全部报价，配方多时开销重复。
 */
function trBagPickleIndex() {
    const quoteIndex = {};
    for (const recipe of trPickleRecipes()) {
        const recipeQuote = trPickleQuote(recipe.id);
        if (!recipeQuote) continue;
        quoteIndex[recipe.id] = recipeQuote;
    }
    return quoteIndex;
}
window.trBagPickleIndex = trBagPickleIndex;

/**
 * 用途：生成背包里矿石与金属锭的行数据。
 * 职责：仅合并两张分表并按持有量过滤，不负责分类与排序。
 * 参数：无。
 * 返回：行对象数组 { icon, cn_name, n }，先矿石后金属锭；两表都空时返回空数组。
 * 异常：不抛出。
 * 副作用：经 trSmeltEnsure 补齐 V.tr_smelt。
 * 前提：setup.trSmeltOre 与 setup.trIngot 已加载。
 * 风险：图标取配置里的原图路径，不经 trBagIcon 解析，图缺失表现为裂图而不是首字标记。
 */
function trBagOre() {
    const bagRows = [];

    for (const ore of trSmeltOres()) {
        const amount = trStockGet("ore", ore.id);
        if (amount <= 0) continue;
        bagRows.push({ icon: ore.icon, cn_name: ore.cn_name, n: amount });
    }

    for (const ingot of trSmeltIngots()) {
        const amount = trStockGet("ingot", ingot.id);
        if (amount <= 0) continue;
        bagRows.push({ icon: ingot.icon, cn_name: ingot.cn_name, n: amount });
    }
    return bagRows;
}
window.trBagOre = trBagOre;

/**
 * 用途：生成背包里建筑材料与石料的行数据。
 * 职责：只读 stone 分类并按 materials 表组装行，不负责建筑消耗。
 * 参数：无。
 * 返回：石头有存量时返回一行 { icon, cn_name, n }，否则返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trRanch 已加载。
 * 风险：图标走 trBagIcon，需要图标登记表里有 stone。
 */
function trBagStone() {
    const bagRows = [];
    for (const material of setup.trRanch.MATERIALS) {
        const amount = trStockGet("stone", material.id);
        if (amount <= 0) continue;
        bagRows.push({ icon: material.icon, cn_name: material.cn_name, n: amount });
    }
    return bagRows;
}
window.trBagStone = trBagStone;

/**
 * 用途：生成背包里宝石的行数据。
 * 职责：仅读宝石清单并按持有量组装，不负责计价与买卖。
 * 参数：无。
 * 返回：行对象数组 { icon, cn_name, n }；一颗宝石也没有时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trMineGem.LIST 与图标解析表已加载。
 * 风险：图标键经 trBagIcon 解析，白名单外的键会拼出可能不存在的路径。
 */
function trBagGem() {
    const bagRows = [];
    for (const gem of setup.trMineGem.LIST) {
        const amount = trStockGet("gem", gem.id);
        if (amount <= 0) continue;
        bagRows.push({ icon: trBagIcon(gem.id), cn_name: gem.cn_name, n: amount });
    }
    return bagRows;
}
window.trBagGem = trBagGem;

/**
 * 用途：生成背包里晶洞的行数据。
 * 职责：只读晶洞库存并组装一行，不负责开启与出售。
 * 参数：无。
 * 返回：晶洞有存量时返回一行 { icon, cn_name, n }，否则返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trGeode 已加载。
 * 风险：图标走 trBagIcon，需要图标登记表里有 geode。
 */
function trBagGeode() {
    const amount = trGeodeCount();
    if (amount <= 0) return [];
    return [{ icon: trBagIcon("geode"), cn_name: setup.trGeode.cn_name, n: amount }];
}
window.trBagGeode = trBagGeode;

/**
 * 用途：生成背包里玻璃的行数据。
 * 职责：仅读玻璃存档并按持有量组装，不负责计价，也不负责彩绘玻璃。
 * 参数：无。
 * 返回：一行的数组 { icon, cn_name, n }；一块玻璃也没有时返回空数组。
 * 异常：不抛出。
 * 副作用：读取统一库存层 pane 分类。
 * 前提：setup.trGlass 已加载。
 * 风险：图标取配置里的原图路径，不经 trBagIcon 解析，图缺失表现为裂图而不是首字标记。
 */
function trBagGlass() {
    const pane = setup.trGlass.pane;
    const amount = trStockGet("pane", "pane");
    if (amount < 1) return [];

    return [{ icon: pane.icon, cn_name: pane.cn_name, n: amount }];
}
window.trBagGlass = trBagGlass;

/**
 * 用途：生成背包里彩绘玻璃的行数据。
 * 职责：仅按表读十种彩绘玻璃并按持有量组装，不负责计价与出售。
 * 参数：无。
 * 返回：行对象数组 { icon, cn_name, n }；一块彩绘玻璃也没有时返回空数组。
 * 异常：不抛出。
 * 副作用：读取统一库存层 stained 分类。
 * 前提：setup.trStainedGlass.LIST 与图标解析表已加载。
 * 风险：图标键经 trBagIcon 解析，白名单外的键会拼出可能不存在的路径。
 */
function trBagStained() {
    const bagRows = [];
    for (const entry of setup.trStainedGlass.LIST) {
        const amount = trStockGet("stained", entry.id);
        if (amount <= 0) continue;
        bagRows.push({ icon: trBagIcon(entry.icon), cn_name: entry.cn_name, n: amount });
    }
    return bagRows;
}
window.trBagStained = trBagStained;

/**
 * 用途：生成背包里某类腌菜成品的行数据。
 * 职责：仅按成品类型过滤并组装，不负责在制批次。
 * 参数：kind（string）成品类型，取 "pickle" 或 "jam"。
 * 返回：行对象数组 { icon, cn_name, n }；无匹配时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：kind 与配方表的 kind 字段取值一致。
 * 风险：kind 没有校验，传错值得到空数组而不报错。
 */
function trBagPickle(kind) {
    const quoteIndex = trBagPickleIndex();
    const bagRows = [];
    for (const recipeId of trStockIds("pickle")) {
        const amount = trStockGet("pickle", recipeId);
        if (amount <= 0) continue;

        const recipeQuote = quoteIndex[recipeId];
        if (!recipeQuote) continue;
        if (recipeQuote.kind !== kind) continue;

        const iconKey = trPickleIconKey(recipeId, recipeQuote);
        bagRows.push({ icon: trBagIcon(iconKey), cn_name: recipeQuote.cn_name, n: amount });
    }
    return bagRows;
}
window.trBagPickle = trBagPickle;

/**
 * 用途：生成背包里某类腌菜在制批次的行数据。
 * 职责：仅读取 ready 队列并组装，不负责成品。
 * 参数：kind（string）成品类型，取 "pickle" 或 "jam"。
 * 返回：行对象数组 { cn_name, left, count }；无匹配时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：kind 与配方表的 kind 字段取值一致。
 * 风险：kind 没有校验，传错值得到空数组而不报错。
 */
function trBagPicklePending(kind) {
    const pickle = trPickleEnsure();
    const quoteIndex = trBagPickleIndex();
    const today = trToday();
    const bagRows = [];
    for (const pendingBatch of pickle.ready) {
        if (pendingBatch.count <= 0) continue;

        const recipeQuote = quoteIndex[pendingBatch.id];
        if (!recipeQuote) continue;
        if (recipeQuote.kind !== kind) continue;

        const readyDay = trNum(pendingBatch.day, today);
        const remainingDays = readyDay - today;
        const clampedDays = Math.max(0, remainingDays);

        bagRows.push({
            cn_name: recipeQuote.cn_name,
            left: clampedDays,
            count: pendingBatch.count,
        });
    }
    return bagRows;
}
window.trBagPicklePending = trBagPicklePending;

/**
 * 用途：生成背包里酿酒原料的行数据。
 * 职责：仅列出属于酿酒原料且有存量的物产，不负责木料与其余林地物产。
 * 参数：无。
 * 返回：行对象数组 { icon, cn_name, n }。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：trBrewAllIngredients 已定义。
 * 风险：只列原料，木料与林地物产由 trBagForest 负责。
 */
function trBagMaterial() {
    const allowedIngredients = trBrewAllIngredients();
    const bagRows = [];
    for (const itemKey of Object.keys(allowedIngredients)) {
        const amount = trFoodCount(itemKey);
        if (amount <= 0) continue;

        const ingredientConfig = allowedIngredients[itemKey];
        bagRows.push({ icon: trBagIcon(itemKey), cn_name: ingredientConfig.cn_name, n: amount });
    }
    return bagRows;
}
window.trBagMaterial = trBagMaterial;

/**
 * 用途：生成背包里林地物产的行数据。
 * 职责：仅列出林地配置中不属于酿酒原料且有存量的物产。
 * 参数：无。
 * 返回：行对象数组 { icon, cn_name, n }。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestGoods 已定义。
 * 风险：既是林地物产又是酿酒原料的条目归原料那张表，此处不重复列出。
 */
function trBagForest() {
    const forestGoods = setup.trForestGoods;
    const allowedIngredients = trBrewAllIngredients();
    const bagRows = [];
    for (const itemKey of Object.keys(forestGoods)) {
        if (allowedIngredients[itemKey]) continue;

        const amount = trStockCount(itemKey);
        if (amount <= 0) continue;

        const goodsConfig = forestGoods[itemKey];
        bagRows.push({ icon: trBagIcon(itemKey), cn_name: goodsConfig.cn_name, n: amount });
    }
    return bagRows;
}
window.trBagForest = trBagForest;

/**
 * 用途：把一段 twee 标记渲染成 DOM 片段。
 * 职责：仅负责渲染与错误捕获，不负责插入位置。
 * 参数：markup（string）twee 标记文本。
 * 返回：渲染出的 DOM 片段；渲染失败或抛错时返回 null。
 * 异常：不抛出，异常在内部捕获后输出到控制台。
 * 副作用：调用 window.Wikifier.wikifyEval，失败时写 console.warn。
 * 前提：window.Wikifier 已初始化。
 * 风险：捕获后仅输出 warn，界面表现为按钮缺失且没有可见提示。
 */
function trRenderMarkup(markup) {
    try {
        return window.Wikifier.wikifyEval(markup);
    } catch (error) {
        const errorMessage = error && error.message;
        console.warn("[TR] 背包浮层:", errorMessage);
        return null;
    }
}
window.trRenderMarkup = trRenderMarkup;

let trBagBootstrapAttempted = false;

/**
 * 用途：取得侧栏按钮容器 #terraMainButtonList。
 * 职责：仅在容器缺失时做一次引导渲染来取得容器，不负责插入按钮。
 * 参数：无。
 * 返回：容器元素；尚不可用时返回 null。
 * 异常：不抛出。
 * 副作用：可能向 body 追加 #trBagBootstrap，并把 trBagBootstrapAttempted 置为真。
 * 前提：document 已就绪。
 * 风险：引导只尝试一次，失败后只能靠 MutationObserver 再次触发，期间按钮不显示。
 */
function trFindButtonList() {
    const existingList = document.getElementById("terraMainButtonList");
    if (existingList) return existingList;

    const captionDiv = document.getElementById("storyCaptionDiv");
    if (!captionDiv) return null;
    if (trBagBootstrapAttempted) return null;
    if (!window.Wikifier) return null;

    trBagBootstrapAttempted = true;
    const renderedMarkup = trRenderMarkup("<<terraMainButton>>");
    if (!renderedMarkup) return null;
    if (!renderedMarkup.firstChild) return null;

    const bootstrapHolder = document.createElement("div");
    bootstrapHolder.id = "trBagBootstrap";
    bootstrapHolder.appendChild(renderedMarkup);
    document.body.appendChild(bootstrapHolder);

    return document.getElementById("terraMainButtonList");
}
window.trFindButtonList = trFindButtonList;

/**
 * 用途：把背包按钮插入侧栏按钮容器。
 * 职责：仅负责插入与去重，不负责容器的创建。
 * 参数：无。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：向 DOM 追加 #trBagButton。
 * 前提：window.Wikifier 已初始化。
 * 风险：容器未就绪时静默返回，按钮延后出现。
 */
function trMountButtonItem() {
    if (!window.Wikifier) return;
    if (document.getElementById("trBagButton")) return;

    const buttonList = trFindButtonList();
    if (!buttonList) return;

    const buttonItem = trRenderMarkup("<<trBagButtonItem>>");
    if (!buttonItem) return;
    buttonList.appendChild(buttonItem);
}
window.trMountButtonItem = trMountButtonItem;

/**
 * 用途：监听页面结构变化，在换页重建侧栏后重新插入按钮。
 * 职责：仅负责监听与合帧调度，不负责插入逻辑。
 * 参数：无。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：注册 MutationObserver，按动画帧调用 trMountButtonItem。
 * 前提：document.body 存在。
 * 风险：子树立监听覆盖整页，长页面回调频率高，靠动画帧合帧压低插入次数。
 */
function trWatchCaption() {
    let frameQueued = false;
    /**
     * 用途：把插入挂件排到下一次动画帧，一帧内的多次变更只插一次。
     * 职责：只做合帧与排队，不判断页面是否已有挂件，也不做插入。
     * 参数：无。
     * 返回：无。
     * 异常：不抛出。requestAnimationFrame 缺失时报错来自原版页面。
     * 副作用：写闭包内的 frameQueued，注册一次 requestAnimationFrame。
     * 前提：在浏览器环境调用，trWatchCaption 的闭包已建立。
     * 风险：合帧标志只在帧回调里复位，帧回调被丢弃时标志恒为真，后续变更都不会插入；页面转入后台可能出现该情形，回到前台需新的变更触发。
     */
    const scheduleMount = () => {
        if (frameQueued) return;
        frameQueued = true;
        window.requestAnimationFrame(() => {
            frameQueued = false;
            trMountButtonItem();
        });
    };

    const observer = new window.MutationObserver(scheduleMount);
    observer.observe(document.body, { childList: true, subtree: true });
}
window.trWatchCaption = trWatchCaption;

/**
 * 用途：打开背包浮层。
 * 职责：仅负责替换浮层内容，不负责容器的开关。
 * 参数：无。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：替换原版浮层容器的内容。
 * 前提：原版浮层容器存在。
 * 风险：依赖 maplebirchReplace 的段落名，段落改名后浮层内容为空。
 */
function trBagOverlayBox() {
    trRenderMarkup("<<maplebirchReplace 'trBagOverlay' 'customize'>>");
}
window.trBagOverlayBox = trBagOverlayBox;

let trBagWatcherStarted = false;

/**
 * 用途：启动按钮挂载的观察者。
 * 职责：仅负责一次性启动，不负责停止。
 * 参数：无。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：置 trBagWatcherStarted，注册 MutationObserver。
 * 前提：document.body 存在。
 * 风险：没有停止入口，热重载会累积观察者。
 */
function trStartWatcher() {
    if (trBagWatcherStarted) return;
    if (!document.body) return;
    trBagWatcherStarted = true;
    trWatchCaption();
}
window.trStartWatcher = trStartWatcher;

if (document.body) trStartWatcher();
else document.addEventListener("DOMContentLoaded", trStartWatcher);

const trBagCanRegisterModule = typeof maplebirch !== "undefined"
    && maplebirch
    && typeof maplebirch.define === "function";

// 有框架时登记模块，让 Init 再启动一次观察者；没有框架时只靠上面的 DOM 时机启动。
if (trBagCanRegisterModule) {
    maplebirch.define("mod.bag", {
        dependencies: [],
        // 框架就绪后由 Init 再启动一次挂件观察，与页面 DOM 时机的启动互为补充。
        Init() {
            if (typeof trStockBoot === "function") trStockBoot();
            trStartWatcher();
        },
    });
} else {
    console.warn("[TR] 背包浮层: 没找到 maplebirch.define，跳过模块登记。");
}
