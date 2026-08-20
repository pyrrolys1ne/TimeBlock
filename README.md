# TimeBlock

类 TickTick 的日程表应用。基于 **Expo SDK 54 / React Native + TypeScript**，主目标平台为 **iOS**，数据纯本地存储（SQLite），无需服务器；同时内置 **Windows 网页版预览**（浏览器直接体验全部功能）。

## 技术栈

| 层 | 选型 |
|---|---|
| 框架 | Expo SDK 54 · React Native 0.81 · React 19 · TypeScript（strict） |
| 导航 | expo-router v6（文件路由，iOS 原生 modal 交互） |
| 状态 | Zustand（tasks / lists / folders / tags / subtasks / habits / pomodoro / settings） |
| 存储 | expo-sqlite（iOS/Android 原生 SQLite；Web 端经 wa-sqlite + wasm 跑在 IndexedDB） |
| 通知 | expo-notifications（任务到期 / 习惯提醒 / 番茄钟结束；Web 端自动降级为空实现） |
| 测试 | Jest + jest-expo（`src/**/__tests__`，含搜索与 store 逻辑单测） |
| CI/构建 | EAS（云/本地构建 ipa）· GitHub Actions（自动构建 + GitHub Release） |

## 功能

- 📅 **今日页**：日期条、已过期 / 今天 / 未来 7 天分组、快速添加、已完成折叠
- 🗓 **日历**：月 / 周 / 日三种视图，日视图为时间轴（支持点击空档快速建任务、今天红线）
- ⚡ **四象限**：重要且紧急 / 重要不紧急 / 紧急不重要 / 不紧急不重要
- 🔁 **习惯打卡**：每日/每周频率、连续天数（streak）、周完成率、每日提醒
- 🍅 **番茄钟**：专注/短休息/长休息、任务关联、圆环进度、今日统计、完成后系统通知
- 🔔 **本地通知**：任务到期提醒（随任务增删改自动重排）、习惯每日提醒
- 🏷 **标签**：任务可打多个标签，任务列表显示标签色块，设置页统一管理（新建/改名/改色/删除）
- 🔍 **全局搜索**：按标题/备注/清单名/标签名模糊搜索，按更新时间排序
- 📁 **清单分组**：清单可归入分组文件夹，设置页支持折叠展开、新建/改名/删除分组（删除后清单自动解除分组）
- ☑️ **子任务**：任务内可添加多条子任务（清单项），支持勾选/改名/删除，任务行显示完成进度
- ⚙️ **设置**：浅色/深色主题、番茄钟参数、清单与分组管理、标签管理、数据导出/清空
- ✏️ **任务编辑器**：日期、时间、优先级（无/低/中/高）、清单、标签、子任务、重复规则（每天/每周选日/每月/每年）、备注

## 在 iPhone 上运行（开发预览）

1. 安装环境：Node.js ≥ 20（本项目在 Node 24 验证）。
2. 安装依赖：
   ```bash
   npm install
   ```
3. 启动开发服务器：
   ```bash
   npx expo start
   ```
4. iPhone 上到 App Store 安装 **Expo Go**，确保手机和电脑在**同一 Wi-Fi**，用相机扫描终端里的二维码（iOS 相机直接扫即可唤起 Expo Go）。若扫不通，可用隧道模式：`npx expo start --tunnel`。
5. 改动代码保存后，Expo Go 内即时热更新。

> 说明：Expo Go 是开发预览容器，正式使用/上架需要构建独立 App（见下方「产出 ipa」）。

## Windows 本机网页版预览

不用 iPhone 也能在浏览器里完整体验（任务/日历/习惯/四象限/番茄钟/设置全部可用，数据存浏览器本地）。

**方式一：开发模式（热更新，推荐）**

```bash
npm run web
```

浏览器自动打开 `http://localhost:8081`。同一 Wi-Fi 下，手机浏览器访问 `http://<电脑局域网IP>:8081` 也能预览。

**方式二：静态构建 + 任意静态服务器**

```bash
npm run export:web   # 产出 dist/（含全部路由的预渲染 HTML）
npx serve dist       # 本地静态托管，浏览器打开 http://localhost:3000
```

技术要点（已配置好，无需手动处理）：

