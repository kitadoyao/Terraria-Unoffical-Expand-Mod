// 炼药系统：瓶装水、炼药桌配方、药效计时与格威兰的地下室。
// 药剂数量直接走顶层变量，以对齐依赖模组的 terraPotion / terraBuff 接口。


function trAlchemyEnsure() {
    if (!trIsPlainObject(V.tr_alchemy)) V.tr_alchemy = {};
    const alchemy = trEnsureFields(V.tr_alchemy, [
        ["accident", "bool", false],
        ["basement", "bool", false],
        ["herbSeen", "bool", false],
        ["blockedNight", "num", -1],
        ["staminaArmed", "bool", false],
        ["staminaActive", "bool", false],
        ["staminaExpire", "num", 0],
        ["staminaBlock", "bool", false],
        ["staminaMouth", "nonneg", 1],
        ["staminaBreasts", "nonneg", 1],
        ["staminaBottoms", "nonneg", 1],
        ["staminaGenitals", "nonneg", 1],
        ["ironArmed", "bool", false],
        ["ironActive", "bool", false],
        ["ironExpire", "num", 0],
        ["ironBlock", "bool", false],
        ["ironLevel", "num", 0],
        ["regenExpire", "num", 0],
        ["regenLastTick", "num", 0],
        ["flipperExpire", "num", 0],
        ["flipperDelta", "num", 0],
        ["gillsExpire", "num", 0],
    ]);

    for (const potion of Object.values(setup.trAlchemy.POTIONS)) {
        if (!Number.isFinite(V[potion.id])) V[potion.id] = 0;
    }
    return alchemy;
}
window.trAlchemyEnsure = trAlchemyEnsure;

function trAlchemyNow() {
    const now = window.Time && window.Time.date ? window.Time.date.timeStamp : 0;
    return Number.isFinite(now) ? now : 0;
}
window.trAlchemyNow = trAlchemyNow;

function trAlchemySecondsPerMinute() {
    return window.TimeConstants && Number.isFinite(window.TimeConstants.secondsPerMinute)
        ? window.TimeConstants.secondsPerMinute
        : 60;
}
window.trAlchemySecondsPerMinute = trAlchemySecondsPerMinute;

function trAlchemyExpireAt(hours) {
    const now = trAlchemyNow();
    try {
        if (window.DateTime && window.Time && window.Time.date) {
            return new window.DateTime(window.Time.date).addHours(hours).timeStamp;
        }
    } catch (error) {
        // Fall through to the seconds-based calculation.
    }
    return now + hours * 3600;
}
window.trAlchemyExpireAt = trAlchemyExpireAt;

function trAlchemyKnowsGwylan() {
    return Boolean(
        V.forest_shop_intro
        || V.gwylan_rescue
        || V.gwylan_cafe_intro
        || V.gwylan_hunt_intro
        || (Array.isArray(V.gwylanTalked) && V.gwylanTalked.length > 0)
    );
}
window.trAlchemyKnowsGwylan = trAlchemyKnowsGwylan;

function trAlchemyHerbCount(herbId) {
    return trCountInt(V[herbId], 0);
}
window.trAlchemyHerbCount = trAlchemyHerbCount;

function trAlchemyAnyHerbCount() {
    for (const herb of setup.trAlchemy.HERBS) {
        if (trAlchemyHerbCount(herb.id) > 0) return true;
    }
    return false;
}
window.trAlchemyAnyHerbCount = trAlchemyAnyHerbCount;

function trAlchemyHasCollectedHerb() {
    const alchemy = trAlchemyEnsure();
    if (trAlchemyAnyHerbCount()) {
        alchemy.herbSeen = true;
        return true;
    }
    return alchemy.herbSeen === true;
}
window.trAlchemyHasCollectedHerb = trAlchemyHasCollectedHerb;

