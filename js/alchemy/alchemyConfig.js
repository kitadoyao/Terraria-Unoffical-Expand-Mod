// 炼药系统的静态表：玻璃瓶、瓶装水、草药、药水与遭遇效果。
// 药剂的库存使用依赖模组 terraPotion 的顶层变量约定；药效计时则写入对应 countdown。


setup.trAlchemy = {
    WATER_PRICE: 100,

    BOTTLE: {
        cat: "bottle",
        id: "glass_bottle",
        cn_name: "玻璃瓶",
        icon: "glass-bottle",
        path: "img/misc/icon/items/Glass_Bottle.png",
    },

    WATER: {
        cat: "water",
        id: "bottled_water",
        cn_name: "瓶装水",
        icon: "bottled-water",
        path: "img/misc/icon/items/Bottled_Water.png",
    },

    WATER_SUBSTITUTES: [
        { key: "bottle_of_breast_milk", cn_name: "瓶装母乳", icon: "breast-milk" },
        { key: "bottle_of_semen", cn_name: "瓶装精液", icon: "semenbottle" },
    ],

    HERBS: [
        { id: "Daybloom", cn_name: "太阳花", icon: "daybloom" },
        { id: "Moonglow", cn_name: "月光草", icon: "moonglow" },
        { id: "Waterleaf", cn_name: "水叶草", icon: "waterleaf" },
        { id: "Fireblossom", cn_name: "火焰花", icon: "fireblossom" },
        { id: "Shiverthorn", cn_name: "寒颤棘", icon: "shiverthorn" },
        { id: "Blinkroot", cn_name: "闪耀根", icon: "blinkroot" },
        { id: "Deathweed", cn_name: "死亡草", icon: "deathweed" },
    ],

    FISH: {
        id: "Armored_Cavefish",
        cn_name: "装甲洞穴鱼",
        icon: "armored-cavefish",
    },

    MUSHROOM: {
        id: "mushroom",
        cn_name: "普通蘑菇",
        icon: "mushroom",
    },

    CORAL: {
        cat: "beach",
        id: "coral",
        cn_name: "珊瑚",
        icon: "coral",
    },

    POTIONS: {
        stamina: {
            key: "stamina",
            id: "Stamina_Potion",
            cn_name: "耐力药水",
            icon: "stamina-potion",
            iconPath: "img/misc/icon/potions/Stamina_Potion.png",
            buffIcon: "buff_icon/Stamina_buff.png",
            hours: 8,
            desc: "下一次遭遇中，口腔、胸部、臀部与生殖器的敏感度各降低 1 点。饮用后 8 小时内进入遭遇才生效，效果持续到该次遭遇结束。",
            buffDesc: "下一次遭遇期间，口腔、胸部、臀部与生殖器敏感度 -1",
        },
        iron: {
            key: "iron",
            id: "Iron_Potion",
            cn_name: "铁皮药水",
            icon: "iron-potion",
            iconPath: "img/misc/icon/potions/Iron_Potion.png",
            buffIcon: "buff_icon/Iron_buff.png",
            hours: 8,
            desc: "下一次遭遇中，受虐狂特质等级提高 1 级。饮用后 8 小时内进入遭遇才生效，效果持续到该次遭遇结束。",
            buffDesc: "下一次遭遇期间，受虐狂等级 +1",
        },
        regen: {
            key: "regen",
            id: "Regen_Potion",
            cn_name: "再生药水",
            icon: "regen-potion",
            iconPath: "img/misc/icon/potions/Regen_Potion.png",
            buffIcon: "buff_icon/Regen_buff.png",
            hours: 8,
            desc: "不在遭遇中时，疼痛每分钟额外消退 2 点，持续 8 小时。",
            buffDesc: "非遭遇期间，每分钟额外消退 2 点疼痛",
        },
        flipper: {
            key: "flipper",
            id: "Flipper_Potion",
            cn_name: "脚蹼药水",
            icon: "flipper-potion",
            iconPath: "img/misc/icon/potions/Flipper_Potion.png",
            buffIcon: "buff_icon/Flipper_buff.png",
            hours: 8,
            desc: "游泳技能等级提高 1 级，持续 8 小时。",
            buffDesc: "游泳技能等级 +1",
        },
        gills: {
            key: "gills",
            id: "Gills_Potion",
            cn_name: "鱼鳃药水",
            icon: "gills-potion",
            iconPath: "img/misc/icon/potions/Gills_Potion.png",
            buffIcon: "buff_icon/Gills_buff.png",
            hours: 4,
            desc: "在森林湖或岩石池塘潜水期间不消耗氧气，持续 4 小时。",
            buffDesc: "潜水时氧气不消耗",
        },
    },
};
