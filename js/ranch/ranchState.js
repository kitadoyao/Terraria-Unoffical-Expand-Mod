// 牧场运行状态。建筑、动物、产物与挤奶机都放在 V.tr_ranch。
// 所有入口先调用 trRanchEnsure，再按需调用 trRanchSettle 结算日期与产出。

/**
 * 用途：补齐牧场存档结构并迁移羽毛的临时存放。
 * 职责：只修结构、数值与旧字段，不做每日产出结算。
 * 参数：无。
 * 返回：V.tr_ranch 本体。
 * 异常：不抛出。
 * 副作用：写 V.tr_ranch，必要时把临时羽毛转入 V.bird.materials.feathers。
 * 前提：setup.trRanch 已加载。
 * 风险：首次创建时 lastProductionDay 取今天，不会追补创建前的产出。
 */
function trRanchEnsure() {
    if (!trIsPlainObject(V.tr_ranch)) V.tr_ranch = {};
    const ranch = V.tr_ranch;
    const hasTime = typeof window !== "undefined" && window.Time && Number.isFinite(window.Time.days);
    const today = hasTime ? Math.floor(window.Time.days) : 0;

    if (!trIsPlainObject(ranch.buildings)) ranch.buildings = {};
    for (const buildingId of Object.keys(setup.trRanch.BUILDINGS)) {
        if (!trIsPlainObject(ranch.buildings[buildingId])) {
            ranch.buildings[buildingId] = { level: 0, pending: null };
        }
        const buildingState = ranch.buildings[buildingId];
        if (!Number.isFinite(buildingState.level)) buildingState.level = 0;
        buildingState.level = Math.max(0, Math.min(setup.trRanch.BUILDINGS[buildingId].levels.length, Math.floor(buildingState.level)));
        if (buildingState.pending !== null && !trIsPlainObject(buildingState.pending)) buildingState.pending = null;
    }

    if (!Array.isArray(ranch.animals)) ranch.animals = [];
    ranch.animals = ranch.animals.filter(animal => trIsPlainObject(animal) && setup.trRanch.ANIMALS[animal.id]);
    for (const animal of ranch.animals) {
        const def = setup.trRanch.ANIMALS[animal.id];
        animal.kind = def.kind;
        if (!Number.isFinite(animal.matureDay)) animal.matureDay = today + def.matureDays;
        if (animal.id === "cow" && !["male", "female"].includes(animal.hallucination)) {
            animal.hallucination = Math.random() < 0.5 ? "male" : "female";
        }
    }

    if (!trIsPlainObject(ranch.products)) ranch.products = {};
    for (const productId of Object.keys(setup.trRanch.PRODUCTS)) {
        ranch.products[productId] = Math.max(0, Math.min(setup.trRanch.PRODUCT_CAP, trCountInt(ranch.products[productId], 0)));
    }
    if (!Number.isFinite(ranch.lastProductionDay)) ranch.lastProductionDay = today;
    if (!Number.isFinite(ranch.feathers)) ranch.feathers = 0;
    if (!Array.isArray(ranch.completed)) ranch.completed = [];
    if (typeof ranch.milkingMachine !== "boolean") ranch.milkingMachine = false;
    if (typeof ranch.architectSeen !== "boolean") ranch.architectSeen = false;

    if (ranch.feathers > 0 && V.bird && trIsPlainObject(V.bird.materials)) {
        V.bird.materials.feathers = trNum(V.bird.materials.feathers, 0) + ranch.feathers;
        ranch.feathers = 0;
    }

    return ranch;
}
window.trRanchEnsure = trRanchEnsure;

/**
 * 用途：取某类建筑当前能容纳的动物数。
 * 职责：按建筑等级查容量，不检查待完成升级。
 * 参数：kind（string）"poultry" 或 "livestock"。
 * 返回：容量整数；尚未建相应建筑时为 0。
 * 异常：不抛出。
 * 副作用：经 trRanchEnsure 补齐牧场存档。
 * 前提：setup.trRanch 已加载。
 * 风险：未知 kind 按 livestock 处理，调用方只传配置里的两类。
 */
