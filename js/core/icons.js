// 图标路径的解析点。ImagePack 的文件名用连字符，存档里的键用下划线，
// 两边靠 replace(/_/g, "-") 对齐；游戏源码目录里的命名与 ImagePack 不一致，不作为路径依据。
// 新增图片涉及三处：ICON_NAME_WHITELIST、CUSTOM_ICON_PATHS，以及 boot.json 的 imgFileList。
const BASE_ICON_DIR = "img/misc/icon/tending/";

// 扩展名登记表。未登记的按 png 取。
const ICON_EXTENSIONS = { "blood-lemon": "gif" };

// 存档键与图片名不一致的条目。登记后调用点按表取值，没有分支。
const ICON_ALIASES = { bottle_of_milk: "milk" };

// 本模组自定义图标路径。键统一为短横线形式，解析时优先于基础图标目录。
const CUSTOM_ICON_PATHS = {
    "acorn": "img/items/forest/produce/acorn.png",
    "alchemy-table": "img/misc/icon/furniture_item/Alchemy_Table.png",
    "animal-chicken": "img/misc/icon/chicken.png",
    "animal-cow": "img/misc/icon/cow.png",
    "animal-duck": "img/misc/icon/duck.png",
    "animal-pig": "img/misc/icon/pig.png",
    "amber": "img/items/mine/gems/amber.png",
    "amethyst": "img/items/mine/gems/amethyst.png",
    "apple": "img/items/forest/produce/apple.png",
    "apricot": "img/items/forest/produce/apricot.png",
    "aquamarine": "img/items/mine/gems/aquamarine.png",
    "ashwood": "img/items/forest/trees/ashwood.png",
    "axe-copper": "img/items/tools/axe-copper.png",
    "axe-gold": "img/items/tools/axe-gold.png",
    "axe-iron": "img/items/tools/axe-iron.png",
    "axe-lead": "img/items/tools/axe-lead.png",
    "axe-platinum": "img/items/tools/axe-platinum.png",
    "axe-silver": "img/items/tools/axe-silver.png",
    "axe-tin": "img/items/tools/axe-tin.png",
    "axe-tungsten": "img/items/tools/axe-tungsten.png",
    "armored-cavefish": "img/misc/icon/fishing/fish/Armored_Cavefish.png",
    "banana": "img/items/forest/produce/banana.png",
    "barrel": "img/ui/barrel.png",
    "barn": "img/misc/icon/barn.png",
    "bathtub": "img/items/room/bathtub.png",
    "bed": "img/items/room/bed.png",
    "blackcurrant": "img/items/forest/produce/blackcurrant.png",
    "blinkroot": "img/misc/icon/herb/herb_item/Blinkroot.png",
    "bottled-water": "img/misc/icon/items/Bottled_Water.png",
    "blood-orange": "img/items/forest/produce/blood-orange.png",
    "brew-apple-fruitwine": "img/items/brew/brew-apple-fruitwine.png",
    "brew-apricot-fruitwine": "img/items/brew/brew-apricot-fruitwine.png",
    "brew-banana-fruitwine": "img/items/brew/brew-banana-fruitwine.png",
    "brew-blackberry-fruitwine": "img/items/brew/brew-blackberry-fruitwine.png",
    "brew-blackcurrant-fruitwine": "img/items/brew/brew-blackcurrant-fruitwine.png",
    "brew-blood-lemon-fruitwine": "img/items/brew/brew-blood-lemon-fruitwine.png",
    "brew-blood-orange-fruitwine": "img/items/brew/brew-blood-orange-fruitwine.png",
    "brew-cherry-fruitwine": "img/items/brew/brew-cherry-fruitwine.png",
    "brew-coconut-fruitwine": "img/items/brew/brew-coconut-fruitwine.png",
    "brew-date-fruitwine": "img/items/brew/brew-date-fruitwine.png",
    "brew-dragonfruit-fruitwine": "img/items/brew/brew-dragonfruit-fruitwine.png",
    "brew-elderberry-fruitwine": "img/items/brew/brew-elderberry-fruitwine.png",
    "brew-grapefruit-fruitwine": "img/items/brew/brew-grapefruit-fruitwine.png",
    "brew-lime-fruitwine": "img/items/brew/brew-lime-fruitwine.png",
    "brew-mango-fruitwine": "img/items/brew/brew-mango-fruitwine.png",
    "brew-orange-fruitwine": "img/items/brew/brew-orange-fruitwine.png",
    "brew-peach-fruitwine": "img/items/brew/brew-peach-fruitwine.png",
    "brew-pear-fruitwine": "img/items/brew/brew-pear-fruitwine.png",
    "brew-pineapple-fruitwine": "img/items/brew/brew-pineapple-fruitwine.png",
    "brew-plum-fruitwine": "img/items/brew/brew-plum-fruitwine.png",
    "brew-pomegranate-fruitwine": "img/items/brew/brew-pomegranate-fruitwine.png",
    "brew-rambutan-fruitwine": "img/items/brew/brew-rambutan-fruitwine.png",
    "brew-starfruit-fruitwine": "img/items/brew/brew-starfruit-fruitwine.png",
    "brew-strawberry-fruitwine": "img/items/brew/brew-strawberry-fruitwine.png",
    "cherry": "img/items/forest/produce/cherry.png",
    "chilli-pepper": "img/items/forest/produce/chilli-pepper.png",
    "coconut": "img/items/forest/produce/coconut.png",
    "conch-shell": "img/items/beach/conch-shell.png",
    "conifer": "img/items/forest/trees/conifer.png",
    "coral": "img/items/beach/coral.png",
    "daybloom": "img/misc/icon/herb/herb_item/Daybloom.png",
    "diamond": "img/items/mine/gems/diamond.png",
    "dragonfruit": "img/items/forest/produce/dragonfruit.png",
    "dryer": "img/items/pickle/dryer.png",
    "ebony": "img/items/forest/trees/ebony.png",
    "elderberry": "img/items/forest/produce/elderberry.png",
    "feathers": "img/misc/icon/bird-tower/feather.png",
    "fireblossom": "img/misc/icon/herb/herb_item/Fireblossom.png",
    "ghostshroom-dried": "img/items/pickle/ghostshroom-dried.png",
    "glass-blue": "img/items/glass/glass-blue.png",
    "glass-bottle": "img/misc/icon/items/Glass_Bottle.png",
    "glass-black": "img/items/glass/glass-black.png",
    "glass-cyan": "img/items/glass/glass-cyan.png",
    "glass-green": "img/items/glass/glass-green.png",
    "glass-multi": "img/items/glass/glass-multi.png",
    "glass-orange": "img/items/glass/glass-orange.png",
    "glass-pink": "img/items/glass/glass-pink.png",
    "glass-purple": "img/items/glass/glass-purple.png",
    "glass-red": "img/items/glass/glass-red.png",
    "glass-yellow": "img/items/glass/glass-yellow.png",
    "iron-ore": "img/items/mine/ores/iron-ore.png",
    "glowshroom": "img/items/forest/mushrooms/glowshroom.png",
    "glowshroom-dried": "img/items/pickle/glowshroom-dried.png",
    "flipper-potion": "img/misc/icon/potions/Flipper_Potion.png",
    "gills-potion": "img/misc/icon/potions/Gills_Potion.png",
    "grape": "img/items/forest/produce/grape.png",
    "grapefruit": "img/items/forest/produce/grapefruit.png",
    "geode": "img/items/mine/geode.png",
    "jade": "img/items/mine/gems/jade.png",
    "lemon": "img/items/forest/produce/lemon.png",
    "mango": "img/items/forest/produce/mango.png",
    "moonglow": "img/misc/icon/herb/herb_item/Moonglow.png",
    "milk-machine": "img/misc/icon/milk-machine.png",
    "mushroom-dried": "img/items/pickle/mushroom-dried.png",
    "opal": "img/items/mine/gems/opal.png",
    "onyx": "img/items/mine/gems/onyx.png",
    "stone": "img/items/ranch/stone.png",
    "palmwood": "img/items/forest/trees/palmwood.png",
    "peach": "img/items/forest/produce/peach.png",
    "pearlwood": "img/items/forest/trees/pearlwood.png",
    "pick-copper": "img/items/tools/pick-copper.png",
    "pick-gold": "img/items/tools/pick-gold.png",
    "pick-iron": "img/items/tools/pick-iron.png",
    "pick-lead": "img/items/tools/pick-lead.png",
    "pick-platinum": "img/items/tools/pick-platinum.png",
    "pick-silver": "img/items/tools/pick-silver.png",
    "pick-tin": "img/items/tools/pick-tin.png",
    "pick-tungsten": "img/items/tools/pick-tungsten.png",
    "pineapple": "img/items/forest/produce/pineapple.png",
    "plum": "img/items/forest/produce/plum.png",
    "pomegranate": "img/items/forest/produce/pomegranate.png",
    "pane": "img/items/glass/glass.png",
    "lead-ore": "img/items/mine/ores/lead-ore.png",
    "iron-potion": "img/misc/icon/potions/Iron_Potion.png",
    "regen-potion": "img/misc/icon/potions/Regen_Potion.png",
    "rambutan": "img/items/forest/produce/rambutan.png",
    "redwood": "img/items/forest/trees/redwood.png",
    "ruby": "img/items/mine/gems/ruby.png",
    "sapling-ash": "img/items/forest/trees/sapling-ash.png",
    "sapling-conifer": "img/items/forest/trees/sapling-conifer.png",
    "sapling-ebony": "img/items/forest/trees/sapling-ebony.png",
    "sapling-forest": "img/items/forest/trees/sapling-forest.png",
    "sapling-mushroom": "img/items/forest/trees/sapling-mushroom.png",
    "sapling-palm": "img/items/forest/trees/sapling-palm.png",
    "sapling-pearl": "img/items/forest/trees/sapling-pearl.png",
    "sapling-redwood": "img/items/forest/trees/sapling-redwood.png",
    "sapling-shadow": "img/items/forest/trees/sapling-shadow.png",
    "sapphire": "img/items/mine/gems/sapphire.png",
    "shadowwood": "img/items/forest/trees/shadowwood.png",
    "shell": "img/items/beach/shell.png",
    "semenbottle": "img/misc/icon/tending/semenbottle.png",
    "shiverthorn": "img/misc/icon/herb/herb_item/Shiverthorn.png",
    "spiral-shell": "img/items/beach/spiral-shell.png",
    "starfish": "img/items/beach/starfish.png",
    "starfruit": "img/items/forest/produce/starfruit.png",
    "stamina-potion": "img/misc/icon/potions/Stamina_Potion.png",
    "topaz": "img/items/mine/gems/topaz.png",
    "deathweed": "img/misc/icon/herb/herb_item/Deathweed.png",
    "volute-shell": "img/items/beach/volute-shell.png",
    "waterleaf": "img/misc/icon/herb/herb_item/Waterleaf.png",
    "wolfshroom-dried": "img/items/pickle/wolfshroom-dried.png",
    "wood": "img/items/forest/trees/wood.png",
};

