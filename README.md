# 视觉参考库 · OpenCreator v2.0 公开版

面向短视频口播包装、MG 动效与 2D 动画片生产的统一视觉参考库与上游选型台：风格参数、人物与场景、开源动画库、OpenCreator 四引擎统一架构、口播卡片、11 套镜头衔接、18 条硬门禁检查清单、240 个标准动效/运镜/图解/质感词条与音效，一页浏览，一键复制提示词或 **OpenCreator 可执行 JSON**。

在线访问：`https://tomyiyi.github.io/visual-reference-library/`

## 快速打开

双击 `index.html` 即可离线使用，无需联网或安装依赖；整个目录拷贝到其他设备也能直接运行。

| 栏目 | 收录内容与用途 |
|---|---|
| 风格 | **24 套纯设计风格**（白板便签、版式设计、暗场科技、复古印刷、趣味活泼、屏幕教程、人物包装），按设计参数实时渲染 9:16 小样 |
| 架构管线 | **OpenCreator v2.0 四层统一架构**（`E-JY` 剪映 SVIP / `E-BLK` 口播积木 / `E-HF` HyperFrames·MG 主力 / `E-ANI` 2D 骨骼 IK+Rhubarb 口型）、六步交接流程与硬门禁指标，支持一键复制启动命令 |
| 人物与场景 | **10 套角色/场景/IP 资产**（含 CC0 开源角色场景包、成人向 IK 角色与国风/剧情三视图） |
| 开源动画库 | **90 套动画引擎与风格套系**（20 个 GitHub 开源动画引擎 + Lemo 66 套 + MG 套系），支持按家族筛选 |
| 口播卡片 | **3 种版式 + 27 张实战卡片**，按口播语境选卡，附画面特点与音效节奏 |
| 衔接 | **11 套连续衔接模式（C01–C11）**，带实时 CSS 示意动画与「什么不算衔接」反例说明 |
| 检查清单 | **18 条 OpenCreator 交付硬门禁**（画面安全区、`-13 LUFS` 响度与闪避、动画片六步交接、抗压缩母带与封面），支持浏览器本地逐项勾选 |
| 动作 / 镜头 / 图解 / 画面质感 | **240 个标准名称与实时动画**（★ 为口播精选），附英文标准名与代码级规格 |
| 音效 | **25 类按画面动作划分的音效**，含 CC0 纸笔/材质录音试听 |
| 资源 | 20 个精选外部开源项目与免费素材站（附授权说明） |

## 使用方式

- **网页选型**：点击任意卡片查看详情，点「复制给 AI」获取中文提示词与规格，点「复制 OpenCreator JSON」直接粘贴到 `shots.json` / `director_rules.json` / `anime_director`。
- **快捷键**：按 `/` 快速搜索，`←` `→` 切换上一张/下一张，`Esc` 关闭详情弹窗。
- **CLI 查询（供 AI Agent 调用）**：
  ```bash
  python3 query_lib.py --list-styles
  python3 query_lib.py --list-engines
  python3 query_lib.py --list-chars
  python3 query_lib.py --list-carries
  python3 query_lib.py --list-rules
  python3 query_lib.py --opencreator-json S07
  ```

## 授权与致谢

- 动作、镜头、图解、画面质感四栏的动画与原始英文规格来自 [Motion Prompt](https://github.com/showheyohtaki/motion-prompt)（MIT © 2026 Shohei Ohtaki），授权全文见 `vendor/motion-prompt/LICENSE`。本库补充了中文口播用法、精选标记与 OpenCreator JSON 导出。
- 纸笔类音效来自 Freesound，均为 CC0，逐条来源见 `assets/sfx/SOURCES.md`。标「待收录」的条目仅提供检索建议，使用 CC BY 素材时请按原站要求署名。
- 风格参数、口播卡片、11 套衔接说明与 18 条 OpenCreator 门禁清单为自研模板与工程沉淀，卡片截图数据均为示例。
- 衔接与检查清单的交互思路受 [onetake](https://github.com/feitangyuan/onetake)（PolyForm 非商用授权）启发，文案与动画逻辑按口播与动画管线场景独立重写。
- 资源栏外部链接各有独立开源/素材协议，使用前请以对方仓库或站点说明为准。