function trRanchCapacity(kind) {
    const ranch = trRanchEnsure();
    const buildingId = kind === "poultry" ? "coop" : "barn";
    const buildingDef = setup.trRanch.BUILDINGS[buildingId];
    const buildingState = ranch.buildings[buildingId];
    if (!buildingDef || !buildingState || buildingState.level < 1) return 0;
    const levelDef = buildingDef.levels[buildingState.level - 1];
    return levelDef ? levelDef.capacity : 0;
}
window.trRanchCapacity = trRanchCapacity;

/**
 * 用途：统计某类动物当前数量。
 * 职责：只按配置 kind 计数，不区分成熟状态。
 * 参数：kind（string）"poultry" 或 "livestock"。
 * 返回：动物数量。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：牧场存档已就绪。
 * 风险：未知 kind 返回 0。
 */
function trRanchCountKind(kind) {
    const ranch = trRanchEnsure();
    return ranch.animals.filter(animal => setup.trRanch.ANIMALS[animal.id].kind === kind).length;
}
window.trRanchCountKind = trRanchCountKind;

function trRanchCountAnimal(animalId) {
    const ranch = trRanchEnsure();
    return ranch.animals.filter(animal => animal.id === animalId).length;
}
window.trRanchCountAnimal = trRanchCountAnimal;

function trRanchWoodIds() {
    return setup.trForestShop.filter(row => row.kind === "wood").map(row => row.id);
}
window.trRanchWoodIds = trRanchWoodIds;

/**
 * 用途：统计任意木材的总段数。
 * 职责：只汇总森林木料库存，不处理原版花园。
 * 参数：无。
 * 返回：木料总段数。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：setup.trForestShop 已加载。
 * 风险：只认货架上的木料类型，非法或已删除的木料库存不计入。
 */
function trRanchWoodCount() {
    let total = 0;
    for (const woodId of trRanchWoodIds()) total += trStockGet("goods", woodId);
    return total;
}
window.trRanchWoodCount = trRanchWoodCount;

function trRanchStoneCount() {
    return trStockGet("stone", "stone");
}
window.trRanchStoneCount = trRanchStoneCount;

function trRanchTakeWood(amount) {
    let remaining = trCountInt(amount, 0);
    for (const woodId of trRanchWoodIds()) {
        if (remaining <= 0) break;
        const take = Math.min(trStockGet("goods", woodId), remaining);
        if (take > 0 && trStockTake("goods", woodId, take)) remaining -= take;
    }
    return remaining <= 0;
}
window.trRanchTakeWood = trRanchTakeWood;

function trRanchTakeStone(amount) {
    return trStockTake("stone", "stone", trCountInt(amount, 0));
}
window.trRanchTakeStone = trRanchTakeStone;

function trRanchAddProduct(productId, amount) {
    const ranch = trRanchEnsure();
    const added = trCountInt(amount, 0);
    if (!added || !setup.trRanch.PRODUCTS[productId]) return 0;
    ranch.products[productId] = Math.min(setup.trRanch.PRODUCT_CAP, trNum(ranch.products[productId], 0) + added);
    return ranch.products[productId];
}
window.trRanchAddProduct = trRanchAddProduct;

function trRanchProductCount(productId) {
    return trNum(trRanchEnsure().products[productId], 0);
}
window.trRanchProductCount = trRanchProductCount;

/**
 * 用途：处理一只动物在某个游戏日的产出。
 * 职责：只按动物种类、成熟日和当前幻觉状态写入产物，不处理成熟日以前的日子。
 * 参数：ranch（object）已补齐的牧场对象；day（number）要处理的那一天。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 ranch.products。
 * 前提：动物配置含 product，牛可带 hallucination 变体。
 * 风险：鸭子羽毛概率与牛的幻觉变体使用 Math.random，结果不固定。
 */
function trRanchProduceDay(ranch, day) {
    for (const animal of ranch.animals) {
        const def = setup.trRanch.ANIMALS[animal.id];
        if (!def) continue;
        if (trNum(animal.matureDay, day + 1) > day) continue;

        let productId = def.product;
        if (animal.id === "cow" && trNum(V.hallucinations, 0) >= 1) {
            productId = animal.hallucination === "female" ? "bottle_of_breast_milk" : "bottle_of_semen";
        }
        trRanchAddProduct(productId, 1);

        if (animal.id === "duck") {
            const chance = def.featherChance === undefined ? setup.trRanch.FEATHER_CHANCE : def.featherChance;
            if (Math.random() < chance) trRanchAddProduct("feathers", 3);
        }
    }
}
window.trRanchProduceDay = trRanchProduceDay;