function trAlchemyAccidentDue() {
    const alchemy = trAlchemyEnsure();
    if (alchemy.accident) return false;
    if (!window.Time || window.Time.dayState !== "night") return false;
    return trAlchemyKnowsGwylan() && trAlchemyHasCollectedHerb();
}
window.trAlchemyAccidentDue = trAlchemyAccidentDue;

function trAlchemyStartAccident() {
    const alchemy = trAlchemyEnsure();
    alchemy.accident = true;
    alchemy.basement = true;
    alchemy.blockedNight = -1;
}
window.trAlchemyStartAccident = trAlchemyStartAccident;

function trAlchemyBlockNight() {
    trAlchemyEnsure().blockedNight = trToday();
}
window.trAlchemyBlockNight = trAlchemyBlockNight;

function trAlchemyBasementBlocked() {
    const alchemy = trAlchemyEnsure();
    return trNum(alchemy.blockedNight, -1) === trToday() && window.Time && window.Time.dayState === "night";
}
window.trAlchemyBasementBlocked = trAlchemyBasementBlocked;

function trAlchemyBaseFoodCount(itemKey) {
    if (!trIsPlainObject(V.foodstuff) || !trIsPlainObject(V.foodstuff[itemKey])) return 0;
    return trCountInt(V.foodstuff[itemKey].amount, 0);
}
window.trAlchemyBaseFoodCount = trAlchemyBaseFoodCount;

function trAlchemyTakeBaseFood(itemKey) {
    if (!trIsPlainObject(V.foodstuff) || !trIsPlainObject(V.foodstuff[itemKey])) return false;
    const count = trCountInt(V.foodstuff[itemKey].amount, 0);
    if (count < 1) return false;
    V.foodstuff[itemKey].amount = count - 1;
    return true;
}
window.trAlchemyTakeBaseFood = trAlchemyTakeBaseFood;

function trAlchemyWaterCount() {
    let count = trStockGet("water", setup.trAlchemy.WATER.id);
    for (const substitute of setup.trAlchemy.WATER_SUBSTITUTES) {
        count += trAlchemyBaseFoodCount(substitute.key);
    }
    return count;
}
window.trAlchemyWaterCount = trAlchemyWaterCount;

function trAlchemyTakeWater() {
    if (trStockTake("water", setup.trAlchemy.WATER.id, 1)) return true;
    for (const substitute of setup.trAlchemy.WATER_SUBSTITUTES) {
        if (trAlchemyTakeBaseFood(substitute.key)) return true;
    }
    return false;
}
window.trAlchemyTakeWater = trAlchemyTakeWater;

function trAlchemyBottleCount() {
    return trStockGet(setup.trAlchemy.BOTTLE.cat, setup.trAlchemy.BOTTLE.id);
}
window.trAlchemyBottleCount = trAlchemyBottleCount;

function trAlchemyCraftGlassBottle() {
    if (!trStockTake("pane", "pane", 1)) return false;
    trStockAdd("bottle", "glass_bottle", 1);
    return true;
}
window.trAlchemyCraftGlassBottle = trAlchemyCraftGlassBottle;

function trAlchemyFillWater() {
    if (!trStockTake("bottle", "glass_bottle", 1)) return false;
    trStockAdd("water", "bottled_water", 1);
    return true;
}
window.trAlchemyFillWater = trAlchemyFillWater;

function trAlchemyBuyWater(amount = 1) {
    const quantity = Math.max(1, trCountInt(amount, 1));
    const cost = quantity * setup.trAlchemy.WATER_PRICE;
    if (trMoney() < cost) return false;
    trMoneySpend(cost);
    trStockAdd("water", "bottled_water", quantity);
    return true;
}
window.trAlchemyBuyWater = trAlchemyBuyWater;

function trAlchemyPotions() {
    return Object.values(setup.trAlchemy.POTIONS);
}
window.trAlchemyPotions = trAlchemyPotions;