// 可解析的图标名白名单，连字符形式。解析时按此表判定是否给出路径。
const ICON_NAME_WHITELIST = `
acorn apple apple-crumble apple-strudel apricot arancini ashwood babybottle bacon bait-worm
baitfish bakewell-tart banana banana-bread bangers-and-mash basket bass beef beef-wellington
belgian-bun bird-egg blackberry blackcurrant blood-lemon blood-orange bread breast-milk
breastmilk brew-apple-fruitwine brew-apricot-fruitwine brew-banana-fruitwine brew-blackberry-fruitwine
brew-blackcurrant-fruitwine brew-blood-lemon-fruitwine brew-blood-orange-fruitwine brew-cherry-fruitwine
brew-coconut-fruitwine brew-date-fruitwine brew-dragonfruit-fruitwine brew-elderberry-fruitwine
brew-grapefruit-fruitwine brew-lime-fruitwine brew-mango-fruitwine brew-orange-fruitwine
brew-peach-fruitwine brew-pear-fruitwine brew-pineapple-fruitwine brew-plum-fruitwine
brew-pomegranate-fruitwine brew-rambutan-fruitwine brew-starfruit-fruitwine brew-strawberry-fruitwine
broccoli brownie burger butter cabbage carbonara carnation carrot carrot-cake
cauliflower cauliflower-cheese cheese cheese-and-crackers cheese-topped-trout cheeseburger
chelsea-bun cherry chicken chicken-egg chicken-tikka-masala chicken-vindaloo chilli-con-carne
chilli-pepper chips choc-chip-cookie chocolate chub clam clam-chowder cocoa-powder coconut cod
conifer cream creme-brulee crumpet daisy date dragonfruit ebony eel egg elderberry
fish-and-chips flapjack flounder flour full-english-breakfast garlic ghostbrew ghostshroom
glowshroom grapefruit grayling ground-beef haddock haddock-alt herring honey honeyed-pork jam
jam-apple jam-blackberry jam-lemon jam-orange jam-peach jam-pear jam-plum jam-strawberry
jammie-dodger kedgeree lasagne lemon lemon-meringue-pie lemonade lily lime linguine liver lotus
macaroni-cheese mackerel mango melting-moment milk mince-pie mushroom mushroom-aphrodisiac
naan-bread oats omelette onion onion-bhaji orange orange-juice orchid oyster-pearl palmwood
pasta pastry peach peach-panzanella pear pearlwood pepper perch pike pineapple pink-rose pizza
plum plum-pudding plumeria poached-pear pomegranate poppy pork porridge potato potato-pancake
prawn prawn-bisque quiche rambutan raw-cheese red-rose red-wine redwood rice rich-biscuit roach
roast-dinner saints-crown salad salmon salmon-wellington salt samosa sausage sausage-roll scone
sapling-ash sapling-conifer sapling-ebony sapling-forest sapling-mushroom sapling-palm
sapling-pearl sapling-redwood sapling-shadow
semenbottle shadowwood sharks-teeth shortbread souffle spaghetti-bolognese spinach sponge-cake
starfruit steak sticky-toffee-pudding strange-flower strawberry strawberry-sundae stuffing sugar
sunflower sweet-and-sour-chicken swiss-roll tart tomato trout truffle tulip turnip turnip-soup
valentines-chocolate vegetable-oil wheat white-rose white-wine whiting wild-honeycomb witchbloom
wolfbrew wolfbrew-alt wolfshroom wood yorkshire-pudding
`.split(/\s+/).filter(Boolean);