/**
 * 用途：结算建筑施工完工与动物每日产出。
 * 职责：从 lastProductionDay 的下一天补算到今天；只写本模块状态与产物。
 * 参数：无。
 * 返回：牧场对象。
 * 异常：不抛出。
 * 副作用：提升建筑等级、清空 pending、追加 completed、写 products 与 lastProductionDay。
 * 前提：V.tr_ranch 已可创建，Time 已初始化。
 * 风险：长期未访问会一次补算多个游戏日；产物到 PRODUCT_CAP 后不再增加。
 */
function trRanchSettle() {
    const ranch = trRanchEnsure();
    const today = trToday();

    for (const buildingId of Object.keys(setup.trRanch.BUILDINGS)) {
        const buildingState = ranch.buildings[buildingId];
        if (!buildingState.pending) continue;
        if (trNum(buildingState.pending.doneDay, today + 1) > today) continue;

        const buildingDef = setup.trRanch.BUILDINGS[buildingId];
        const pending = buildingState.pending;
        buildingState.level = Math.max(buildingState.level, trNum(pending.level, buildingState.level + 1));
        buildingState.level = Math.min(buildingState.level, buildingDef.levels.length);
        ranch.completed.push(pending.name || buildingDef.cn_name);
        buildingState.pending = null;
    }

    let lastDay = trNum(ranch.lastProductionDay, today);
    if (lastDay > today) {
        lastDay = today;
        ranch.lastProductionDay = today;
    } else if (lastDay < today) {
        for (let day = lastDay + 1; day <= today; day += 1) trRanchProduceDay(ranch, day);
        ranch.lastProductionDay = today;
    }
    return ranch;
}
window.trRanchSettle = trRanchSettle;

function trRanchTakeCompleted() {
    const ranch = trRanchEnsure();
    const completed = Array.isArray(ranch.completed) ? ranch.completed.slice() : [];
    ranch.completed = [];
    return completed;
}
window.trRanchTakeCompleted = trRanchTakeCompleted;

function trRanchBuildingOffers() {
    const ranch = trRanchEnsure();
    const today = trToday();
    const offers = [];

    for (const buildingId of Object.keys(setup.trRanch.BUILDINGS)) {
        const def = setup.trRanch.BUILDINGS[buildingId];
        const state = ranch.buildings[buildingId];
        const current = state.level > 0 ? def.levels[state.level - 1] : null;
        const next = state.level < def.levels.length ? def.levels[state.level] : null;

        offers.push({
            id: buildingId,
            cn_name: def.cn_name,
            kind: def.kind,
            icon: buildingId === "coop" ? "img/misc/icon/chicken.png" : "img/misc/icon/barn.png",
            level: state.level,
            currentName: current ? current.name : "未建造",
            capacity: current ? current.capacity : 0,
            pending: state.pending ? {
                name: state.pending.name,
                level: state.pending.level,
                daysLeft: Math.max(0, trNum(state.pending.doneDay, today) - today),
            } : null,
            next: next ? {
                level: next.level, name: next.name, capacity: next.capacity,
                wood: next.wood, stone: next.stone, money: next.money, days: next.days,
            } : null,
        });
    }
    return offers;
}
window.trRanchBuildingOffers = trRanchBuildingOffers;

