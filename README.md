# Terraria Unoffical Expand Mod

为《Degrees of Lewdity》制作的社区扩展模组，围绕矿场、林地、酿酒、腌菜、冶炼、玻璃、珠宝与赶海展开。

> 内容提示：模组包含成人内容。请只在符合所在地法律和游戏年龄限制的环境中使用。  
> 本项目为社区模组，与《Degrees of Lewdity》及其作者无关。

## 内容

- 矿场：矿坑审批与额外解锁途径、贝利的矿场、仓库、隧道、偷矿与销赃、矿场卧室与浴室、魔像夜袭。
- 牧场：倒钩街建筑师、孤儿院鸡舍与畜棚、动物采购、每日产物、护理与挤奶机。
- 林地：租赁地块、伐木工、树苗与林木、砍伐、补植、林地产出与租金减免。
- 酿酒：发酵车间、酒桶、陈酿桶、配方、行情、酒吧采购部与吧台销售。
- 腌菜与果酱：炉灶、蘑菇干、空罐、摆摊与罗宾代卖。
- 冶炼与加工：熔炉、燃料、矿石、金属锭、彩绘玻璃与宝石加工；新增玛瑙与黑色彩绘玻璃。
- 珠宝商：买卖玛瑙及既有宝石、收购晶洞，并可让珠宝商敲开晶洞获得随机宝石。
- 其他：树林搜索可捡到橡果；珠宝商、赶海、海滩摊位、酒吧老板与相关 NPC 内容。

## 安装

1. 准备 ModLoader 及依赖，见 [DEPENDENCIES.md](DEPENDENCIES.md)。
2. 在 [Releases](https://github.com/kitadoyao/Terraria-Unoffical-Expand-Mod/releases) 下载 `Terraria.Unoffical.Expand.Mod.mod.zip`。
3. 把压缩包放进 ModLoader 的 `mods/` 目录，刷新游戏并启用模组。

本模组通过 ModLoader 加载，不直接改动游戏原文件。

本地测试环境的加载顺序：

```text
maplebirch
Terraria Expand Mod
Terraria Unoffical Expand Mod
ModI18N
GameOriginalImagePack
```

`ModI18N` 和 `GameOriginalImagePack` 是中文界面与图片搭配项；使用其他语言或图片包时可按自己的环境调整。  
本模组依赖 `maplebirch` 与 `Terraria Expand Mod`，其余 ModLoader 插件见 [DEPENDENCIES.md](DEPENDENCIES.md)。

当前源码对应版本：`0.5.16.0`。本地整理环境使用 DoL `0.5.12.13`。

## 目录

```text
.
├─ boot.json                 ModLoader 清单、依赖与文件列表
├─ js/                       按功能分组的脚本
│  ├─ core/                  库存、交易、制作、图标与通用工具
│  ├─ brew/                  酿酒
│  ├─ pickle/                腌菜、果酱与蘑菇干
│  ├─ forest/                林地
│  ├─ mine/                  矿场
│  ├─ smelt/                 冶炼
│  ├─ glass/                 玻璃与彩绘玻璃
│  ├─ jewel/                 珠宝
│  ├─ beach/                 赶海
│  ├─ npc/                   NPC
│  └─ ui/                    背包浮层与商店界面
├─ game/                     Twee 段落与 widget
├─ img/                      按用途分组的图片
├─ tools/package.py          本地打包脚本
└─ .github/workflows/        自动构建与发布
```

## 本地打包

需要 Python 3：

```bash
python tools/package.py
```

默认输出：

```text
dist/Terraria.Unoffical.Expand.Mod.zip
```

推送到 `v*` 标签时，GitHub Actions 会构建模组包并创建 Release。

## 开发说明

- JS 函数使用依赖模组式的顶层 `function` 声明，并通过 `window` 暴露；数据表使用 `setup.tr*`。
- `boot.json` 的 `scriptFileList`、`tweeFileList` 和 `imgFileList` 与实际文件对应。
- 发布前运行本地：`node --check`、模块加载检查和 Twee 结构检查。

## 许可

本项目使用 MIT License，见 [LICENSE](LICENSE)。

---

## English

A community expansion mod for *Degrees of Lewdity*, adding mining, forestry, brewing, pickling, smelting, glassmaking, jewellery, and beachcombing systems. This version adds the architect, orphanage farm buildings, animal purchases, daily animal products, and the milking machine.

This project contains adult content. Use it only in accordance with applicable law and the game's age requirements. It is not affiliated with *Degrees of Lewdity* or its authors.

See [DEPENDENCIES.md](DEPENDENCIES.md) for installation requirements and component links.