function trAlchemyTakeFish() {
    const fish = setup.trAlchemy.FISH;
    const count = trCountInt(V[fish.id], 0);
    if (count < 1) return false;
    V[fish.id] = count - 1;
    return true;
}
window.trAlchemyTakeFish = trAlchemyTakeFish;

function trAlchemyMushroomCount() {
    return trAlchemyBaseFoodCount(setup.trAlchemy.MUSHROOM.id);
}
window.trAlchemyMushroomCount = trAlchemyMushroomCount;

function trAlchemyTakeMushroom() {
    return trAlchemyTakeBaseFood(setup.trAlchemy.MUSHROOM.id);
}
window.trAlchemyTakeMushroom = trAlchemyTakeMushroom;

function trAlchemyCoralCount() {
    const coral = setup.trAlchemy.CORAL;
    return trStockGet(coral.cat, coral.id);
}
window.trAlchemyCoralCount = trAlchemyCoralCount;

function trAlchemyTakeCoral() {
    const coral = setup.trAlchemy.CORAL;
    return trStockTake(coral.cat, coral.id, 1);
}
window.trAlchemyTakeCoral = trAlchemyTakeCoral;

function trAlchemyOreCount() {
    return trStockGet("ore", "iron") + trStockGet("ore", "lead");
}
window.trAlchemyOreCount = trAlchemyOreCount;

function trAlchemyTakeOre() {
    if (trStockTake("ore", "iron", 1)) return true;
    return trStockTake("ore", "lead", 1);
}
window.trAlchemyTakeOre = trAlchemyTakeOre;

// 配方比单纯的道具表更适合保留为显式分支，避免把“铁矿石或铅矿石”写成两条独立配方。
function trAlchemyRecipeSpec(key) {
    switch (key) {
        case "stamina": return { fish: 1, herbs: ["Blinkroot"] };
        case "iron": return { herbs: ["Daybloom"], ore: 1 };
        case "regen": return { herbs: ["Daybloom"], mushroom: 1 };
        case "flipper": return { herbs: ["Shiverthorn", "Waterleaf"] };
        case "gills": return { herbs: ["Waterleaf"], coral: 1 };
        default: return null;
    }
}
window.trAlchemyRecipeSpec = trAlchemyRecipeSpec;

function trAlchemyCanBrew(key) {
    const spec = trAlchemyRecipeSpec(key);
    if (!spec) return false;
    if (trAlchemyWaterCount() < 1) return false;
    if (spec.fish && trCountInt(V[setup.trAlchemy.FISH.id], 0) < spec.fish) return false;
    if (spec.mushroom && trAlchemyMushroomCount() < spec.mushroom) return false;
    if (spec.coral && trAlchemyCoralCount() < spec.coral) return false;
    if (spec.ore && trAlchemyOreCount() < spec.ore) return false;

    for (const herbId of spec.herbs || []) {
        if (trAlchemyHerbCount(herbId) < 1) return false;
    }
    return true;
}
window.trAlchemyCanBrew = trAlchemyCanBrew;

function trAlchemyTakeRecipe(key) {
    const spec = trAlchemyRecipeSpec(key);
    if (!spec || !trAlchemyCanBrew(key)) return false;

    trAlchemyTakeWater();
    if (spec.fish) trAlchemyTakeFish();
    if (spec.mushroom) trAlchemyTakeMushroom();
    if (spec.coral) trAlchemyTakeCoral();
    if (spec.ore) trAlchemyTakeOre();
    for (const herbId of spec.herbs || []) {
        V[herbId] = Math.max(0, trAlchemyHerbCount(herbId) - 1);
    }
    return true;
}
window.trAlchemyTakeRecipe = trAlchemyTakeRecipe;

