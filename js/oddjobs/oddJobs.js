// 每日公共零工板：每天从四类、共十二份启事里抽三份。
// 工作流程、随机事件、耗时和报酬移植自 LaaB 的 Random Job passages；
// 状态与货币换算到 DOL：Energy → tiredness、Hygiene → hygiene，均按 100→2000 缩放。
// 配置里旧的 tiredness/hygiene/stress 字段不再参与结算，实际效果由各场景分支给出。

const TR_ODD_JOB_VERSION = 4;

const TR_ODD_JOB_CONFIG = [
    {
        id: "mow-domus", type: "mow", typeName: "修剪草坪", location: "Domus Street", locationName: "宅邸街",
        title: "宅邸街：修剪草坪", payMin: 500, payMax: 1500, minutes: 60, tiredness: 40, hygiene: 120, stress: 10,
        desc: "我儿子们说他们“太忙”，没空做家务，所以我决定把原本给他们的零花钱改成请人割草。他们还不知道呢。",
    },
    {
        id: "mow-barb", type: "mow", typeName: "修剪草坪", location: "Barb Street", locationName: "倒钩街",
        title: "倒钩街：修剪草坪", payMin: 500, payMax: 1500, minutes: 60, tiredness: 40, hygiene: 140, stress: 10,
        desc: "院子一侧长得比另一侧快得多，愿意付钱请人修整。两边必须一样齐才能领钱。我会检查！只接受认真干活的人。",
    },
    {
        id: "mow-cliff", type: "mow", typeName: "修剪草坪", location: "Cliff Street", locationName: "峭壁街",
        title: "峭壁街：修剪草坪", payMin: 500, payMax: 1500, minutes: 60, tiredness: 45, hygiene: 130, stress: 10,
        desc: "业主协会一直催我割草，可我没时间。愿意出几块钱让他们别再来烦我。",
    },
    {
        id: "fence-domus", type: "fence", typeName: "修栅栏", location: "Domus Street", locationName: "宅邸街",
        title: "宅邸街：修栅栏", payMin: 1500, payMax: 2500, minutes: 120, tiredness: 120, hygiene: 180, stress: 20,
        desc: "有个蠢货倒车撞了我的栅栏就跑了。好笑的是，行车记录仪拍到了车牌。等警方报告期间，需要有人把栅栏修好，我岳父母下周末就来。",
    },
    {
        id: "fence-barb", type: "fence", typeName: "修栅栏", location: "Barb Street", locationName: "倒钩街",
        title: "倒钩街：修栅栏", payMin: 1500, payMax: 2500, minutes: 120, tiredness: 120, hygiene: 180, stress: 20,
        desc: "我可怜的栅栏早该修了，可我年纪太大，抡不动锤子钉子。希望有人能来帮个老人。",
    },
    {
        id: "fence-cliff", type: "fence", typeName: "修栅栏", location: "Cliff Street", locationName: "峭壁街",
        title: "峭壁街：修栅栏", payMin: 1500, payMax: 2500, minutes: 120, tiredness: 130, hygiene: 200, stress: 25,
        desc: "业主协会又在闹，说我栅栏“碍眼”又“不安全”。这么难看，他们怎么不自己来修？总之我出几块钱，谁愿意搭把手。",
    },
    {
        id: "weeds-domus", type: "weeds", typeName: "除草", location: "Domus Street", locationName: "宅邸街",
        title: "宅邸街：除草", payMin: 500, payMax: 1000, minutes: 30, tiredness: 60, hygiene: 220, stress: 10,
        desc: "院子一年不如一年，最近天气让杂草长得跟野草一样。想请人帮忙清掉，愿意付钱！",
    },
    {
        id: "weeds-barb", type: "weeds", typeName: "除草", location: "Barb Street", locationName: "倒钩街",
        title: "倒钩街：除草", payMin: 500, payMax: 1000, minutes: 30, tiredness: 60, hygiene: 230, stress: 10,
        desc: "后院需要拔掉顽固的杂草，活比较重。建议穿短袖或宽松衣物；对方会在旁边确认是否拔干净。",
    },
    {
        id: "weeds-cliff", type: "weeds", typeName: "除草", location: "Cliff Street", locationName: "峭壁街",
        title: "峭壁街：除草", payMin: 500, payMax: 1000, minutes: 30, tiredness: 65, hygiene: 240, stress: 10,
        desc: "业主协会总有人趴在我家后院围栏上偷看，我觉得这侵犯了屋主权利。不然他们怎么知道后院草太高？愿意出钱请人在他们装摄像头前拔掉。",
    },
    {
        id: "gutters-domus", type: "gutters", typeName: "清理排水沟", location: "Domus Street", locationName: "宅邸街",
        title: "宅邸街：清理排水沟", payMin: 500, payMax: 2000, minutes: 60, tiredness: 80, hygiene: 200, stress: 20,
        desc: "院子里的树把排水沟堵得严严实实，担心下一场雨会发霉或渗水。要是有人愿意帮忙清，我会很感激。",
    },
    {
        id: "gutters-barb", type: "gutters", typeName: "清理排水沟", location: "Barb Street", locationName: "倒钩街",
        title: "倒钩街：清理排水沟", payMin: 500, payMax: 2000, minutes: 60, tiredness: 80, hygiene: 200, stress: 20,
        desc: "最近几周垃圾堆满了排水沟，医生建议我别爬梯子。烦，但能怎么办？有人愿意帮忙清，我照付。",
    },
    {
        id: "gutters-cliff", type: "gutters", typeName: "清理排水沟", location: "Cliff Street", locationName: "峭壁街",
        title: "峭壁街：清理排水沟", payMin: 500, payMax: 2000, minutes: 60, tiredness: 90, hygiene: 220, stress: 25,
        desc: "业主协会通知：您的排水沟塞满落叶杂物，特此警告一周内清理，否则罚款。要是能在这公告栏上骂人我早骂了。有人愿意帮忙清吗？",
    },
];