const ICON_NAME_SET = new Set(ICON_NAME_WHITELIST);

/**
 * 用途：按图标名取文件扩展名。
 * 职责：仅查扩展名登记表，不判断文件是否真实存在。
 * 参数：iconName（string）图标名，连字符形式。
 * 返回：登记的扩展名；未登记时返回 "png"。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：iconName 已通过白名单。
 * 风险：新增 gif 图而漏登记时按 png 取路径，加载失败。
 */
function trIconExtensionOf(iconName) {
    const knownExtension = ICON_EXTENSIONS[iconName];
    if (knownExtension) return knownExtension;
    return "png";
}
window.trIconExtensionOf = trIconExtensionOf;

/**
 * 用途：把存档里的图标键解析成完整图片路径。
 * 职责：仅处理绝对路径、别名、白名单与扩展名四步，不负责文件是否存在。
 * 参数：sourceKey（any）图标键，可为空，空值返回空串。
 * 返回：可用的图片路径；绝对路径表与白名单都查不到时返回空字符串。
 * 异常：不抛出。String() 对 Symbol 抛 TypeError。
 * 副作用：无。
 * 前提：白名单与别名表已就绪。
 * 风险：白名单外的名字返回空串，表现为图标不显示，不是裂图。
 */
function trResolveIcon(sourceKey) {
    if (sourceKey === undefined || sourceKey === null) return "";

    const trimmedKey = String(sourceKey).trim();
    if (!trimmedKey) return "";

    const dashedKey = trimmedKey.replace(/_/g, "-");
    const aliasSource = ICON_ALIASES[trimmedKey];
    let aliasKey = dashedKey;
    if (aliasSource) aliasKey = String(aliasSource).replace(/_/g, "-");

    const candidates = [aliasKey, dashedKey, trimmedKey];
    for (const candidateKey of candidates) {
        const customPath = CUSTOM_ICON_PATHS[candidateKey];
        if (customPath) return customPath;
    }
    for (const candidateKey of candidates) {
        if (!ICON_NAME_SET.has(candidateKey)) continue;
        const extension = trIconExtensionOf(candidateKey);
        return BASE_ICON_DIR + candidateKey + "." + extension;
    }
    return "";
}
window.trResolveIcon = trResolveIcon;