function trAlchemyIngredientRows(key) {
    const spec = trAlchemyRecipeSpec(key);
    if (!spec) return [];

    const waterIcons = trShopIcon("bottled-water", "瓶装水")
        + trShopIcon("breast-milk", "瓶装母乳")
        + trShopIcon("semenbottle", "瓶装精液");
    const rows = [{
        key: "water",
        cn_name: "瓶装水／瓶装母乳／瓶装精液",
        need: 1,
        have: trAlchemyWaterCount(),
        iconHtml: waterIcons,
    }];

    if (spec.fish) {
        const fish = setup.trAlchemy.FISH;
        rows.push({
            key: fish.id,
            cn_name: fish.cn_name,
            need: spec.fish,
            have: trCountInt(V[fish.id], 0),
            iconHtml: trShopIcon(fish.icon, fish.cn_name),
        });
    }
    for (const herbId of spec.herbs || []) {
        const herb = setup.trAlchemy.HERBS.find(candidate => candidate.id === herbId);
        rows.push({
            key: herbId,
            cn_name: herb ? herb.cn_name : herbId,
            need: 1,
            have: trAlchemyHerbCount(herbId),
            iconHtml: herb ? trShopIcon(herb.icon, herb.cn_name) : "",
        });
    }
    if (spec.mushroom) {
        const mushroom = setup.trAlchemy.MUSHROOM;
        rows.push({
            key: mushroom.id,
            cn_name: mushroom.cn_name,
            need: spec.mushroom,
            have: trAlchemyMushroomCount(),
            iconHtml: trShopIcon(mushroom.icon, mushroom.cn_name),
        });
    }
    if (spec.coral) {
        const coral = setup.trAlchemy.CORAL;
        rows.push({
            key: coral.id,
            cn_name: coral.cn_name,
            need: spec.coral,
            have: trAlchemyCoralCount(),
            iconHtml: trShopIcon(coral.icon, coral.cn_name),
        });
    }
    if (spec.ore) {
        rows.push({
            key: "ore",
            cn_name: "铁矿石或铅矿石",
            need: spec.ore,
            have: trAlchemyOreCount(),
            iconHtml: trShopIcon("iron-ore", "铁矿石") + trShopIcon("lead-ore", "铅矿石"),
        });
    }
    return rows;
}
window.trAlchemyIngredientRows = trAlchemyIngredientRows;

function trAlchemyBrew(key) {
    const potion = setup.trAlchemy.POTIONS[key];
    if (!potion) return null;
    if (!trAlchemyTakeRecipe(key)) return trSetActionResult("alchemy.lack", { cn_name: potion.cn_name });
    V[potion.id] = trCountInt(V[potion.id], 0) + 1;
    return trSetActionResult("alchemy.brewed", { cn_name: potion.cn_name });
}
window.trAlchemyBrew = trAlchemyBrew;

function trAlchemyPotionStatus(key) {
    const alchemy = trAlchemyEnsure();
    const now = trAlchemyNow();
    if (key === "stamina") return alchemy.staminaActive ? "active" : (alchemy.staminaArmed ? "armed" : "");
    if (key === "iron") return alchemy.ironActive ? "active" : (alchemy.ironArmed ? "armed" : "");
    if (key === "regen") return alchemy.regenExpire > now ? "active" : "";
    if (key === "flipper") return alchemy.flipperExpire > now ? "active" : "";
    if (key === "gills") return alchemy.gillsExpire > now ? "active" : "";
    return "";
}
window.trAlchemyPotionStatus = trAlchemyPotionStatus;

function trAlchemyPotionRows() {
    const rows = [];
    for (const potion of Object.values(setup.trAlchemy.POTIONS)) {
        const count = trCountInt(V[potion.id], 0);
        if (count < 1) continue;
        rows.push({
            key: potion.key,
            icon: potion.iconPath,
            cn_name: potion.cn_name,
            n: count,
            status: trAlchemyPotionStatus(potion.key),
        });
    }
    return rows;
}
window.trAlchemyPotionRows = trAlchemyPotionRows;