- **expo-sqlite 在浏览器运行**：SDK 自带的 wa-sqlite 通过 Web Worker + wasm 在浏览器里执行 SQL，`metro.config.js` 已将 `.wasm` 加入资源打包，数据持久化在浏览器 IndexedDB。
- **通知与触感自动降级**：`src/services/notifications.web.ts`、`src/lib/haptics.web.ts` 为 Web 空实现（Metro 按平台自动选择文件），网页版不会因缺少原生模块而报错。
- 网页版与 iOS App 数据相互独立（各自本地存储），仅用于预览体验，不承担同步职责。

## 常用脚本

```bash
npm start          # 启动开发服务器（Expo Go / iOS 模拟器）
npm run web        # Windows 浏览器网页版预览（开发模式）
npm run typecheck  # TypeScript 类型检查
npm run export:ios # 打包校验：生成 iOS JS bundle（Windows 上无需 Mac）
npm run export:web # 网页版静态构建（产出 dist/）
```

## 产出 ipa（本地 / 云端）

### 先说结论：Windows 无法在本机编译 ipa

`.ipa` 必须由 **macOS + Xcode** 编译（苹果工具链硬性要求：Mach-O 链接、签名、bitcode 都只在 Xcode 里做）。Windows 上没有任何官方途径本机产出 ipa。本项目已配好下面三条现实路径，任选其一即可拿到 ipa。

### 路径一：GitHub Actions 自动构建（Windows 用户最省事）

仓库已含 `.github/workflows/build-ipa.yml`：在 GitHub 托管的 **macOS runner 上执行 EAS 本机构建**（`eas build --local`），把 ipa 以工件形式下载回 Windows。

1. 推送代码到 GitHub，仓库开启 Actions。
2. 配置签名（二选一）：
   - **方式 A（推荐）**：任意 Mac 上执行 `npx eas-cli login && npx eas-cli credentials --platform ios` 配置证书，然后把 Expo Access Token 存为仓库 Secrets 的 `EXPO_TOKEN`；
   - **方式 B**：把 Apple 分发证书 p12 与描述文件 base64 后存为 `CERTIFICATE_P12_BASE64` / `CERTIFICATE_PASSWORD` / `PROVISIONING_PROFILE_BASE64`。
3. 触发：Actions 页手动运行，或推送 tag（`git tag v1.0.0 && git push origin v1.0.0`）。
4. 运行成功后，在运行页 **Artifacts** 下载 `timeblock-ipa.zip`，解压即得 `.ipa`。

### 路径二：真·本地产出（需要一台 Mac）

```bash
npm install -g eas-cli
eas login
eas build --local --platform ios --profile preview
```

- 在 Mac 上用本地 Xcode 编译，产出 `build/*.ipa`（签名凭据可用 EAS 凭据管理器或项目根 `credentials.json`）。
- 若想脱离 EAS：`npx expo prebuild --platform ios` 生成 `ios/` 工程后，直接用 Xcode 打开、选签名、Product → Archive 导出 ipa。

### 路径三：EAS 云端构建（无需维护 runner）

```bash
npm install -g eas-cli
eas login
eas build --platform ios
```

云端 Mac 编译，构建完成可下载 ipa 或直接 `eas submit --platform ios` 提交上架。

**升级版：构建完自动发布到 GitHub Release**

仓库已含 `.github/workflows/eas-release.yml`：EAS 云端构建完成后，自动下载 ipa 并挂到 GitHub Release 资产页。

1. 前置：本地执行一次 `npx eas-cli init` 关联 EAS 项目；仓库 Secrets 添加 `EXPO_TOKEN`。
2. 触发：推送 tag（`git tag v1.0.0 && git push origin v1.0.0`）或 Actions 页手动运行。
3. 完成后到仓库 **Releases** 页直接下载 `timeblock.ipa`，无需登录 EAS 后台。
4. 想同时出 Android apk：在 `eas-release.yml` 中把 `--platform ios` 改为 `--platform all`，并把 `build:download` 的产物一并加入 `files`。

### 上架前准备（三条路径通用）

- `app.json` 的 `ios.bundleIdentifier`（当前占位 `com.timeblock.app`，上架前改成你自己的，如 `com.yourname.timeblock`）——**一旦对外发布不可更改**
- 图标（`assets/expo.icon` 或 `assets/images/icon.png`）
- 通知权限描述已由 `expo-notifications` 插件自动配置
- 上架材料：隐私政策、三套尺寸截图、应用描述与关键词

## 路线图

### ✅ 当前版本（MVP）
任务清单与日历三视图、四象限、习惯打卡、番茄钟、本地通知、标签、全局搜索、清单分组、子任务、设置（主题/参数/数据导出）。

