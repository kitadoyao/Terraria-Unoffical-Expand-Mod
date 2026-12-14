// 赶海的静态表：海货的种类、牌价与海滩每周的补充节奏，以及集市摊位的收客量。
// 海货只存实物，价格单位为便士；weight 是同一批里抽中某一种的比例。

// 每周日凌晨清空海滩，之后每隔 waveDays 天补一批。
// 一批的件数 = baseCount + perWave × 第几批，再叠一个 0 到 1 的随机数；
// 一周补三批，总量刻意压低，捡到多少取决于来得早不早。
setup.trBeach = {
    waveDays: 2,
    baseCount: 1,
    perWave: 1,
    stall: {
        open: 9,
        close: 20,
        demand: 4,
    },
};

setup.trBeachGoods = {
    LIST: [
        { id: "coral", cn_name: "珊瑚", unit: "块", price: 200, weight: 12, icon: "img/items/beach/coral.png", des: "枝杈上还挂着湿沙，指头一按就碎。" },
        { id: "shell", cn_name: "贝壳", unit: "枚", price: 500, weight: 16, icon: "img/items/beach/shell.png", des: "两片合得上，内壁泛着珠光。" },
        { id: "starfish", cn_name: "海星", unit: "只", price: 1000, weight: 8, icon: "img/items/beach/starfish.png", des: "五条腕还硬着，背上的小疙瘩硌手。" },
        { id: "spiral_shell", cn_name: "旋螺壳", unit: "枚", price: 2000, weight: 5, icon: "img/items/beach/spiral-shell.png", des: "螺塔一圈圈收上去，尖上缺了一点。" },
        { id: "conch_shell", cn_name: "香螺壳", unit: "枚", price: 2000, weight: 5, icon: "img/items/beach/conch-shell.png", des: "壳口翻出一圈厚唇，凑近闻有海水的腥气。" },
        { id: "volute_shell", cn_name: "涡螺壳", unit: "枚", price: 10000, weight: 1, icon: "img/items/beach/volute-shell.png", des: "壳身沉，花纹一直缠到壳口，潮线退下去才露出来。" },
    ],
};