function trAlchemySupplyRows() {
    const supplyRows = [];
    const bottleCount = trStockGet(setup.trAlchemy.BOTTLE.cat, setup.trAlchemy.BOTTLE.id);
    const waterCount = trStockGet(setup.trAlchemy.WATER.cat, setup.trAlchemy.WATER.id);
    if (bottleCount > 0) {
        supplyRows.push({
            icon: setup.trAlchemy.BOTTLE.path,
            cn_name: setup.trAlchemy.BOTTLE.cn_name,
            n: bottleCount,
        });
    }
    if (waterCount > 0) {
        supplyRows.push({
            icon: setup.trAlchemy.WATER.path,
            cn_name: setup.trAlchemy.WATER.cn_name,
            n: waterCount,
        });
    }
    for (const substitute of setup.trAlchemy.WATER_SUBSTITUTES) {
        const count = trAlchemyBaseFoodCount(substitute.key);
        if (count > 0) {
            supplyRows.push({
                icon: trResolveIcon(substitute.icon),
                cn_name: substitute.cn_name,
                n: count,
            });
        }
    }
    return supplyRows;
}
window.trAlchemySupplyRows = trAlchemySupplyRows;

function trAlchemyUsePotion(key) {
    const potion = setup.trAlchemy.POTIONS[key];
    if (!potion) return false;
    const count = trCountInt(V[potion.id], 0);
    if (count < 1) return false;

    const alchemy = trAlchemyEnsure();
    const now = trAlchemyNow();
    const inCombat = trNum(V.combat, 0) === 1;
    V[potion.id] = count - 1;

    if (key === "stamina") {
        if (!alchemy.staminaActive) {
            alchemy.staminaArmed = true;
            alchemy.staminaBlock = inCombat;
        }
        alchemy.staminaExpire = trAlchemyExpireAt(potion.hours);
        V.Stamina_Potion_countdown = potion.hours * 60;
    } else if (key === "iron") {
        if (!alchemy.ironActive) {
            alchemy.ironArmed = true;
            alchemy.ironBlock = inCombat;
        }
        alchemy.ironExpire = trAlchemyExpireAt(potion.hours);
        V.Iron_Potion_countdown = potion.hours * 60;
    } else if (key === "regen") {
        alchemy.regenExpire = trAlchemyExpireAt(potion.hours);
        alchemy.regenLastTick = now;
        V.Regen_Potion_countdown = potion.hours * 60;
    } else if (key === "flipper") {
        if (alchemy.flipperDelta <= 0) {
            const before = trNum(V.swimmingskill, 0);
            V.swimmingskill = before + 100;
            alchemy.flipperDelta = Math.max(0, trNum(V.swimmingskill, 0) - before);
        }
        alchemy.flipperExpire = trAlchemyExpireAt(potion.hours);
        V.Flipper_Potion_countdown = potion.hours * 60;
    } else if (key === "gills") {
        alchemy.gillsExpire = trAlchemyExpireAt(potion.hours);
        V.Gills_Potion_countdown = potion.hours * 60;
    }
    return true;
}
window.trAlchemyUsePotion = trAlchemyUsePotion;

function trAlchemyApplyStamina() {
    const alchemy = trAlchemyEnsure();
    alchemy.staminaMouth = Math.max(1, trNum(V.mouthsensitivity, 1));
    alchemy.staminaBreasts = Math.max(1, trNum(V.breastsensitivity, 1));
    alchemy.staminaBottoms = Math.max(1, trNum(V.bottomsensitivity, 1));
    alchemy.staminaGenitals = Math.max(1, trNum(V.genitalsensitivity, 1));
    V.mouthsensitivity = Math.max(1, alchemy.staminaMouth - 1);
    V.breastsensitivity = Math.max(1, alchemy.staminaBreasts - 1);
    V.bottomsensitivity = Math.max(1, alchemy.staminaBottoms - 1);
    V.genitalsensitivity = Math.max(1, alchemy.staminaGenitals - 1);
    alchemy.staminaArmed = false;
    alchemy.staminaActive = true;
    alchemy.staminaBlock = false;
}
window.trAlchemyApplyStamina = trAlchemyApplyStamina;