function trRanchBuild(buildingId) {
    const ranch = trRanchEnsure();
    trRanchSettle();
    const def = setup.trRanch.BUILDINGS[buildingId];
    if (!def) return trSetActionResult("ranch.noBuilding", { cn_name: "" });

    const state = ranch.buildings[buildingId];
    if (state.pending) return trSetActionResult("ranch.busy", { cn_name: def.cn_name });
    const next = state.level < def.levels.length ? def.levels[state.level] : null;
    if (!next) return trSetActionResult("ranch.max", { cn_name: def.cn_name });

    if (trRanchWoodCount() < next.wood) {
        return trSetActionResult("ranch.needWood", { cn_name: next.name, need: next.wood, have: trRanchWoodCount() });
    }
    if (trRanchStoneCount() < next.stone) {
        return trSetActionResult("ranch.needStone", { cn_name: next.name, need: next.stone, have: trRanchStoneCount() });
    }
    if (trMoney() < next.money) {
        return trSetActionResult("ranch.needMoney", { cn_name: next.name, need: next.money, cash: trMoney() });
    }

    trRanchTakeWood(next.wood);
    trRanchTakeStone(next.stone);
    trMoneySpend(next.money);
    const today = trToday();
    state.pending = {
        level: next.level,
        name: next.name,
        startDay: today,
        doneDay: today + next.days,
        days: next.days,
    };
    return trSetActionResult("ranch.buildStarted", {
        cn_name: next.name,
        days: next.days,
        wood: next.wood,
        stone: next.stone,
        cost: next.money,
    });
}
window.trRanchBuild = trRanchBuild;

function trRanchAnimalRows(kind) {
    const ranch = trRanchEnsure();
    const today = trToday();
    const rows = [];

    for (const def of Object.values(setup.trRanch.ANIMALS)) {
        if (def.kind !== kind) continue;
        const animals = ranch.animals.filter(animal => animal.id === def.id);
        const young = animals.filter(animal => trNum(animal.matureDay, today) > today).length;
        rows.push({
            id: def.id,
            cn_name: def.cn_name,
            icon: `img/misc/icon/${def.id}.png`,
            total: animals.length,
            young: young,
            mature: animals.length - young,
            matureDays: def.matureDays,
            productName: setup.trRanch.PRODUCTS[def.product].cn_name,
        });
    }
    return rows;
}
window.trRanchAnimalRows = trRanchAnimalRows;

function trRanchAnimalShopRows() {
    const ranch = trRanchEnsure();
    const rows = [];

    for (const def of Object.values(setup.trRanch.ANIMALS)) {
        const capacity = trRanchCapacity(def.kind);
        const used = trRanchCountKind(def.kind);
        const buildingId = def.kind === "poultry" ? "coop" : "barn";
        rows.push({
            id: def.id,
            cn_name: def.cn_name,
            icon: `img/misc/icon/${def.id}.png`,
            kind: def.kind,
            price: def.price,
            matureDays: def.matureDays,
            productName: setup.trRanch.PRODUCTS[def.product].cn_name,
            owned: trRanchCountAnimal(def.id),
            capacity: capacity,
            used: used,
            buildingName: setup.trRanch.BUILDINGS[buildingId].cn_name,
            canBuy: capacity > 0 && used < capacity,
        reason: capacity <= 0 ? "没有栏位" : (used >= capacity ? "栏位已满" : ""),
        });
    }
    return rows;
}
window.trRanchAnimalShopRows = trRanchAnimalShopRows;

function trRanchProductIcon(productId) {
    const iconPaths = {
        chicken_egg: "img/misc/icon/tending/chicken-egg.png",
        bird_egg: "img/misc/icon/tending/bird-egg.png",
        feathers: "img/misc/icon/bird-tower/feather.png",
        bottle_of_milk: "img/misc/icon/tending/milk.png",
        bottle_of_semen: "img/misc/icon/tending/semenbottle.png",
        bottle_of_breast_milk: "img/misc/icon/tending/breastmilk.png",
        truffle: "img/misc/icon/tending/truffle.png",
    };
    return iconPaths[productId] || "";
}
window.trRanchProductIcon = trRanchProductIcon;