/**
 * 用途：生成一段内联图片的 HTML。
 * 职责：仅拼接 img 标签与尺寸上限，不负责图片是否存在。
 * 参数：sourceKey（any）图标键，可为空；maxSize（number）宽高上限，单位像素，可为空表示不限。
 * 返回：img 标签字符串；图标键解析不到时返回空字符串。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：调用点在段落里输出该字符串。
 * 风险：解析失败时不输出内容，版面会少一块。
 */
function trIconTag(sourceKey, maxSize) {
    const iconUrl = trResolveIcon(sourceKey);
    if (!iconUrl) return "";

    let sizeStyle = "";
    if (maxSize) sizeStyle = ` style="max-width:${maxSize}px;max-height:${maxSize}px"`;
    return `<img class="icon" src="${iconUrl}"${sizeStyle}>`;
}
window.trIconTag = trIconTag;

/**
 * 用途：取背包格子要显示的图片路径。
 * 职责：仅给出路径，白名单之外的键也构造一条路径，不负责加载成功。
 * 参数：sourceKey（any）物品键，可为空。
 * 返回：可用路径；查不到时返回按连字符规则拼出的 png 路径。
 * 异常：不抛出。String() 对 Symbol 抛 TypeError。
 * 副作用：无。
 * 前提：无。
 * 风险：构造出的路径可能不存在，加载失败表现为裂图。
 */