function trAlchemyRestoreStamina() {
    const alchemy = trAlchemyEnsure();
    if (!alchemy.staminaActive) return;
    V.mouthsensitivity = Math.max(1, trNum(alchemy.staminaMouth, 1));
    V.breastsensitivity = Math.max(1, trNum(alchemy.staminaBreasts, 1));
    V.bottomsensitivity = Math.max(1, trNum(alchemy.staminaBottoms, 1));
    V.genitalsensitivity = Math.max(1, trNum(alchemy.staminaGenitals, 1));
    alchemy.staminaActive = false;
    alchemy.staminaArmed = false;
    alchemy.staminaExpire = 0;
    alchemy.staminaBlock = false;
    V.Stamina_Potion_countdown = 0;
}
window.trAlchemyRestoreStamina = trAlchemyRestoreStamina;

function trAlchemyApplyIron() {
    const alchemy = trAlchemyEnsure();
    alchemy.ironLevel = trNum(V.masochism_level, 0);
    V.masochism_level = Math.min(4, alchemy.ironLevel + 1);
    alchemy.ironArmed = false;
    alchemy.ironActive = true;
    alchemy.ironBlock = false;
}
window.trAlchemyApplyIron = trAlchemyApplyIron;

function trAlchemyRestoreIron() {
    const alchemy = trAlchemyEnsure();
    if (!alchemy.ironActive) return;
    V.masochism_level = Math.max(0, trNum(alchemy.ironLevel, 0));
    alchemy.ironActive = false;
    alchemy.ironArmed = false;
    alchemy.ironExpire = 0;
    alchemy.ironBlock = false;
    V.Iron_Potion_countdown = 0;
}
window.trAlchemyRestoreIron = trAlchemyRestoreIron;

function trAlchemyRestoreFlipper() {
    const alchemy = trAlchemyEnsure();
    if (alchemy.flipperDelta > 0) {
        V.swimmingskill = Math.max(0, trNum(V.swimmingskill, 0) - alchemy.flipperDelta);
    }
    alchemy.flipperDelta = 0;
    alchemy.flipperExpire = 0;
    V.Flipper_Potion_countdown = 0;
}
window.trAlchemyRestoreFlipper = trAlchemyRestoreFlipper;

