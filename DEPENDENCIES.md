# 依赖与安装

## `boot.json` 声明的依赖

| 名称 | 版本约束 | 类型 / 用途 | 来源 |
| --- | --- | --- | --- |
| TweeReplacer | `>=1.0.0` | Twee 段落替换插件 | [Lyoko-Jeremie/Degrees-of-Lewdity_Mod_TweeReplacer](https://github.com/Lyoko-Jeremie/Degrees-of-Lewdity_Mod_TweeReplacer) |
| ModLoader DoL ImageLoaderHook | `^2.19.0` | ModLoader 内置图片替换插件 | [sugarcube-2-ModLoader](https://github.com/Lyoko-Jeremie/sugarcube-2-ModLoader) |
| ReplacePatcher | `^1.0.0` | JS/CSS/段落替换插件 | [Lyoko-Jeremie/Degrees-of-Lewdity_Mod_ReplacePatch](https://github.com/Lyoko-Jeremie/Degrees-of-Lewdity_Mod_ReplacePatch) |
| ModdedFeatsAddon | `^1.0.0` | 成就扩展插件 | [Lyoko-Jeremie/DoL_ModdedFeatsAddon](https://github.com/Lyoko-Jeremie/DoL_ModdedFeatsAddon) |
| GameVersion | `>=0.5.10.12` | 游戏版本约束，不是单独的 mod 文件 | 游戏本体 / ModLoader |
| SweetAlert2Mod | `^1.0.0` | ModLoader 内置弹窗插件 | [sugarcube-2-ModLoader](https://github.com/Lyoko-Jeremie/sugarcube-2-ModLoader) |
| maplebirch | `>=5.4.2` | 模组开发框架，运行依赖 | [MaplebirchLeaf/SCML-DOL-maplebirchFramework](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework) |
| Terraria Expand Mod | `>=0.2.13.1` | 泰拉瑞亚扩展内容，运行依赖 | [Nephthelana/DOL-Terra-Expanding-Modd](https://github.com/Nephthelana/DOL-Terra-Expanding-Modd) |

## 本地测试环境中的搭配项

这些文件出现在本地 `modloader/modList.json` 中，便于中文界面和原版图片显示；它们不属于本模组的源码：

- `ModI18N-0.5.12.13-chs-1.0.1a.mod.zip` — 中文本地化包，参见 [Degrees-of-Lewdity-Chinese-Localization](https://github.com/Eltirosto/Degrees-of-Lewdity-Chinese-Localization)。
- `GameOriginalImagePack-0.5.12.13.mod.zip` — 原版图片包；如使用中文本地化发布库，请从对应 Releases 获取。

## 安装顺序

本地 ModLoader 的加载顺序为：

```text
maplebirch
Terraria Expand Mod
Terraria Unoffical Expand Mod
ModI18N
GameOriginalImagePack
```

`TweeReplacer`、`ReplacePatcher`、`ModdedFeatsAddon`、`SweetAlert2Mod`、`ImageLoaderHook` 由 ModLoader 承载或作为加载器插件安装；具体安装界面以当前 ModLoader 版本为准。

第三方 mod 的压缩包不包含在本仓库中，请从各自发布页下载。
