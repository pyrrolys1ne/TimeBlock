# 滴答计划 · TimeBlock

类 TickTick（滴答清单）的日程表应用。基于 **Expo / React Native + TypeScript**，主目标平台为 **iOS**，数据纯本地存储（SQLite），无需服务器。

## 功能

- 📅 **今日页**：日期条、已过期 / 今天 / 未来 7 天分组、快速添加、已完成折叠
- 🗓 **日历**：月 / 周 / 日三种视图，日视图为时间轴（支持点击空档快速建任务、今天红线）
- ⚡ **四象限**：重要且紧急 / 重要不紧急 / 紧急不重要 / 不紧急不重要
- 🔁 **习惯打卡**：每日/每周频率、连续天数（streak）、周完成率、每日提醒
- 🍅 **番茄钟**：专注/短休息/长休息、任务关联、圆环进度、今日统计、完成后系统通知
- 🔔 **本地通知**：任务到期提醒（随任务增删改自动重排）、习惯每日提醒
- ⚙️ **设置**：浅色/深色主题、番茄钟参数、清单管理、数据导出/清空
- ✏️ **任务编辑器**：日期、时间、优先级（无/低/中/高）、清单、重复规则（每天/每周选日/每月/每年）、备注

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

> 说明：Expo Go 是开发预览容器，正式使用/上架需要用 EAS 构建独立 App（见下）。

## 常用脚本

```bash
npm start          # 启动开发服务器
npm run typecheck  # TypeScript 类型检查
npm run export:ios # 打包校验：生成 iOS JS bundle（Windows 上无需 Mac）
```

## 上架 iOS（需要 Apple 开发者账号，$99/年）

```bash
npm install -g eas-cli
eas login
eas build --platform ios
```

EAS 云构建在云端 Mac 上产出 ipa，构建完成可用 `eas submit` 或 Transporter 上传 App Store Connect。上架前请先在 `app.json` 中修改：
- `ios.bundleIdentifier`（例如 `com.yourname.timeblock`）
- 图标（`assets/expo.icon`，可用 `npx expo start` 后按需生成，或替换 `assets/images/icon.png`）
- 通知权限描述已由 `expo-notifications` 插件自动配置

## 目录结构

```
src/
├── app/                    # expo-router 路由
│   ├── _layout.tsx         # 根布局：数据加载 + 通知初始化
│   ├── (tabs)/             # 5 个主 Tab：今天/日历/习惯/四象限/设置
│   ├── task-editor.tsx     # 任务编辑器（modal）
│   └── timer.tsx           # 番茄钟（全屏 modal）
├── components/
│   ├── ui/                 # 通用组件：Sheet/Checkbox/Segmented/Stepper…
│   ├── calendar/           # 日期条/月网格/日时间轴
│   ├── task/               # 任务行/快速添加/优先级选择
│   └── habit/              # 习惯卡片/编辑器
├── db/                     # expo-sqlite 数据库与仓库层
├── store/                  # Zustand 状态（tasks/lists/habits/pomodoro/settings）
├── services/notifications.ts  # 本地通知服务
├── lib/                    # 日期/重复规则/任务分组工具
├── theme/                  # 主题（浅色/深色）
├── constants/palette.ts    # 优先级/清单/习惯色板
└── types.ts                # 领域类型
```

## 数据说明

- 全部数据存在设备本地 SQLite（`timeblock.db`），离线可用，无账号体系。
- 重复任务完成时自动顺延到下一次，历史完成记录保存在 `task_completions` 表。
- 番茄钟进行中退出 App 也能恢复：状态按绝对截止时间持久化，重启后自动结算。
- 设置 → 数据 → 导出 JSON 可备份；清空数据仅清除业务数据（清单保留）。