function trRanchBuyAnimal(animalId) {
    const ranch = trRanchEnsure();
    trRanchSettle();
    const def = setup.trRanch.ANIMALS[animalId];
    if (!def) return trSetActionResult("ranch.noAnimal", { cn_name: "" });

    const capacity = trRanchCapacity(def.kind);
    const used = trRanchCountKind(def.kind);
    const buildingId = def.kind === "poultry" ? "coop" : "barn";
    const buildingName = setup.trRanch.BUILDINGS[buildingId].cn_name;
    if (capacity <= 0) return trSetActionResult("ranch.noBuilding", { cn_name: def.cn_name, building: buildingName });
    if (used >= capacity) return trSetActionResult("ranch.full", { cn_name: def.cn_name, building: buildingName, capacity: capacity });
    if (trMoney() < def.price) return trSetActionResult("smelt.poor", { cn_name: def.cn_name, need: def.price, cash: trMoney() });

    trMoneySpend(def.price);
    const animal = {
        id: def.id,
        kind: def.kind,
        matureDay: trToday() + def.matureDays,
    };
    if (def.id === "cow") animal.hallucination = Math.random() < 0.5 ? "male" : "female";
    ranch.animals.push(animal);

    return trSetActionResult("ranch.bought", {
        cn_name: def.cn_name,
        count: 1,
        cost: def.price,
        matureDays: def.matureDays,
        building: buildingName,
        have: used + 1,
        capacity: capacity,
    });
}
window.trRanchBuyAnimal = trRanchBuyAnimal;

function trRanchDeviancyEnough() {
    if (typeof hasSexStat === "function") {
        try { return hasSexStat("deviancy", 4); } catch (error) { /* fall through */ }
    }
    return trNum(V.deviancy, 0) >= setup.trRanch.MACHINE_DEVIANCY;
}
window.trRanchDeviancyEnough = trRanchDeviancyEnough;

function trRanchMachineShopInfo() {
    const ranch = trRanchEnsure();
    trRanchSettle();
    const hasCow = trRanchCountAnimal("cow") > 0;
    const deviancyEnough = trRanchDeviancyEnough();
    return {
        owned: ranch.milkingMachine,
        price: setup.trRanch.MACHINE_PRICE,
        hasCow: hasCow,
        deviancyEnough: deviancyEnough,
        canBuy: !ranch.milkingMachine && hasCow && deviancyEnough,
    };
}
window.trRanchMachineShopInfo = trRanchMachineShopInfo;

function trRanchBuyMilkingMachine() {
    const ranch = trRanchEnsure();
    trRanchSettle();
    if (ranch.milkingMachine) return trSetActionResult("ranch.machineOwned", {});
    if (trRanchCountAnimal("cow") < 1) return trSetActionResult("ranch.machineNoCows", {});
    if (!trRanchDeviancyEnough()) return trSetActionResult("ranch.machineLowDeviancy", {});
    if (trMoney() < setup.trRanch.MACHINE_PRICE) {
        return trSetActionResult("smelt.poor", { need: setup.trRanch.MACHINE_PRICE, cash: trMoney() });
    }
    trMoneySpend(setup.trRanch.MACHINE_PRICE);
    ranch.milkingMachine = true;
    return trSetActionResult("ranch.machineBought", { price: setup.trRanch.MACHINE_PRICE });
}
window.trRanchBuyMilkingMachine = trRanchBuyMilkingMachine;

function trRanchAddFoodstuff(itemId, amount) {
    const added = trCountInt(amount, 0);
    if (!added) return 0;
    if (!trIsPlainObject(V.foodstuff)) V.foodstuff = {};
    if (!trIsPlainObject(V.foodstuff[itemId])) V.foodstuff[itemId] = { amount: 0 };
    V.foodstuff[itemId].amount = trNum(V.foodstuff[itemId].amount, 0) + added;
    return V.foodstuff[itemId].amount;
}
window.trRanchAddFoodstuff = trRanchAddFoodstuff;

/**
 * 用途：把牧场产物收进原版库存。
 * 职责：按产物类型转移数量，并施加护理、异种癖与恶魔转化点数。
 * 参数：productId（string）setup.trRanch.PRODUCTS 的键。
 * 返回：实际收下的数量。
 * 异常：不抛出。
 * 副作用：清空对应产物；写 V.foodstuff、V.bird.materials.feathers、V.tending、V.deviancy、V.demonbuild。
 * 前提：产物库存存在。
 * 风险：每类产物每次只收一次护理加成；瓶装精液/母乳按瓶数增加异种癖与恶魔点数。
 */