function trAlchemyTick() {
    const alchemy = trAlchemyEnsure();
    const now = trAlchemyNow();
    if (now <= 0) return;
    const minute = trAlchemySecondsPerMinute();
    const combat = trNum(V.combat, 0) === 1;

    const staminaCountdown = Number.isFinite(V.Stamina_Potion_countdown) ? V.Stamina_Potion_countdown : null;
    if (alchemy.staminaActive) {
        if (staminaCountdown !== null && staminaCountdown <= 0) {
            trAlchemyRestoreStamina();
        } else {
            V.Stamina_Potion_countdown = 1;
        }
    } else if (alchemy.staminaArmed) {
        if (staminaCountdown !== null && staminaCountdown <= 0) {
            alchemy.staminaArmed = false;
            alchemy.staminaBlock = false;
            alchemy.staminaExpire = 0;
        } else if (now >= alchemy.staminaExpire) {
            alchemy.staminaArmed = false;
            alchemy.staminaBlock = false;
            alchemy.staminaExpire = 0;
            V.Stamina_Potion_countdown = 0;
        } else {
            V.Stamina_Potion_countdown = Math.max(1, Math.ceil((alchemy.staminaExpire - now) / minute));
        }
    }

    const ironCountdown = Number.isFinite(V.Iron_Potion_countdown) ? V.Iron_Potion_countdown : null;
    if (alchemy.ironActive) {
        if (ironCountdown !== null && ironCountdown <= 0) {
            trAlchemyRestoreIron();
        } else {
            V.Iron_Potion_countdown = 1;
        }
    } else if (alchemy.ironArmed) {
        if (ironCountdown !== null && ironCountdown <= 0) {
            alchemy.ironArmed = false;
            alchemy.ironBlock = false;
            alchemy.ironExpire = 0;
        } else if (now >= alchemy.ironExpire) {
            alchemy.ironArmed = false;
            alchemy.ironBlock = false;
            alchemy.ironExpire = 0;
            V.Iron_Potion_countdown = 0;
        } else {
            V.Iron_Potion_countdown = Math.max(1, Math.ceil((alchemy.ironExpire - now) / minute));
        }
    }

    const regenExpire = alchemy.regenExpire;
    if (regenExpire > 0) {
        if (Number.isFinite(V.Regen_Potion_countdown) && V.Regen_Potion_countdown <= 0) {
            alchemy.regenExpire = 0;
            V.Regen_Potion_countdown = 0;
        } else if (!combat && alchemy.regenLastTick > 0) {
            const until = Math.min(now, regenExpire);
            const elapsed = until - alchemy.regenLastTick;
            if (elapsed > 0) {
                const minutes = Math.floor(elapsed / minute);
                if (minutes > 0) {
                    V.pain = Math.max(0, trNum(V.pain, 0) - minutes * 2);
                    alchemy.regenLastTick += minutes * minute;
                }
            }
        } else if (combat) {
            alchemy.regenLastTick = now;
        }
        if (alchemy.regenExpire > 0 && now >= regenExpire) {
            alchemy.regenExpire = 0;
            V.Regen_Potion_countdown = 0;
        } else if (alchemy.regenExpire > 0) {
            V.Regen_Potion_countdown = Math.max(1, Math.ceil((regenExpire - now) / minute));
        }
    }

    if (alchemy.flipperDelta > 0) {
        if ((Number.isFinite(V.Flipper_Potion_countdown) && V.Flipper_Potion_countdown <= 0) || now >= alchemy.flipperExpire) {
            trAlchemyRestoreFlipper();
        } else {
            V.Flipper_Potion_countdown = Math.max(1, Math.ceil((alchemy.flipperExpire - now) / minute));
        }
    }

    if (alchemy.gillsExpire > 0) {
        if ((Number.isFinite(V.Gills_Potion_countdown) && V.Gills_Potion_countdown <= 0) || now >= alchemy.gillsExpire) {
            alchemy.gillsExpire = 0;
            V.Gills_Potion_countdown = 0;
        } else {
            V.Gills_Potion_countdown = Math.max(1, Math.ceil((alchemy.gillsExpire - now) / minute));
        }
    }
}
window.trAlchemyTick = trAlchemyTick;

function trAlchemyCombatSync() {
    const alchemy = trAlchemyEnsure();
    const now = trAlchemyNow();
    const inCombat = trNum(V.combat, 0) === 1;

    if (!inCombat) {
        if (alchemy.staminaActive) trAlchemyRestoreStamina();
        if (alchemy.ironActive) trAlchemyRestoreIron();
        alchemy.staminaBlock = false;
        alchemy.ironBlock = false;
        return;
    }

    if (alchemy.staminaArmed && !alchemy.staminaActive && !alchemy.staminaBlock && now < alchemy.staminaExpire) {
        trAlchemyApplyStamina();
    }
    if (alchemy.ironArmed && !alchemy.ironActive && !alchemy.ironBlock && now < alchemy.ironExpire) {
        trAlchemyApplyIron();
    }
}
window.trAlchemyCombatSync = trAlchemyCombatSync;

function trAlchemyGlassBottleRecipe() {
    if (typeof trAddRecipe !== "function") return;
    trAddRecipe("alchemy:glass_bottle", {
        cn_name: "玻璃瓶",
        des: "用一块玻璃切出的空瓶。",
        icon: "glass-bottle",
        crafting_station: ["keg"],
        detail: () => `现有 ${trAlchemyBottleCount()} 只`,
        ingredients: () => [trStockRow("pane", "pane", "玻璃", 1, "pane")],
        condition: () => true,
        craft: () => {
            if (!trAlchemyCraftGlassBottle()) return trSetActionResult("alchemy.lack", { cn_name: "玻璃瓶" });
            return trSetActionResult("alchemy.bottleMade");
        },
    });
}
window.trAlchemyGlassBottleRecipe = trAlchemyGlassBottleRecipe;

