// 林地商品的库存分类与库存 id 适配。
function trForestCategory(entry) {
    if (entry.kind === "axe") return "axe";
    if (entry.kind === "seed") return entry.group === "forest" ? "sapling" : "seed";
    return "goods";
}
window.trForestCategory = trForestCategory;

function trForestStockId(entry) {
    if (entry.kind === "seed") return entry.group === "forest" ? "sapling" : entry.group;
    return entry.id;
}
window.trForestStockId = trForestStockId;
