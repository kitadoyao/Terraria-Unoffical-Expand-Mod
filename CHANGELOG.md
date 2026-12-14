# 更新记录

## 0.5.14.5

- 按功能重新组织 JS 与图片目录。
- 重写 JS 文件名、Twee 文件名和 widget 段落名，减少文件名与实际职责的错位。
- 将 JS 函数改为顶层 `function tr*` 声明并通过 `window` 暴露，数据继续使用 `setup.tr*`。
- 重命名函数、局部变量、段落名和 widget 名，并为尺寸、树木、酿造、矿场等模块统一前缀。
- 统一中文用词与译名，继续以 ModI18N 和 Terra Expand 的用词为准。
- 更新 `boot.json` 清单与打包流程。
- 增加 GitHub Actions Release 工作流。
