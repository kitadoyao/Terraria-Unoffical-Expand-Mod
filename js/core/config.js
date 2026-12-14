// 各系统的归一化上限。行情加成、定价与名声折算都以这里的分母计算，
// 改动任一项会同时改变所有“技能或名声换算成百分比”的结果。
setup.trCore = {
    WEEK_DAYS: 7,
    CAPS: {
        fame: 2000,
        skill: 1000,
        beauty: 10000,
        physique: 15000,
        physiqueDefault: 20000,
        physiqueHigh: 12000,
        stress: 10000,
        farmStage: 12,
        plots: 10,
        loveMin: -50,
        loveMax: 100,
    },
};