function trAlchemyPotionRecipes() {
    if (typeof trAddRecipe !== "function") return;
    for (const potion of Object.values(setup.trAlchemy.POTIONS)) {
        trAddRecipe("alchemy:" + potion.key, {
            cn_name: potion.cn_name,
            des: potion.buffDesc,
            icon: potion.icon,
            crafting_station: ["alchemy"],
            detail: () => potion.desc,
            ingredients: () => trAlchemyIngredientRows(potion.key),
            condition: () => trAlchemyEnsure().basement,
            craft: () => trAlchemyBrew(potion.key),
        });
    }
}
window.trAlchemyPotionRecipes = trAlchemyPotionRecipes;

function trAlchemyRegisterDependencyEntries() {
    if (trIsPlainObject(setup.terraPotion)) {
        for (const potion of Object.values(setup.trAlchemy.POTIONS)) {
            setup.terraPotion[potion.id] = {
                name: potion.id,
                cn_name: potion.cn_name,
                type: "potion",
                amount: V[potion.id] || 0,
                item_icon: potion.iconPath.replace(/^img\/misc\/icon\//, ""),
                buff_icon: potion.buffIcon,
                des: potion.desc,
                use: `<<run trAlchemyUsePotion('${potion.key}')>>`,
            };
        }
    }

    if (trIsPlainObject(setup.terraBuff)) {
        for (const potion of Object.values(setup.trAlchemy.POTIONS)) {
            setup.terraBuff[potion.id] = {
                name: potion.id,
                cn_name: potion.cn_name,
                variable_name: `${potion.id}_countdown`,
                des: potion.buffDesc,
                type: "positive",
                activated: V[`${potion.id}_countdown`] || 0,
                icon: potion.buffIcon,
            };
        }
    }

    if (trIsPlainObject(setup.terraRecipe)) {
        setup.terraRecipe.Glass_Bottle = {
            name: "Glass_Bottle",
            cn_name: "玻璃瓶",
            des: "用一块玻璃在工作台上切出的空瓶。",
            type: "material",
            icon: "items/Glass_Bottle.png",
            crafting_station: ["Work_Bench"],
            condition: () => true,
            ingredients: { tr_stock_pane_pane: 1 },
            ingredients_info: `<img class="icon" src="img/items/glass/glass.png">玻璃(1)`,
            craft: "<<run trAlchemyCraftGlassBottle()>>",
            crafting_info: "做成一只玻璃瓶。",
        };
    }
}
window.trAlchemyRegisterDependencyEntries = trAlchemyRegisterDependencyEntries;

if (trIsPlainObject(setup) && trIsPlainObject(setup.trAlchemy)) {
    if (trIsPlainObject(setup.trRecipe)) {
        trAlchemyGlassBottleRecipe();
        trAlchemyPotionRecipes();
    }
    trAlchemyRegisterDependencyEntries();
}

maplebirch.define("mod.alchemy", {
    dependencies: [],
    Init() {
        trAlchemyEnsure();
        if (typeof maplebirch.dynamic.regTimeEvent === "function") {
            maplebirch.dynamic.regTimeEvent("onMin", "tr:alchemyMinute", {
                action: () => trAlchemyTick(),
            });
        }
        if (typeof maplebirch.dynamic.regStateEvent === "function") {
            maplebirch.dynamic.regStateEvent("gate", "tr:alchemyGate", {
                cond: () => true,
                action: () => {
                    trAlchemyCombatSync();
                    trAlchemyTick();
                },
                priority: 20,
            });
        }
    },
});