function trOddJobConfigById(jobId) {
    return TR_ODD_JOB_CONFIG.find((job) => job.id === jobId) || null;
}
window.trOddJobConfigById = trOddJobConfigById;

const TR_ODD_JOB_RULES = {
    eventRollCount: 4,
    needScale: 20, // LaaB Energy/Hygiene 上限 100，DOL tiredness/hygiene 上限 2000。
    heatHygieneLoss: 10, // LaaB: Warm/Hot/Scorching 时额外 needChange "Hygiene" -10。
    // LaaB 的 Moodlet 是按时长衰减的情绪效果；这里把 1 小时折成 1 点最接近的 DOL 统计量。
    moodletHourToPain: 1,
    moodletHourToStress: 1,
    moodletHourToArousal: 1,
    fenceLightPenalty: 500, // LaaB $5，按本项目货币单位折算为 500 便士。
    hotApparentTemperature: 20, // DOL apparentTemperature >20°C 对应 LaaB 的 Warm 及以上。
};

const TR_ODD_JOB_HEAT_PARAGRAPH =
    "收工后走回人行道时，你才意识到外面有多热。长时间待在太阳下，你出了一身汗，抬起胳膊闻了闻，觉得自己回去后大概得洗个澡。";

const TR_ODD_JOB_GENERIC_VARIANTS = {
    mow: [
        {
            paragraphs: [
                "你拿着启事敲门，说明来意。屋主道了谢，把你领到车库。车库里躺着一台又旧又小的手推割草机：没有发动机，也没有集草袋，只有轮子上几片转动的刀片。",
                "你把不满咽了回去，接过割草机。草坪没有看上去那么糟，你花了一个小时，总算把它修到勉强能见人的程度；收工时却已经累得只想就地躺下。",
                "屋主草草看了一圈，按约定付了钱。",
            ],
            effects: { energy: -6, hygiene: 0, moodlets: [] },
            summary: "你推着那台旧手推割草机干完了活，累得胳膊发酸。",
        },
        {
            paragraphs: [
                "你敲开门，说明自己是来看草坪的。屋主道了谢，领你到车库。里面停着一台大小正合用的汽油割草机。“油已经加满了，拉这里就能启动。”屋主拍了拍机身，“干完叫我。”",
                "屋主回屋后，你试着启动它。费了些力气，也低声骂了几句，机器总算响了起来。之后的活反而简单：只要推着它走。一个小时后，原先杂乱的草坪变得整齐，你的胳膊也有些发沉。",
                "你叫来屋主。屋主高兴地谢过你，按约定付钱。",
            ],
            effects: { energy: -3, hygiene: 0, moodlets: [] },
            summary: "汽油割草机顺利启动，你把草坪修得整整齐齐。",
        },
        {
            paragraphs: [
                "你敲开门，说明来意。屋主领你到车库，你本以为会看到小推车，里面却停着一台鲜红色、像卡丁车一样的乘坐式割草机，漆面还发着新光。",
                "“我买它就是想省事，结果一直没空。”屋主叹了口气，用了十分钟教你如何安全操作，然后回屋了。你小心翼翼地把它开出车库；等习惯了转向，二十分钟后，草坪已经像专业打理过一样。",
                "你把机器开回车库，叫屋主出来看。屋主只探出头瞧了一眼，就爽快付了钱。",
            ],
            effects: { energy: 0, hygiene: 0, moodlets: [] },
            summary: "你开着乘坐式割草机转了几圈，轻松完成了工作。",
        },
    ],
    fence: [
        {
            paragraphs: [
                "你走到屋前，屋主正把几个纸箱搬上车。“来修栅栏的？来得正好，我正要出门捐旧衣服。”屋主看到启事，领你到车库，递来一整箱电钻、电锯之类趁手的工具，“都充好电了，你会用吧？”",
                "你点点头，目送屋主离开。栅栏坏得比想象中重：有的地方整段碎裂，有的木板已经翘起或腐烂。新木板堆在车道边，一个人抬得动，却沉得让人希望身边有个帮手。",
                "电工具帮了大忙，活依旧不少。抬板、钻孔、钉牢，差不多两个小时后，栅栏修好了，旧木料也清到一边。屋主回来看到成果，高兴地付了钱，还塞给你一罐冰汽水。",
            ],
            effects: { energy: 0, hygiene: 0, moodlets: [] },
            summary: "你借着一整箱电工具修好栅栏，还收到一罐冰汽水。",
        },
        {
            paragraphs: [
                "你敲了门，等了一会儿，一个高瘦、脸色不太好的成年人来开门。“修栅栏的？比我想的年轻些，不过也无妨。”对方咳了几声，退后一步，“旧钉子锈透了，换掉就行。我记得有把锤子……”",
                "对方在门边塞得满满的抽屉里翻了一阵，拿出一把生锈的锤子和一小把钉子。你看了一眼栅栏：这副样子远不是几根新钉子能救的，但看着屋主又咳起来，你还是把疑问咽了回去。",
                "拔旧钉比想的费劲，敲新钉时你还砸到自己的拇指好几次。差不多两个小时后，活总算干完；栅栏看着和原来差不多，只是锈钉换成了亮闪闪的新钉。你累得发虚，屋主连水都没递一杯，只数了数旧钉就付钱打发你走。",
            ],
            effects: { energy: -6, hygiene: 0, moodlets: [] },
            summary: "你用旧锤子换完了锈钉，也砸中了自己好几次。",
        },
    ],
    weeds: [
        {
            paragraphs: [
                "你敲开门，刚报上来意，就被领到屋侧。那里的杂草长得比人预想的还要密，几乎挤成一片。屋主露出抱歉的神色，拍了拍你的肩，然后回屋了。",
                "报酬不低，你仍忍不住对这院子生出一点无语。你活动了一下手臂，动手拔草。这活得靠真力气，但没过多久，成片的杂草就明显稀疏下来。屋主似乎也有些过意不去，中途端来一杯冰柠檬水。",
                "喝完后你重新投入，没想到前后不到三十分钟，屋侧就干干净净了。你把拔下的草塞进大垃圾袋，拖到前面的垃圾桶。屋主出来连声道谢，按约定付钱，又递给你一杯柠檬水。",
            ],
            effects: { energy: 0, hygiene: 0, moodlets: [] },
            summary: "你把屋侧的杂草清了个干净，还喝到了两杯柠檬水。",
        },
    ],
    gutters: [
        {
            paragraphs: [
                "你敲门说明来意。屋主打着哈欠出来，从后院取来梯子和橡胶手套。“把堵住的东西掏干净就行。”对方睡眼惺忪地说，“我熬了一整夜，只能靠你了。干完再敲门。”屋里传来婴儿的哭声，屋主叹了口气，转身回去。",
                "梯子有些大，但还能应付。你把梯子架在屋檐边，一遍遍爬上去、清沟、下来、挪梯子。活不算难，重复几轮后膝盖和脚踝却开始发酸；沟里的污泥、落叶和小虫尸体也熏得你几次差点干呕。",
                "大约一个小时后，排水沟终于通了，期间没出什么岔子。你敲门时放轻了手，屋主抱着孩子从半开的窗边示意，向你道谢并付了钱。",
            ],
            effects: { energy: -3, hygiene: 0, moodlets: [] },
            summary: "你忍着恶心清通了排水沟，一个小时后拿到了工钱。",
        },
        {
            paragraphs: [
                "你说明来意时，屋主正在车库里摆弄汽车。对方取来梯子，靠在墙边，又递给你一副手套：“把沟里的东西全装进垃圾袋，别弄乱我家的院子就行。”你点点头，把袋子放在梯脚，开始干活。",
                "差不多一个小时后，你清到最后一角。一团黑色的东西突然从淤泥里窜出来——一只大甲虫，直接爬上了你的手背。你猛地一甩胳膊，把虫子抖到草地上，自己先是一惊，随后忍不住笑了出来。",
                "你收好工具，屋主检查了一遍排水沟，帮你把垃圾袋扎好，然后按约定付钱。",
            ],
            effects: { energy: -3, hygiene: 0, moodlets: [] },
            summary: "清最后一角排水沟时，一只大甲虫爬上了你的手。",
        },
    ],
};