function trBagIcon(sourceKey) {
    const knownPath = trResolveIcon(sourceKey);
    if (knownPath) return knownPath;

    const dashedKey = String(sourceKey).replace(/_/g, "-");
    return BASE_ICON_DIR + dashedKey + ".png";
}
window.trBagIcon = trBagIcon;

/**
 * 用途：取腌菜、果酱或蘑菇干要显示的图标键。
 * 职责：仅选图标键，不负责路径解析与文件存在性。
 * 参数：recipeId（string）配方 id，本函数未使用；quote（object）报价对象，可为空。
 * 返回：烘干类的干品图、专用罐、通用罐或主料的图标键；quote 缺失或无配料时返回 "jam"。
 * 异常：不抛出。quote 存在但缺少 ings 字段时抛 TypeError。
 * 副作用：无。
 * 前提：quote 由 trPickleQuote 产出。
 * 风险：recipeId 未参与计算，传入任何值结果相同。
 */
function trPickleIconKey(recipeId, quote) {
    const hasIngredients = quote && quote.ings.length > 0;
    if (!hasIngredients) return "jam";

    const mainIngredientKey = quote.ings[0].key;
    if (quote.kind === "dried") return mainIngredientKey + "_dried";
    if (quote.kind !== "jam") return mainIngredientKey;

    const dashedMainKey = String(mainIngredientKey).replace(/_/g, "-");
    const dedicatedJarKey = `jam-${dashedMainKey}`;
    if (ICON_NAME_SET.has(dedicatedJarKey)) return dedicatedJarKey;
    return "jam";
}
window.trPickleIconKey = trPickleIconKey;