function trRanchHarvest(productId) {
    const ranch = trRanchEnsure();
    trRanchSettle();
    const count = trNum(ranch.products[productId], 0);
    if (count < 1) return 0;
    const info = setup.trRanch.PRODUCTS[productId];
    if (!info) return 0;

    if (info.special === "feathers") {
        if (V.bird && trIsPlainObject(V.bird.materials)) {
            V.bird.materials.feathers = trNum(V.bird.materials.feathers, 0) + count;
        } else {
            ranch.feathers = trNum(ranch.feathers, 0) + count;
        }
    } else {
        trRanchAddFoodstuff(productId, count);
    }
    ranch.products[productId] = 0;

    if (V.statFreeze !== true) {
        V.tending = Math.min(1000, trNum(V.tending, 0) + 2);
        if (info.lewd) {
            V.deviancy = Math.min(100, Math.max(0, trNum(V.deviancy, 0) + count));
            V.demonbuild = Math.min(100, Math.max(0, trNum(V.demonbuild, 0) + count));
        }
    }
    trSetActionResult("ranch.harvested", { cn_name: info.cn_name, count: count, lewd: info.lewd === true });
    return count;
}
window.trRanchHarvest = trRanchHarvest;

function trRanchFeathersCount() {
    const ranch = trRanchEnsure();
    const birdFeathers = V.bird && trIsPlainObject(V.bird.materials) ? trNum(V.bird.materials.feathers, 0) : 0;
    return birdFeathers + trNum(ranch.feathers, 0);
}
window.trRanchFeathersCount = trRanchFeathersCount;

/**
 * 用途：在已购挤奶机上自我挤奶。
 * 职责：按原版阈值分瓶，直接写原版瓶装产物，不进入牧场待收库存。
 * 参数：kind（string）"breast" 或 "penis"。
 * 返回：{ ok, amount, bottles, reason }。
 * 异常：不抛出。
 * 副作用：扣 V.milk_amount 或 V.semen_amount，写瓶装产物与产出统计。
 * 前提：挤奶机已购置。
 * 风险：奶量不足 1000 时不产生瓶子，这部分按原版混合处理思路不再保留。
 */
function trRanchSelfMilk(kind) {
    const ranch = trRanchEnsure();
    if (!ranch.milkingMachine) return { ok: false, amount: 0, bottles: 0, reason: "ranch.noMachine" };

    if (kind === "breast") {
        if (V.settings && V.settings.breastFeedingEnabled === false) return { ok: false, amount: 0, bottles: 0, reason: "ranch.noMilk" };
        if (trNum(V.lactating, 0) !== 1 || trNum(V.milk_amount, 0) < 1) return { ok: false, amount: 0, bottles: 0, reason: "ranch.noMilk" };

        const amount = Math.trunc(trNum(V.milk_amount, 0) / 2);
        if (amount < 1) return { ok: false, amount: 0, bottles: 0, reason: "ranch.noMilk" };
        V.milk_amount = Math.max(0, trNum(V.milk_amount, 0) - amount);
        V.milk_produced_stat = trNum(V.milk_produced_stat, 0) + amount;
        const bottles = Math.trunc(amount / 1000);
        if (bottles > 0) trRanchAddFoodstuff("bottle_of_breast_milk", bottles);
        return { ok: true, amount: amount, bottles: bottles };
    }

    if (kind === "penis") {
        if (!V.player || !V.player.penisExist) return { ok: false, amount: 0, bottles: 0, reason: "ranch.noPenis" };
        if (typeof playerChastity === "function" && playerChastity("penis")) return { ok: false, amount: 0, bottles: 0, reason: "ranch.chastity" };
        const amount = Math.trunc(trNum(V.semen_amount, 0) / 2);
        if (amount < 1) return { ok: false, amount: 0, bottles: 0, reason: "ranch.noSemen" };
        V.semen_amount = Math.max(0, trNum(V.semen_amount, 0) - amount);
        V.semen_produced_stat = trNum(V.semen_produced_stat, 0) + amount;
        const bottles = Math.trunc(amount / 1000);
        if (bottles > 0) trRanchAddFoodstuff("bottle_of_semen", bottles);
        return { ok: true, amount: amount, bottles: bottles };
    }

    return { ok: false, amount: 0, bottles: 0, reason: "ranch.noMilk" };
}
window.trRanchSelfMilk = trRanchSelfMilk;
