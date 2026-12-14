

/**
 * 用途：把任意来源的值收敛成可参与算术的数值。
 * 职责：仅处理“是否为有限数”，不解释数值的业务含义，也不约束取值范围。
 * 参数：value（any）待判定的值，可为空；fallback（number）判定失败时的回退值，默认 0。
 * 返回：value 为有限数时原样返回，否则返回 fallback。
 * 异常：不抛出。Number.isFinite 对任何输入都有布尔结果。
 * 副作用：无。
 * 前提：无。
 * 风险：无。回退值由调用点给出，本函数不推断业务默认值。
 */
function trNum(value, fallback = 0) {
    if (Number.isFinite(value)) return value;
    return fallback;
}
window.trNum = trNum;

/**
 * 用途：把值收敛成计数可用的非负整数。
 * 职责：仅做有限性、非负、向下取整三步，不负责上限约束与单位换算。
 * 参数：value（any）待收敛的值，可为空；fallback（number）不满足条件时的回退值，默认 0。
 * 返回：value 是大于 0 的有限数时返回其向下取整值，否则返回 fallback。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：0 到 1 之间的小数取整后为 0 而不是 fallback，两者结果相同但语义不同。
 */
function trCountInt(value, fallback = 0) {
    if (!Number.isFinite(value)) return fallback;
    if (value <= 0) return fallback;
    const flooredValue = Math.floor(value);
    return flooredValue;
}
window.trCountInt = trCountInt;

/**
 * 用途：读取当前持币，单位为便士。
 * 职责：仅负责读 V.money 并收敛类型，不负责余额是否足够的判定。
 * 参数：无。
 * 返回：V.money 收敛后的非负整数；字段缺失或非法时为 0。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：V 已由引擎初始化。
 * 风险：无。
 */
function trMoney() {
    return trCountInt(V.money, 0);
}
window.trMoney = trMoney;

/**
 * 用途：把玩家填写或留空的出售数量换算为实际使用的数量。
 * 职责：仅区分“填了数字”与“没填”，不负责库存是否充足。
 * 参数：requestedCount（any）填写的数量，可为空；ownedAmount（number）当前持有数量。
 * 返回：requestedCount 为有限数时返回其向下取整值，否则返回 ownedAmount。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：ownedAmount 已由调用点按库存读好。
 * 风险：填写的数量超过持有量时原样返回，超出部分由调用点判定。
 */
function trStockWant(requestedCount, ownedAmount) {
    if (Number.isFinite(requestedCount)) return Math.floor(requestedCount);
    return ownedAmount;
}
window.trStockWant = trStockWant;

/**
 * 用途：向持币增加一笔金额。
 * 职责：仅负责写 V.money，不负责资金来源校验与持币上限。
 * 参数：amount（any）增加的便士数，可为空，非法值按 0 处理。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 V.money。
 * 前提：无。
 * 风险：负值按 0 处理，传入负数不会产生扣款效果。
 */
function trMoneyAdd(amount) {
    const currentMoney = trMoney();
    const addedMoney = trCountInt(amount, 0);
    const newMoney = currentMoney + addedMoney;
    V.money = newMoney;
}
window.trMoneyAdd = trMoneyAdd;

/**
 * 用途：从持币扣除一笔金额。
 * 职责：仅负责写 V.money 并把结果压在 0 以上，不负责余额是否足够的判定。
 * 参数：amount（any）扣除的便士数，可为空，非法值按 0 处理。
 * 返回：无。
 * 异常：不抛出。
 * 副作用：写 V.money。
 * 前提：无。
 * 风险：余额不足时差额不报错而是把余额写成 0，判断余额是否够是调用点的责任。
 */
function trMoneySpend(amount) {
    const currentMoney = trMoney();
    const spentMoney = trCountInt(amount, 0);
    const remainingMoney = currentMoney - spentMoney;
    V.money = Math.max(0, remainingMoney);
}
window.trMoneySpend = trMoneySpend;

/**
 * 用途：把总数均分为若干份，余数并入第一份。
 * 职责：仅处理整数拆分与余数分配，不负责份数的业务合法性。
 * 参数：totalAmount（any）待拆分的总数，可为空；partCount（any）份数，可为空。
 * 返回：长度为 partCount 的数组，各份之和等于 totalAmount 的取整值；份数取整为 0 时返回空数组。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：份数为负或非数时按 0 处理并返回空数组，调用点需要单独判空。
 */
