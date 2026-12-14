// 玻璃厂的静态表：一块玻璃的价，以及玻璃本身的名字与图。
// 第二张表是十种彩绘玻璃：batch 是一批出炉的块数，glass 是每批要投的玻璃，
// gems 是每批要化的宝石，price 与 per 是计划给出的售价（per 块合 price 便士）。

setup.trGlass = {
    panePrice: 1,
    pane: {
        cn_name: "玻璃",
        unit: "块",
        icon: "img/items/glass/glass.png",
        des: "整箱码在墙角，边缘泛绿，指节敲上去是闷响。",
    },
};

// 十种彩绘玻璃。钻石不在表里：它完全无色，化进去也出不来颜色。
// 青、粉与黑按三块作价，其余按一块作价，售价照计划原文填写，不另行折算。
setup.trStainedGlass = {
    LIST: [
        { id: "purple", cn_name: "彩绘玻璃（紫）", unit: "块", icon: "glass_purple", batch: 20, glass: 20, gems: [{ id: "amethyst", count: 1 }], price: 20, per: 1, des: "淡紫，对着窗子看是灰的，背光才透出颜色。" },
        { id: "yellow", cn_name: "彩绘玻璃（黄）", unit: "块", icon: "glass_yellow", batch: 20, glass: 20, gems: [{ id: "topaz", count: 1 }], price: 40, per: 1, des: "浅黄，边上还留着一点浑浊。" },
        { id: "blue", cn_name: "彩绘玻璃（蓝）", unit: "块", icon: "glass_blue", batch: 20, glass: 20, gems: [{ id: "sapphire", count: 1 }], price: 60, per: 1, des: "深蓝，放到亮处颜色更沉。" },
        { id: "green", cn_name: "彩绘玻璃（绿）", unit: "块", icon: "glass_green", batch: 20, glass: 20, gems: [{ id: "jade", count: 1 }], price: 80, per: 1, des: "油绿，贴上去发凉。" },
        { id: "red", cn_name: "彩绘玻璃（红）", unit: "块", icon: "glass_red", batch: 20, glass: 20, gems: [{ id: "ruby", count: 1 }], price: 120, per: 1, des: "暗红，光从里头透出来才看得见。" },
        { id: "orange", cn_name: "彩绘玻璃（橙）", unit: "块", icon: "glass_orange", batch: 20, glass: 20, gems: [{ id: "amber", count: 1 }], price: 160, per: 1, des: "黄里带橘，里头封着的碎屑也跟着亮。" },
        { id: "cyan", cn_name: "彩绘玻璃（青）", unit: "块", icon: "glass_cyan", batch: 60, glass: 60, gems: [{ id: "aquamarine", count: 3 }], price: 80, per: 3, des: "浅蓝偏绿，三块一起看颜色才匀。" },
        { id: "pink", cn_name: "彩绘玻璃（粉）", unit: "块", icon: "glass_pink", batch: 60, glass: 60, gems: [{ id: "opal", count: 3 }], price: 160, per: 3, des: "底色发白，转个角度浮出橘红。" },
        { id: "multi", cn_name: "彩绘玻璃（五彩）", unit: "块", icon: "glass_multi", batch: 50, glass: 50, gems: [{ id: "amethyst", count: 1 }, { id: "topaz", count: 1 }, { id: "sapphire", count: 1 }, { id: "jade", count: 1 }, { id: "ruby", count: 1 }], price: 100, per: 1, des: "五样宝石熔在一炉，块块颜色不同。" },
        { id: "black", cn_name: "彩绘玻璃（黑）", unit: "块", icon: "glass_black", batch: 60, glass: 60, gems: [{ id: "onyx", count: 3 }], price: 160, per: 3, des: "黑得透亮，贴近暗处只剩一圈灰边。" },
    ],
};
