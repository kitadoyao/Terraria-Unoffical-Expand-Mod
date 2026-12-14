

/**
 * 用途：记录一次动作的结果代码与附带数据，供后续段落渲染提示。
 * 职责：仅负责写入会话变量 V.tr_flash，不生成文案，也不决定显示时机。
 * 参数：resultCode（string）结果代码，取 <<trFlash>> 认识的值；extraFields（object）附加数据，可为空。
 * 返回：写入的这个对象。
 * 异常：不抛出。extraFields 含非法键时 Object.assign 抛 TypeError。
 * 副作用：写 V.tr_flash。
 * 前提：无。
 * 风险：连续调用会覆盖尚未显示的上一条结果，两次调用之间没有排队。
 */
function trSetActionResult(resultCode, extraFields) {
    const actionResult = { code: resultCode };
    if (extraFields) Object.assign(actionResult, extraFields);
    V.tr_flash = actionResult;
    return actionResult;
}
window.trSetActionResult = trSetActionResult;

/**
 * 用途：取出并清空上一次记录的动作结果。
 * 职责：仅负责读取与清空 V.tr_flash，不负责渲染。
 * 参数：prefix（string）可选的结果码前缀；给出时只取匹配的结果，其他结果留在存档里。
 * 返回：记录的对象；没有记录时返回 null。
 * 异常：不抛出。
 * 副作用：匹配时把 V.tr_flash 写成 null。
 * 前提：无。
 * 风险：取出后未渲染就跳页会丢失，跨页提示依赖下一页在开头调用本函数。
 */
function trTakeActionResult(prefix) {
    const storedResult = V.tr_flash;
    if (!storedResult) return null;
    if (prefix && !String(storedResult.code || "").startsWith(prefix)) return null;
    V.tr_flash = null;
    return storedResult;
}
window.trTakeActionResult = trTakeActionResult;