### 🚀 下一步：发布 IPA（App Store）
1. 完善应用信息：`app.json` 中配置 `ios.bundleIdentifier`（当前为占位 `com.timeblock.app`）、应用图标与名称。
2. 产出 ipa：见上方「产出 ipa（本地 / 云端）」三选一（GitHub Actions 自动构建 / Mac 本机 / EAS 云）。
3. 上架分发：
   - `eas submit --platform ios` 提交 App Store Connect 审核；
   - 或先在 TestFlight 邀请测试（内测无需审核）。
4. 审核材料：隐私政策、截图（6.7"/6.5"/5.5" 三套）、应用描述与关键词。
5. 版本迭代：功能稳定后打正式版再 submit，走同一流程。

### 📋 后续规划
- 云同步与账号体系（iCloud / 自建服务）、多端同步
- 桌面小组件、锁屏快捷入口、日历订阅（ICS）
- 时间轴拖拽改期、任务时长、冲突检测
- 专注/完成趋势统计报表
- Android 适配完善（当前以 iOS 为主）

## 目录结构

```
src/
├── app/                    # expo-router 路由
│   ├── _layout.tsx         # 根布局：数据加载 + 通知初始化
│   ├── (tabs)/             # 5 个主 Tab：今天/日历/习惯/四象限/设置
│   ├── task-editor.tsx     # 任务编辑器（modal）
│   ├── search.tsx          # 全局搜索（modal）
│   └── timer.tsx           # 番茄钟（全屏 modal）
├── components/
│   ├── ui/                 # 通用组件：Sheet/Checkbox/Segmented/Stepper…
│   ├── calendar/           # 日期条/月网格/日时间轴
│   ├── task/               # 任务行/快速添加/优先级选择/标签选择器/子任务清单
│   └── habit/              # 习惯卡片/编辑器
├── db/                     # expo-sqlite 数据库与仓库层
├── store/                  # Zustand 状态（tasks/lists/folders/tags/subtasks/habits/pomodoro/settings）
├── services/notifications.ts  # 本地通知服务
├── lib/                    # 日期/重复规则/任务分组/搜索工具
├── theme/                  # 主题（浅色/深色）
├── constants/palette.ts    # 优先级/清单/标签/习惯色板
└── types.ts                # 领域类型
```

## 数据说明

- 全部数据存在设备本地 SQLite（`timeblock.db`），离线可用，无账号体系。
- 重复任务完成时自动顺延到下一次，历史完成记录保存在 `task_completions` 表。
- 番茄钟进行中退出 App 也能恢复：状态按绝对截止时间持久化，重启后自动结算。
- 清单分组（`list_folders`）与清单为一对多关系（外键 `ON DELETE SET NULL`），删除分组不会删除清单。
- 标签（`tags`）与任务为多对多关系（关联表 `task_tags`），删除标签自动解除所有任务的关联。
- 子任务（`subtasks`）随所属任务级联删除（`ON DELETE CASCADE`）。
- 设置 → 数据 → 导出 JSON 可备份；清空数据仅清除业务数据（清单保留）。

## 常见问题

**Q：Windows 上能直接编译出 ipa 吗？**
不能。`.ipa` 必须由 macOS + Xcode 编译（苹果工具链限制）。Windows 用户请走「产出 ipa」的路径一（GitHub Actions）或路径三（EAS 云构建）。

**Q：网页版和 iOS 数据互通吗？**
不通。两端各自本地存储（浏览器 IndexedDB / 设备 SQLite），网页版用于预览体验。云同步在路线图规划中。

**Q：网页版为什么没有通知和震动？**
Web 平台本身没有这两项能力，`notifications.web.ts` / `haptics.web.ts` 提供了空实现，保证网页版正常运行不报错。

**Q：`ios.bundleIdentifier` 可以随便改吗？**
正式发布前必须改成你自己的域名反写（如 `com.yourname.timeblock`）。**一旦上架对外分发后不可更改**，届时只能换新应用。

**Q：首次用 EAS 构建提示需要关联项目？**
本地执行一次 `npx eas-cli init`（会写入 projectId 到 `app.json`），或在 `app.json` 添加 `"owner": "<你的 Expo 用户名>"`。

**Q：如何运行测试？**
`npm test`（Jest + jest-expo，覆盖搜索与核心 store 逻辑）。