function trSplitEven(totalAmount, partCount) {
    const shareCount = trCountInt(partCount, 0);
    if (shareCount === 0) return [];

    const wholeTotal = trCountInt(totalAmount, 0);
    const baseShare = Math.floor(wholeTotal / shareCount);
    const coveredAmount = baseShare * shareCount;
    const remainder = wholeTotal - coveredAmount;

    const shares = new Array(shareCount).fill(baseShare);
    shares[0] += remainder;
    return shares;
}
window.trSplitEven = trSplitEven;

/**
 * 用途：把便士数格式化为英镑文本。
 * 职责：仅负责格式化，不负责汇率与地区货币符号。
 * 参数：pennies（any）便士数，可为空，非有限数按 0 处理。
 * 返回：window.formatMoney 可用时返回其格式化结果，否则返回“£”加两位小数文本。
 * 异常：不抛出。window.formatMoney 自身抛错时异常向上传递。
 * 副作用：无。
 * 前提：无。
 * 风险：显示格式取自外部 formatMoney，该函数的输出变化会改变文本。
 */
function trPounds(pennies) {
    let roundedPennies = 0;
    if (Number.isFinite(pennies)) roundedPennies = Math.round(pennies);

    const hasFormatter = typeof window.formatMoney === "function";
    if (hasFormatter) return window.formatMoney(roundedPennies);

    const poundsValue = roundedPennies / 100;
    const formattedPounds = poundsValue.toFixed(2);
    return "£" + formattedPounds;
}
window.trPounds = trPounds;

/**
 * 用途：读取当前处于游戏的第几天。
 * 职责：仅把浮点天数截成整数，不负责时段与日期状态判断。
 * 参数：无。
 * 返回：window.Time.days 的向下取整值；该值非有限数时返回 NaN。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：window.Time 已由引擎初始化。
 * 风险：Time.days 缺失时返回 NaN，下游的数值比较全部为 false，流程不中断但判定失效。
 */
function trToday() {
    const elapsedDays = window.Time.days;
    return Math.floor(elapsedDays);
}
window.trToday = trToday;

/**
 * 用途：判断值是否为普通对象。
 * 职责：仅排除 null 与数组，不校验原型链与自有属性。
 * 参数：value（any）待判定的值，可为空。
 * 返回：是普通对象时返回 true，否则返回 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：类实例与 Object.create(null) 同样返回 true。
 */
function trIsPlainObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
window.trIsPlainObject = trIsPlainObject;

/**
 * 用途：判断值是否为非负有限数。
 * 职责：仅做数值与符号判定，不负责整数性。
 * 参数：value（any）待判定的值，可为空。
 * 返回：为有限数且不小于 0 时返回 true，否则返回 false。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：无。
 * 风险：0.5 这类小数返回 true，需要整数的调用点要另行取整。
 */
function trIsNonNegative(value) {
    return Number.isFinite(value) && value >= 0;
}
window.trIsNonNegative = trIsNonNegative;

/**
 * 用途：按声明表补齐对象的字段，是依赖 mod“V[x] = V[x] || 0”循环写法的通用版。
 * 职责：仅按每个字段标注的校验方式判断是否需要补缺省值，不解释字段的业务含义。
 * 参数：target（object）待补齐的对象，必须可写；fields（array）声明表，每项为 [key, mode, fallback]。
 *       mode 取 "num"（有限数）、"nonneg"（非负有限数）、"bool"、"str"、"obj"、"arr"，
 *       或传数组表示枚举白名单；fallback 为补缺省时写入的值。
 * 返回：传入的 target 本体。
 * 异常：不抛出；fields 含非法 mode 时该字段按“无效”处理并写入 fallback。
 * 副作用：就地写 target 的字段。
 * 前提：target 是普通对象。
 * 风险：枚举 mode 用 includes 比较，对象与数组字段只认白名单里的同一个引用值。
 */
function trEnsureFields(target, fields) {
    for (const [key, mode, fallback] of fields) {
        const storedValue = target[key];
        let isValid = false;
        if (mode === "num") isValid = Number.isFinite(storedValue);
        else if (mode === "nonneg") isValid = trIsNonNegative(storedValue);
        else if (mode === "bool") isValid = typeof storedValue === "boolean";
        else if (mode === "str") isValid = typeof storedValue === "string";
        else if (mode === "obj") isValid = trIsPlainObject(storedValue);
        else if (mode === "arr") isValid = Array.isArray(storedValue);
        else if (Array.isArray(mode)) isValid = mode.includes(storedValue);
        if (!isValid) target[key] = fallback;
    }
    return target;
}
window.trEnsureFields = trEnsureFields;

