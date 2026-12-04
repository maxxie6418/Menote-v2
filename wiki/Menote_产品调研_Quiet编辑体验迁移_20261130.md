# Menote 产品调研 · Quiet 编辑体验迁移

2026-11-30 · Quiet `980dafa` · Menote 0.4.9 `dd470ac`。[Quiet 源码基线](https://github.com/s1dashu/quiet-md/commit/980dafa5964b445aec9c488d0e699a9bfab3f9bf)

## 结论

Quiet 的整套编辑器无法直接作为 Menote 的替换组件。官网已把原生应用编成 WASM，在浏览器里运行的是包含工作区的单线程 GPUI 应用。Menote 可以参考 `.md` 编辑时的块操作、专注写作和粘贴反馈，在现有编辑器里实现。若未来要复用 Quiet 的 HTML、DocxXML 解析或编辑核心，可单独评估窄接口的 WASM 模块。 [Quiet Web 说明](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/web/README.md) · [Quiet 架构](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/docs/ARCHITECTURE.md#L3-L32)

## 上游复用边界

| 路径 | 上游实现与迁移判断 |
| --- | --- |
| 原生编辑界面 | 文本绘制、虚拟列表、菜单、鼠标和键盘输入由 GPUI 根应用负责。其长文档延迟来自桌面环境的同步绘制测试，Menote Web 端需要用自己的端到端输入、滚动和打开文档基线评估收益。 [架构](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/docs/ARCHITECTURE.md#L24-L38) · [性能测试方法](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/docs/PERFORMANCE.md#L5-L30) |
| 官网 WASM | `web/build.sh` 构建 `quiet_md` 整个程序。静态页面调用 `init()`，Rust 启动入口读取 `.qmdb` 样例库并启动 GPUI 工作区，官网通过 iframe 加载整页。现有入口只提供样例库选择，找不到供宿主挂载单个编辑器、读写 Markdown 或订阅编辑变化的接口。内存文件系统中的改动在刷新后消失，演示不含 SQLite 数据表，移动端显示截图。上游文档给出的传输体积约为 7 MB Brotli WASM 与 2 MB 字体。 [构建脚本](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/web/build.sh#L16-L24) · [浏览器启动源码](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/web.rs#L27-L127) · [官网 iframe](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/site/public/index.html#L349-L394) · [Web 平台差异](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/web/README.md#L3-L43) |
| Rust 核心 | `fdl_core` 独立于 GPUI，包含文档模型、编辑和撤销、HTML 和 Markdown 导入、Markdown 输出、DocxXML 及文件存储。源码已有 WASM 条件配置。只移植转换器可以自建 JS 接口。若连编辑核心一起替换，仍需衔接浏览器的选区、中文输入法、剪贴板和呈现，再适配 Menote 的全文读取及外部更新。 [核心清单](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/crates/core/Cargo.toml) · [核心模块](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/crates/core/src/lib.rs) |

## `.md` 文档中可观察的交互

- **块操作**。普通 Markdown 页可以使用块把手和添加按钮。输入时收起把手，空行显示添加入口，按下后移动触发拖拽，菜单只提供格式可承载的转换。Quiet 的 `/` 菜单同样按文档格式筛选命令。 [块把手](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/editor/overlays.rs#L338-L388) · [拖拽处理](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/editor/drag.rs#L339-L434) · [Markdown 菜单规则](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/editor/menus.rs#L188-L191)
- **写作专注**。普通文档菜单包含专注模式、打字机模式和段落聚焦，Markdown 与 DocxXML 共用。打字机模式通过滚动让输入位置留在稳定视线范围，段落聚焦减弱光标所在段落之外的正文。 [菜单](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/docmenu.rs#L35-L52) · [模式实现](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/typewriter.rs#L1-L46)
- **剪贴板**。富文本入口依次处理内部 DocxXML、HTML、图片与文本等来源，纯文本粘贴保留字符字面值。写入 `.md` 时，内部富文档或 HTML 导入会先过滤无法落为 Markdown 的块。可以借鉴格式识别和降级交互，浏览器的飞书、网页与图片粘贴效果还需实测。 [粘贴处理](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/editor/view.rs#L2122-L2244) · [Markdown 兼容过滤](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/crates/core/src/markdown.rs#L79-L107)
- **富文档功能**。分栏在 Markdown 插入菜单中被过滤，Markdown 导出会摊平分栏。合并单元格依赖富文档结构，Markdown 右键菜单会过滤合并、拆分操作。当前源码的浮动表格工具条仍保留合并按钮，但 GFM 表格输出无法记录跨行和跨列信息。原有 Obsidian 风格 callout 可以往返，Quiet 的富文档高亮块与此存在不同的序列化规则。 [菜单限制](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/editor/menus.rs#L188-L191) · [表格右键菜单](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/editor/ctxmenu.rs#L185-L226) · [表格工具条](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/editor/overlays.rs#L1509-L1548) · [Markdown 格式](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/docs/FORMAT.md#L75-L90) · [GFM 写出](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/crates/core/src/markdown.rs#L923-L957)

Quiet 将 `.md` 与 `.xml` 分开存储，两者在会话内都进入块树。`.md` 写回时尝试保留 YAML、未修改的行与区块空白，校验不通过时会改用规范化输出。Menote 的 FR-EDT-8 在无法对应时要保留上一次可信结果，因此替换时不能直接把 Quiet 的写出等同于现有保真契约。 [文件格式](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/docs/FORMAT.md#L195-L207) · [读取与写出实现](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/crates/core/src/markdown.rs#L740-L800)

## 许可证

Quiet 自有代码采用 MIT，复用源码或实质部分时保留版权与许可声明。Quiet 品牌及应用图标、Nucleo 商用图标不在该授权范围。若复用上游 WASM 或 vendored GPUI，随实际分发内容核对 GPUI 的 Apache-2.0 条款、字体授权及第三方清单。 [MIT 声明](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/LICENSE) · [上游许可范围](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/README.md#L214-L222) · [第三方清单](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/THIRD_PARTY.md)

## Menote 的接入点

- **组件边界。** Menote 0.4.9 在 React/Vite 中通过 `NoteEditor` 挂载 Milkdown/ProseMirror；源码态使用 textarea。普通 Note 和解锁后的加密 Note 共用这个组件。它对外提供 Markdown 与变更通知，对内还有 Milkdown 的选区格式、Wiki 链接补全、DOM 锚点和表格命令。引入另一套编辑器时，Markdown 读写只解决其中一层，现有工具栏、光标恢复、附件交互和外部更新都需要适配。Quiet Core 用块 ID 和 UTF-8 字节偏移表示选区，Menote 接口用 UTF-16 偏移。桥接时需覆盖中文、emoji 和跨块选区。[Quiet 选区模型](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/crates/core/src/editor/core.rs#L1-L37) · [编辑器宿主](../src/web/src/features/editor/NoteEditor.tsx#L76) · [适配器接口](../src/web/src/features/editor/EditorAdapter.ts#L3) · [普通 Note](../src/web/src/features/notes/NoteDocument.tsx#L763) · [加密 Note](../src/web/src/features/notes/EncryptedNoteView.tsx#L357)
- **数据边界。** 普通 Note 的正文写回会合并 YAML，计算附件引用和哈希，记录版本，并在同一 Dexie 事务中写条目与同步队列；加密 Note 走单独的密文保存、恢复副本和附件上传。Quiet 网页演示的内存文件系统只覆盖演示保存。接入需要把编辑结果交给 Menote 的原有服务，并让源码编辑、导出、同步冲突与锁定前保存读到同一份完整 Markdown。[普通保存入口](../src/web/src/features/notes/NoteDocument.tsx#L300) · [保存事务](../src/web/src/services/contentService.ts#L313) · [密文保存](../src/web/src/services/encryptionCommandService.ts#L173) · [恢复副本](../src/web/src/services/recoveryService.ts#L59)
- **兼容门槛。** FR-EDT-3/5/7/8/16 要求保留完整源码、YAML、GFM 表格、代码块、附件相对引用、未触碰块及 Obsidian 扩展。FR-EDT-9 规定正文表格写成标准 GFM。合并单元格和分栏若要成为可保存的能力，需要先确定 Markdown 表示及导出语义。Memo 和整页多维表格各有自己的编辑入口，迁移范围以普通 Note 正文为起点。[编辑需求](Menote_V2_需求说明书_v1.64.md#L147) · [TP4 开发记录](../todo/20261101-TP4-编辑体验优化/20261101-TP4-开发记录.md) · [保真实现](../src/web/src/features/editor/roundtrip.ts#L493) · [Memo 输入](../src/web/src/features/memo/QuickComposer.tsx#L64)

## 接入建议

1. **首选在现有 Note 编辑器实现块操作。** 先验证左侧块把手、就地插入菜单和拖动重排。块移动按 ProseMirror 事务处理，连同选区、撤销和滚动一起验收。Menote 已有斜杠菜单、选区浮条、专注模式和 GFM 表格工具栏，可以沿用这些入口，补齐块级操作的连贯性。[编辑器宿主](../src/web/src/features/editor/NoteEditor.tsx#L440) · [Milkdown 格式命令](../src/web/src/features/editor/milkdownAdapter.ts#L304)
2. **按实际场景评估粘贴与长文。** 如果需求集中在飞书或网页粘贴，先用样本验证能映射为现行 Markdown 的列表、表格和图片，遇到无法保留的结构时明确降级。若目标是长文输入流畅，用同一篇长文实测浏览器输入延迟、滚动、打开和保存，覆盖 Windows 中文输入法和窄屏触控。Quiet 的原生性能数据只能作为参考。[性能需求 FR-EDT-10](Menote_V2_需求说明书_v1.64.md#L156) · [Quiet 性能方法](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/docs/PERFORMANCE.md)
3. **如果目标是保留 Quiet 的整套编辑器，先验证独立接入。** 使用测试 Note 证明可载入、发出变更事件、无损取回完整 Markdown、接回保存与附件回调，再决定是否承担 Web 构建维护和适配成本。用同一份样本比较初次加载、选区及撤销、改一处后保存的正文差异，并覆盖离线、同步回声、加密恢复和触屏。[Web 入口](https://github.com/s1dashu/quiet-md/blob/980dafa5964b445aec9c488d0e699a9bfab3f9bf/src/web.rs) · [现有编辑器接口](../src/web/src/features/editor/EditorAdapter.ts)

本次以 Menote `dd470ac` 和 Quiet `980dafa` 对照源码。Menote 现有往返保真、Obsidian 和附件相关用例共 27 项通过。Quiet 的嵌入、输入法和移动端行为尚未做原型实测。