function trOddJobRandomInt(min, max) {
    const low = Math.min(min, max);
    const high = Math.max(min, max);
    return Math.floor(Math.random() * (high - low + 1)) + low;
}
window.trOddJobRandomInt = trOddJobRandomInt;

function trOddJobsRoll() {
    const ids = TR_ODD_JOB_CONFIG.map((job) => job.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    const picked = ids.slice(0, 3);
    const pays = {};
    for (const id of picked) {
        const job = trOddJobConfigById(id);
        if (job) pays[id] = trOddJobRandomInt(job.payMin, job.payMax);
    }
    V.tr_oddjobs = {
        version: TR_ODD_JOB_VERSION,
        day: trToday(),
        ids: picked,
        done: [],
        pays,
        completed: trCountInt(V.tr_oddjobs && V.tr_oddjobs.completed, 0),
    };
    V.tr_oddjob_scene = null;
    return V.tr_oddjobs;
}
window.trOddJobsRoll = trOddJobsRoll;

function trOddJobsEnsure() {
    if (!trIsPlainObject(V.tr_oddjobs)) V.tr_oddjobs = {};
    trEnsureFields(V.tr_oddjobs, [
        ["version", "nonneg", 0],
        ["day", "num", -1],
        ["ids", "arr", []],
        ["done", "arr", []],
        ["pays", "obj", {}],
        ["completed", "nonneg", 0],
    ]);
    if (
        V.tr_oddjobs.version !== TR_ODD_JOB_VERSION ||
        !Number.isFinite(V.tr_oddjobs.day) ||
        V.tr_oddjobs.day !== trToday() ||
        V.tr_oddjobs.ids.length === 0
    ) {
        trOddJobsRoll();
    }
    return V.tr_oddjobs;
}
window.trOddJobsEnsure = trOddJobsEnsure;

function trOddJobBoardJobs() {
    const state = trOddJobsEnsure();
    const activeScene = trOddJobScene();
    const jobs = [];
    for (const id of state.ids) {
        if (state.done.includes(id)) continue;
        if (activeScene && activeScene.jobId === id) continue;
        const job = trOddJobConfigById(id);
        if (!job) continue;
        const storedPay = state.pays[id];
        jobs.push(Object.assign({}, job, {
            pay: Number.isFinite(storedPay) ? trCountInt(storedPay, 0) : trOddJobRandomInt(job.payMin, job.payMax),
        }));
    }
    return jobs;
}
window.trOddJobBoardJobs = trOddJobBoardJobs;

function trOddJobCloneEffects(effects) {
    const source = trIsPlainObject(effects) ? effects : {};
    const moodlets = Array.isArray(source.moodlets) ? source.moodlets : [];
    return {
        energy: trNum(source.energy, 0),
        hygiene: trNum(source.hygiene, 0),
        moodlets: moodlets.map((moodlet) => ({
            id: String(moodlet.id || ""),
            hours: Math.max(0, trNum(moodlet.hours, 0)),
        })),
    };
}

function trOddJobMakeScene(job, pay) {
    return {
        version: 1,
        day: trToday(),
        jobId: job.id,
        type: job.type,
        title: job.title,
        locationName: job.locationName,
        pay,
        basePay: pay,
        minutes: job.minutes,
        kind: "generic",
        eventId: "",
        variant: 0,
        stage: "opening",
        hot: false,
        paragraphs: [],
        choices: [],
        effects: trOddJobCloneEffects(),
        summary: "",
        underwearRipped: false,
        underwearApplied: false,
    };
}

function trOddJobBuildGenericScene(job, pay) {
    const variants = TR_ODD_JOB_GENERIC_VARIANTS[job.type] || [];
    if (variants.length === 0) return trOddJobBuildEventScene(job, pay);
    const variant = trOddJobRandomInt(1, variants.length);
    const definition = variants[variant - 1];
    const scene = trOddJobMakeScene(job, pay);
    scene.variant = variant;
    scene.paragraphs = definition.paragraphs.slice();
    scene.effects = trOddJobCloneEffects(definition.effects);
    scene.summary = definition.summary;
    scene.hot = trOddJobIsHot();
    if (scene.hot) scene.paragraphs.push(TR_ODD_JOB_HEAT_PARAGRAPH);
    return scene;
}

function trOddJobBuildMowEvent(job, pay) {
    const scene = trOddJobMakeScene(job, pay);
    scene.kind = "event";
    scene.eventId = "mow-pulled-along";
    scene.paragraphs = [
        "你拿着启事走到屋前敲门。一个眼下挂着浓重黑眼圈的成年人来开门，先是不耐烦地打量你，看到手里的纸才重重叹了口气。“来割草的？”对方打了个哈欠，“割草机在侧面车库旁边。”",
        "屋主把你领到车库旁，一台看起来不便宜的推式割草机放在两个大垃圾桶后面。“能用，我爱人刚买的，说这样我能省点事。你把草坪弄整齐就行，干完叫我。”对方又打了个哈欠，挠了挠肚子，回屋去了。",
        "割草机很容易发动，新刀片切过长草时也很利落。你推着它一圈圈走着，眼看就要干完，放松下来的脑子开始走神，直到差点撞上树篱才猛然回神，急忙转了个方向。",
        "这一下转得太急，你差点脱手。为了把机器抓稳，你的手忙乱地拍到了把手侧面的一个按钮。割草机突然加速，像发了疯一样在草坪上打转。你双手死死抓着把手，整个人被拖着在草地上滑行。",
        "机器冲过人行道，你的下装不知勾住了什么，被一路扯到脚踝，臀部和腿根直接露在空气里；粗糙的地面磨得皮肤火辣辣地疼。一辆车从旁边经过，司机的视线明显停了一下。再拖下去，路上的人只会更多。你得马上决定：松手，还是继续抓住它。",
    ];
    scene.choices = [
        { id: "letGo", label: "松开手" },
        { id: "holdOn", label: "死死抓住" },
    ];
    scene.summary = "你松开了失控的割草机。";
    return scene;
}

function trOddJobBuildFenceEvent(job, pay) {
    const scene = trOddJobMakeScene(job, pay);
    scene.kind = "event";
    scene.eventId = "fence-hit-finger";
    scene.paragraphs = [
        "你刚敲门，屋主就把门拉开了。“来修栅栏的？总算有人来了。”对方看上去很疲惫，一边说一边用脚挡住几只想往外冲的小狗，“家里刚添了一窝小狗，精力大得没处使；栅栏坏了以后，我一直不敢放它们出去。”",
        "屋主把一只差点钻出去的小狗捞回来，指了指屋侧：“材料都在外面，侧门没锁，工具也在那儿。我得先看住这些小家伙，别让它们把屋子拆了。”",
        "你很快找到需要补的缺口：后侧栅栏断了几块板，新木板和工具就堆在附近。你蹲下检查时，感觉到一道视线。栅栏另一边，一个正在打理花园的成年人正隔着缝隙盯着你，表情很不好看。你试着点头示意，对方却没有回应，你只好埋头干活。",
        "活很费劲，但还算顺利。你拆下旧板，把新板比到位，扶正，捏住钉子，举起锤子——",
        "锤头砸在了拇指上。你痛得倒吸一口气，钉子脱手，整个人蹲下去，眼眶都热了。那股火气在胸口翻涌，你很想立刻做点什么。",
    ];
    scene.choices = [
        { id: "throwHammer", label: "把锤子摔在地上" },
        { id: "curseLoudly", label: "忍不住骂出声" },
    ];
    scene.summary = "你砸到了拇指，还是把栅栏修完了。";
    return scene;
}

function trOddJobBuildWeedsEvent(job, pay) {
    const scene = trOddJobMakeScene(job, pay);
    scene.kind = "event";
    scene.eventId = "weeds-fall-in-mud";
    scene.paragraphs = [
        "你走近屋子时，先注意到草坪边的洒水器正开着。这个时间浇水实在奇怪，地面被泡得发软，泥浆顺着鞋边往下陷。你敲了门，一个身形高大的成年人来开门，听你提起洒水器，脸上露出困惑的表情。",
        "对方在控制面板前摆弄了一阵，水终于停了。你分不清屋主是没睡醒还是喝了酒，对方说话很慢，眼神也没怎么聚焦。“拔掉一些杂草，我就付钱，对吧？”屋主递来一副手套，转身回了屋。",
        "活比预想中容易。泥土又软又湿，草根一拽就松，只是没到脚踝的泥让人不太舒服。一刻钟过去，大部分杂草都被清掉了，只剩几株特别粗壮的留到最后。",
        "你活动了一下手指，双手握住最大的一株，把整个人的重量压上去，狠狠一拔。草根先是松了一点，又松了一点；接着——“啵”的一声，整株杂草飞了出来。",
        "你收不住力，向后摔进泥里，泥水溅了一身。你呻吟着爬起来，衣服湿透，头发和脸上全是泥。屋主闻声出来，看见你这副样子，愣了一下，连忙问你有没有事，又尴尬地表示可以帮你把衣服洗了：“就几分钟。不过你得在外面等，我爱人还在睡。我可以给你一条毛巾，至少遮得住。”",
    ];
    scene.choices = [
        { id: "walkHome", label: "谢绝，就这样走回家" },
        { id: "washClothes", label: "让他帮忙洗衣服" },
    ];
    scene.summary = "你拔草时摔进了泥里。";
    return scene;
}

function trOddJobBuildGuttersEvent(job, pay) {
    const scene = trOddJobMakeScene(job, pay);
    scene.kind = "event";
    scene.eventId = "gutters-ladder-wedgie";
    scene.paragraphs = [
        "你走到门前时，一个身形高大的成年人正坐在门廊上抽烟。对方打量了你一眼，把烟掐灭，撑着扶手站起来；下台阶时走得很慢，显然这就是屋主请人来的原因。“比我想的年轻些。”屋主说，“不过能干完就行。上面堵着落叶、树枝之类的东西，麻烦得很。梯子在这边，有些地方可能得爬上屋顶才够得着，小心点。”",
        "屋主嘴上提醒，神情却并不怎么在意你会在屋顶上遇到什么危险。报酬不错，你也没多说什么，把梯子架到屋檐下，开始一遍遍爬上去、清沟、下来、挪梯子。活不算太难，没过多久就快结束了。",
        "但屋主有一点说对了：角落里有东西卡得很死，站在梯子上根本拽不出来。你小心爬到最高一级，慢慢踏上屋顶。其实不算很高，可低头看见地面时，你还是有点发晕，臀部不由自主地绷紧。",
        "你跪下来，手脚并用地挪到堵塞处。一截粗树枝正好卡进了沟槽里。你想留一只手扶住屋顶，可要把它弄出来只能双手用力。你挪到树枝后侧，握紧，猛地一拽——",
        "树枝比看起来松得多，受力的反冲把你推得向后倒，整个人摔在屋顶上。还没等反应过来，你已经开始往下滑。你伸手去抓任何能抓的东西，却什么也没够到，只能闭紧眼睛，感觉身体滑出屋檐。",
    ];
    scene.choices = [{ id: "continue", label: "继续" }];
    scene.summary = "你从屋顶上滑了下去。";
    return scene;
}

function trOddJobBuildEventScene(job, pay) {
    if (job.type === "fence") return trOddJobBuildFenceEvent(job, pay);
    if (job.type === "weeds") return trOddJobBuildWeedsEvent(job, pay);
    if (job.type === "gutters") return trOddJobBuildGuttersEvent(job, pay);
    return trOddJobBuildMowEvent(job, pay);
}

function trOddJobScene() {
    const scene = V.tr_oddjob_scene;
    if (
        !trIsPlainObject(scene) ||
        typeof scene.jobId !== "string" ||
        !Array.isArray(scene.paragraphs) ||
        !Array.isArray(scene.choices) ||
        scene.day !== trToday()
    ) {
        if (scene !== null && scene !== undefined) V.tr_oddjob_scene = null;
        return null;
    }
    return scene;
}
window.trOddJobScene = trOddJobScene;

function trOddJobHasUnderwear() {
    const worn = V.worn && V.worn.under_lower;
    return Boolean(worn && worn.name && worn.name !== "naked");
}
window.trOddJobHasUnderwear = trOddJobHasUnderwear;

function trOddJobIsHot() {
    const weather = window.Weather;
    if (!weather) return false;
    let apparent = weather.apparentTemperature;
    if (!Number.isFinite(apparent)) apparent = weather.temperature;
    if (!Number.isFinite(apparent) && weather.Temperature && typeof weather.Temperature.getCelsius === "function") {
        apparent = weather.Temperature.getCelsius();
    }
    return Number.isFinite(apparent) && apparent > TR_ODD_JOB_RULES.hotApparentTemperature;
}
window.trOddJobIsHot = trOddJobIsHot;

function trOddJobTake(jobId) {
    const state = trOddJobsEnsure();
    const activeScene = trOddJobScene();
    if (activeScene) return activeScene;
    if (!state.ids.includes(jobId) || state.done.includes(jobId)) {
        trSetActionResult("oddjob.gone");
        return null;
    }
    const job = trOddJobConfigById(jobId);
    if (!job) {
        trSetActionResult("oddjob.gone");
        return null;
    }

    const storedPay = state.pays[jobId];
    const pay = Number.isFinite(storedPay) ? trCountInt(storedPay, 0) : trOddJobRandomInt(job.payMin, job.payMax);
    const eventRoll = trOddJobRandomInt(1, TR_ODD_JOB_RULES.eventRollCount);
    const scene = eventRoll === 1
        ? trOddJobBuildEventScene(job, pay)
        : trOddJobBuildGenericScene(job, pay);
    V.tr_oddjob_scene = scene;
    return scene;
}
window.trOddJobTake = trOddJobTake;

function trOddJobResolveMowEvent(choiceId) {
    const base = { minutes: 60, effects: { energy: -3, hygiene: 0, moodlets: [{ id: "pained", hours: 5 }] } };
    if (choiceId === "letGo") {
        return Object.assign(base, {
            zeroPay: true,
            paragraphs: [
                "你判断自己拉不住它，也不算蠢到非要继续试，于是在割草机拐过树篱时松了手。惯性带着你向前翻滚，最后头朝下栽进一丛灌木。",
                "你花了点时间才回过神，从灌木里挣出来；下半身还露在外面，这让你顾不上别的，赶紧把衣服拉好。远处传来一声巨响——割草机撞上了露台，冒起烟，终于停了下来。",
                "屋主被声音惊出来，先看割草机，再看向你，脸色很快沉了下来。“到底怎么回事？”你简单解释了经过，尽量略过丢人的部分，还提醒对方草坪确实割完了。“出去。”屋主咬着牙说，目光还停在机器撞出的凹痕上。",
                "你试着提工钱，对方的眼神让你把后半句话咽了回去。屋主明确说不会付钱，还让你趁早离开。你只能拉着衣服，带着一身擦伤走出院子。",
            ],
            summary: "失控的割草机撞上了露台，你一分钱也没拿到。",
        });
    }
    if (choiceId !== "holdOn") return null;
    return Object.assign(base, {
        paragraphs: [
            "你想到撞坏东西后要赔的钱，忍住了松手的念头，把把手抓得更紧，试图找出让机器停下来的办法。它像是在自动绕圈：每回靠近障碍就转向；可速度越来越快，迟早会来不及转弯。",
            "更糟的是，屋主的车就停在车道上。撞上那辆车，赔偿绝不会是小数目。你想起以前家里有人撞坏车镜后被迫拿零花钱抵债的事，心里一紧。",
            "割草机又一次冲向树篱，开始转弯。你趁这一下把整个人的重量压向反方向，连人带机器一起摔进灌木。耳朵嗡嗡作响，眼前也花了好一会儿；膝盖传来尖锐的刺痛，似乎擦破了皮。",
            "让你回神的是一声轻响——像是快门。你这才意识到自己下半身还没遮住，慌忙去拽衣服。旁边有人快步靠近，一只手把你的手臂拉出来，又别过脸去。“你没事吧？”那是个路过的成年人，目光刻意避开你。",
            "你连声道谢，总算把衣服整理好。对方却在这时匆匆告别，转身就走。你余光扫到草地上的手机：屏幕还亮着，正停在拍照界面，缩略图里赫然是刚才那副狼狈的样子。你脸上一热，却来不及再说什么。",
            "你把那台该死的割草机推回车库，叫来屋主。屋主似乎没听见刚才的动静，检查过草坪后按约定付了钱。你接过工钱往回走，只希望那张照片不要真的传到网上。",
        ],
        effects: {
            energy: -3,
            hygiene: 0,
            moodlets: [
                { id: "pained", hours: 5 },
                { id: "seen_naked", hours: 5 },
            ],
        },
        summary: "你冒险拦下了割草机，拿到了工钱，也被人拍下了狼狈的样子。",
    });
}

function trOddJobResolveFenceEvent(choiceId) {
    if (choiceId === "throwHammer") {
        return {
            minutes: 120,
            payDelta: -TR_ODD_JOB_RULES.fenceLightPenalty,
            effects: { energy: -3, hygiene: 0, moodlets: [{ id: "pained", hours: 5 }] },
            paragraphs: [
                "你压不住火，狠狠把锤子往地上一摔。锤子却弹了起来，飞出意想不到的角度——接着是一声清脆的碎裂声。院灯的小灯泡被砸得粉碎。",
                "你低声骂了一句，跪下来缓了缓，然后更加小心地把剩下的活干完，收拾好工具和碎玻璃。",
                "屋主出来检查时，你主动承认了。对方看看院灯，又看看你贴着创可贴的拇指，露出无奈又同情的表情：“这事难免，幸好没伤到别的东西。灯的钱得从工钱里扣，不过人没事就好。下次还是得管管脾气，刚才要是砸到自己就麻烦了。”",
                "你认了这个结果，道谢又道歉。屋主送你到前院，按扣掉灯钱后的数目结了账。",
            ],
            summary: "你失手打碎了院灯，工钱里扣掉了五个英镑。",
        };
    }
    if (choiceId !== "curseLoudly") return null;
    return {
        minutes: 120,
        effects: {
            energy: -3,
            hygiene: 0,
            moodlets: [
                { id: "pained", hours: 24 },
                { id: "spanked", hours: 12 },
            ],
        },
        paragraphs: [
            "你压不住声音，脱口骂了一句。骂完才意识到自己喊得有多响，连忙捂住嘴。四周静了下来，你松了口气——这里没有家里人听见，应该不会有事。",
            "至少你是这么以为的。栅栏另一边的成年人已经站到了缺口前，脸色铁青。还没等你解释，对方一把抓住你的手臂，把你从缺口里拽到了对面。",
            "你站稳时，对方已经把你按在了膝头。你试图挣扎，却被牢牢制住；一下、两下，园艺铲的木柄落在身后，带着火辣辣的疼。对方一边数落你不该在院子里乱骂，一边又补了不轻不重的两下。",
            "等对方终于松开手，你狼狈地爬起来，身后还在一阵阵发烫。邻居冷冷地看了你一眼，转身回了屋。你回到缺口另一边，整理好衣服，花了好一会儿才重新拿起锤子。剩下的活干得格外安静，每次瞥见邻居家的后门，你都会下意识绷紧。",
            "活总算干完了。屋主检查后按约定付钱，没追问你为什么这么安静。你收了工钱，尽量不引人注意地离开。",
        ],
        summary: "你的一嗓子招来了邻居的惩罚，但工钱一分没少。",
    };
}

function trOddJobResolveWeedsEvent(choiceId) {
    if (choiceId === "washClothes") {
        return {
            minutes: 30,
            effects: { energy: 0, hygiene: 0, moodlets: [] },
            paragraphs: [
                "你还是答应了。屋主取来一只装脏衣服的塑料袋和一条白毛巾，指向屋侧垃圾桶后面一个不容易被看见的位置。你走过去，确认四下无人，脱下湿透的衣裤，匆匆用毛巾把自己裹好。",
                "把衣服交出去时，你还是觉得有点别扭：刚认识不久的人正拿着你换下来的全部衣物。屋主的脸似乎红了一下，移开视线，说五到十分钟就好，让你到门廊的椅子上等。",
                "你坐下来，往后一靠。毛巾比想象中短，稍一挪动就有些遮不住；一阵风从街边吹来，你才发觉路过的人正朝这边看。有人笑了一声，你低头一看，慌忙把毛巾往下拽，脸一下烧了起来。",
                "接下来的时间你不敢再坐，只在门廊上来回踱步，手一直抓着毛巾边缘。又有人经过，投来好奇的目光，你只能假装没看见。",
                "屋主终于带着洗好、叠整齐的衣服回来。你接过衣服，回到屋侧换好，把毛巾还回去，然后结了账。除了那阵尴尬，这桩意外倒没有留下别的代价。",
            ],
            summary: "你披着毛巾等屋主洗完衣服，尴尬了一阵，但拿到了全部工钱。",
        };
    }
    if (choiceId !== "walkHome") return null;
    return {
        minutes: 30,
        effects: { energy: 0, hygiene: -50, moodlets: [] },
        paragraphs: [
            "想到要把衣服交给一个刚认识的人、自己只裹着毛巾站在前院，你觉得还是算了。你婉拒了屋主，对方有些不好意思地又道歉，随后按约定把钱付清。",
            "你顶着满身泥水往回走，鞋里每一步都发出湿漉漉的响声，身后留下断断续续的泥脚印。路人的目光让你不太自在，但至少衣服还在自己身上。",
        ],
        summary: "你谢绝了屋主的好意，带着满身泥水走回家。",
    };
}

function trOddJobGuttersNoUnderwear() {
    return {
        minutes: 60,
        effects: { energy: -3, hygiene: 0, moodlets: [{ id: "pained", hours: 8 }] },
        paragraphs: [
            "有那么一瞬间，你觉得自己完全失重。下一秒，酸痛从四肢传来——你砸进了屋主院子里的灌木丛。灌木缓冲了下坠，但枝条上满是尖刺和小虫，你立刻跳起来想把它们抖掉，又因为四肢火辣辣地疼而跪坐下去。",
            "屋主在下面喊了一声，问你有没有事，人却没有站起来，更没有过来扶。你咬着牙说没事，缓了好一会儿才起身，把梯子收好，走过去结账。",
            "“工钱你拿着，去躺一会儿吧，这一下可不轻。”屋主把说好的钱递给你。你点点头，一瘸一拐地走回街上。",
        ],
        summary: "你从屋顶摔进灌木丛，疼得缓了好一会儿。",
    };
}

function trOddJobGuttersWedgie(ripped) {
    const effect = { energy: -3, hygiene: 0, moodlets: [{ id: "pained", hours: 8 }, { id: "wedgie", hours: 10 }] };
    if (ripped) {
        return {
            minutes: 60,
            effects: effect,
            underwearRipped: true,
            paragraphs: [
                "你还没来得及抓住什么，身上的内裤就在沟沿上挂住了。全身的重量一下子落在布料和胯间，你闷叫一声，整个人悬在屋檐下，随着布料来回晃。",
                "下面爆发出一阵大笑。屋主显然看见了全过程，笑得弯下腰：“我知道笑话你不好，可这也太巧了。说不定直接摔下去还没这么疼！”你脸涨得发烫，既羞又痛，只想着赶紧结束这副样子。",
                "你听见一声轻微的撕裂声。还没想明白，身体已经往下沉了一截；下一瞬，内裤彻底撕开，你一头栽进灌木丛。你灰头土脸地爬起来，抬头看见破掉的那条内裤还挂在屋檐边随风晃。",
                "屋主显然不想让那东西继续挂在屋顶上。你只好又爬回去把它取下来，处理掉，然后收好工具结账。工钱一分不少，只是你身上少了一条内裤。",
            ],
            summary: "内裤在屋檐上挂坏了，你摔进灌木，还损失了一条内裤。",
        };
    }
    return {
        minutes: 60,
        effects: effect,
        underwearRipped: false,
        paragraphs: [
            "你还没来得及抓住什么，身上的内裤就在沟沿上挂住了。全身的重量一下子落在布料和胯间，你闷叫一声，整个人悬在屋檐下，随着布料来回晃。",
            "下面爆发出一阵大笑。屋主显然看见了全过程，笑得弯下腰：“我知道笑话你不好，可这也太巧了。说不定直接摔下去还没这么疼！”你脸涨得发烫，既羞又痛，只想着赶紧结束这副样子。",
            "你试着把自己弄下来。内裤被拉得变了形，你终于从沟沿脱开，摔进下面的灌木丛，脸朝下、臀部朝外。屋主过来扶了你一把，替你拍掉身上的叶子和刺，然后按约定付钱，还笑着提醒你最好买条新的。你接过钱，没说话，快步离开。",
        ],
        summary: "你被内裤挂在屋檐上晃了半天，最后摔进了灌木丛。",
    };
}

function trOddJobResolveGuttersEvent(choiceId) {
    if (choiceId !== "continue") return null;
    if (!trOddJobHasUnderwear()) return trOddJobGuttersNoUnderwear();
    return trOddJobGuttersWedgie(trOddJobRandomInt(1, 2) === 2);
}

function trOddJobChoose(choiceId) {
    const scene = trOddJobScene();
    if (!scene || scene.stage !== "opening") return scene;
    const allowed = scene.choices.some((choice) => choice.id === choiceId);
    if (!allowed) return scene;

    let outcome = null;
    if (scene.eventId === "mow-pulled-along") outcome = trOddJobResolveMowEvent(choiceId);
    else if (scene.eventId === "fence-hit-finger") outcome = trOddJobResolveFenceEvent(choiceId);
    else if (scene.eventId === "weeds-fall-in-mud") outcome = trOddJobResolveWeedsEvent(choiceId);
    else if (scene.eventId === "gutters-ladder-wedgie") outcome = trOddJobResolveGuttersEvent(choiceId);
    if (!outcome) return scene;

    scene.stage = "result";
    scene.paragraphs = outcome.paragraphs.slice();
    scene.choices = [];
    scene.effects = trOddJobCloneEffects(outcome.effects);
    scene.summary = outcome.summary;
    if (Number.isFinite(outcome.minutes)) scene.minutes = outcome.minutes;
    if (outcome.payDelta) scene.pay = Math.max(0, scene.pay + Math.trunc(trNum(outcome.payDelta, 0)));
    if (outcome.zeroPay) scene.pay = 0;
    if (outcome.underwearRipped) scene.underwearRipped = true;
    return scene;
}
window.trOddJobChoose = trOddJobChoose;

function trOddJobAddMoodletEffect(moodlet) {
    const hours = Math.max(0, trNum(moodlet && moodlet.hours, 0));
    if (hours < 1) return;
    const rules = TR_ODD_JOB_RULES;
    if (moodlet.id === "pained") {
        trBladderAddBaseStat("pain", 200, hours * rules.moodletHourToPain);
        trBladderAddBaseStat("stress", trNum(V.stressmax, 1000), hours * rules.moodletHourToStress);
    } else if (moodlet.id === "seen_naked") {
        trBladderAddBaseStat("stress", trNum(V.stressmax, 1000), hours * rules.moodletHourToStress);
    } else if (moodlet.id === "wedgie" || moodlet.id === "spanked") {
        trBladderAddBaseStat("pain", 200, hours * rules.moodletHourToPain);
        trBladderAddBaseStat("stress", trNum(V.stressmax, 1000), hours * rules.moodletHourToStress);
        if (trNum(V.masochism_level, 0) >= 1) {
            trBladderAddBaseStat("arousal", trNum(V.arousalmax, 1000), hours * rules.moodletHourToArousal);
        }
    }
}

function trOddJobApplyEffects(scene) {
    const effects = trOddJobCloneEffects(scene.effects);
    const energy = effects.energy;
    if (energy !== 0) {
        trBladderAddBaseStat("tiredness", 2000, -energy * TR_ODD_JOB_RULES.needScale);
    }
    const hygiene = effects.hygiene - (scene.hot ? TR_ODD_JOB_RULES.heatHygieneLoss : 0);
    if (hygiene !== 0) {
        trBladderAddBaseStat("hygiene", 2000, -hygiene * TR_ODD_JOB_RULES.needScale);
    }
    for (const moodlet of effects.moodlets) trOddJobAddMoodletEffect(moodlet);
}
window.trOddJobApplyEffects = trOddJobApplyEffects;

function trOddJobMarkUnderwearRipped() {
    const scene = trOddJobScene();
    if (scene && scene.underwearRipped) scene.underwearApplied = true;
    return scene;
}
window.trOddJobMarkUnderwearRipped = trOddJobMarkUnderwearRipped;

function trOddJobFinish() {
    const state = trOddJobsEnsure();
    const scene = trOddJobScene();
    if (!scene) return trSetActionResult("oddjob.gone");
    if (!state.ids.includes(scene.jobId) || state.done.includes(scene.jobId)) {
        V.tr_oddjob_scene = null;
        return trSetActionResult("oddjob.gone");
    }
    const job = trOddJobConfigById(scene.jobId);
    if (!job) {
        V.tr_oddjob_scene = null;
        return trSetActionResult("oddjob.gone");
    }

    const minutes = trCountInt(scene.minutes, job.minutes);
    const pay = trCountInt(scene.pay, 0);
    trOddJobApplyEffects(scene);
    if (pay > 0) trMoneyAdd(pay);
    state.done.push(scene.jobId);
    state.completed = trCountInt(state.completed, 0) + 1;
    V.tr_oddjob_scene = null;
    return trSetActionResult("oddjob.done", {
        title: job.title,
        location: job.locationName,
        pay,
        minutes,
        text: scene.summary || "你收好工钱，结束了这份零工。",
    });
}
window.trOddJobFinish = trOddJobFinish;
