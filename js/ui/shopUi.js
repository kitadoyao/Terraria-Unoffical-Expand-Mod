// 统一货架的格子图标辅助。重绘走 game/通用/商店货架部件.twee 的 trShopRedraw（<<replace>>），
// 买卖动作本身仍在各商店自己的文件里。


/**
 * 用途：生成货架格子里的图标。
 * 职责：仅把图标键或图片路径转成一段 HTML，不判断图片文件是否存在。
 * 参数：iconKey（any）图标键或图片路径，可为空；cnName（string）名称，图标缺失时取首字。
 * 返回：img 标签字符串；解析不到时回退为灰色首字。
 * 异常：不抛出。
 * 副作用：无。
 * 前提：调用点在段落里输出该字符串。
 * 风险：路径写错时表现为裂图，不回退到首字。
 */
function trShopIcon(iconKey, cnName) {
    if (iconKey) {
        const isPath = typeof iconKey === "string"
            && (iconKey.indexOf("/") >= 0 || iconKey.indexOf(".png") >= 0);
        if (isPath) {
            return `<img class="icon" src="${iconKey}" style="max-width:50px;max-height:50px">`;
        }

        const iconHtml = trIconTag(iconKey, 50);
        if (iconHtml) return iconHtml;
    }

    const firstChar = cnName ? String(cnName).slice(0, 1) : "?";
    return `<span class="grey">${firstChar}</span>`;
}
window.trShopIcon = trShopIcon;

