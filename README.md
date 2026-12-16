<div align=center>

<h1>PTab</h1>

<img width="10%" height="auto" src="public/icon.png" alt="icon">

以本地视频为背景的沉浸式新标签页扩展（支持 Chrome / Edge / Firefox）

![Manifest](https://img.shields.io/badge/Manifest-V3-blue)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react)
![Vite](https://img.shields.io/badge/Vite-7-646cff?logo=vite)
![License](https://img.shields.io/badge/License-MIT-green)

*每次打开新标签页，都是一段属于自己的安静时刻。*

</div>

> [!NOTE]
> 本项目90%以上代码由AI生成

**AI 开发文档**: [docs/.ai/index.md](docs/.ai/index.md)

---

## 功能

- **全屏视频背景** — 本地视频列表，每次打开新标签页随机或顺序选一条，完全离线，无需联网
- **多视频播放列表** — 设置面板中点击或拖拽一次添加多个视频，点击视频名立即切换，点 ✕ 从列表移除
- **实时时钟** — 大字 HH:MM + 秒数高亮，每秒更新，可在设置中整体开关
- **个性化设置** — 切换随机 / 顺序播放、开关时钟与日期、九宫格自定义时钟位置、调整遮罩深度、自定义主题色
- **轻量无依赖** — 数据存 localStorage + IndexedDB，不联网，无追踪

---

## 预览

![alt text](assets/PixPin_2026-12-16_22-17-21.webp)

---

## 安装下载

| 浏览器  | 下载                                                                                                                          |
| ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Firefox | [addons.mozilla.org/addon](https://addons.mozilla.org/addon/ptab)                                                             |
| Edge    | [microsoftedge.microsoft.com/addons](https://microsoftedge.microsoft.com/addons/detail/ptab/gcmlkopabaocfhnngmiakamfccnclnmh) |
| Chrome  | [GitHub Releases](https://github.com/igugyj/PTab/releases)（`ptab-chrome.zip`）                                               |

所有浏览器也可直接在 [GitHub Releases](https://github.com/igugyj/PTab/releases) 按版本下载：

- `ptab-firefox.xpi` — Firefox 签名版，下载后在 `about:addons` 右上角齿轮菜单选择「从文件安装附加组件」
- `ptab-chrome.zip` — Chrome / Edge，解压后在扩展页开启开发者模式并「加载已解压的扩展程序」

> Firefox 版为 AMO 未列出（self-hosted）签名，不会自动更新；下载新版 `ptab-firefox.xpi` 重新安装即可覆盖升级。

- 动态壁纸资源推荐：[MoeWalls](https://moewalls.com/) - 提供大量免费的高清动态视频壁纸（动漫/游戏/风景等），可用于寻找个人设备或新标签页的背景灵感。

---

## 项目结构

```
PTab/
├── assets/                    # 仓库静态资源
├── public/
│   ├── manifest.json          # 扩展配置（MV3）
│   └── icon.png               # 扩展图标
├── src/
│   ├── components/
│   │   ├── VideoBackground.jsx  # 全屏视频 + 遮罩
│   │   ├── Clock.jsx            # 实时时钟
│   │   └── SettingsPanel.jsx    # 设置面板（视频列表、播放模式、时钟等）
│   ├── utils/
│   │   └── db.js                # IndexedDB 播放列表存储
│   ├── App.jsx                  # 根组件 / 状态管理 / 选片逻辑
│   ├── App.css                  # 全局样式
│   └── main.jsx                 # 入口文件
├── .github/workflows/release.yml # Release 自动构建发布
├── vite.config.js               # Vite 配置
└── index.html
```

---

## 快速开始

### 环境要求

- Node.js 18+
- Google Chrome 88+ / Microsoft Edge 88+ / Firefox 109+

### 1. 安装依赖

```bash
npm install
```

### 2. 本地预览

```bash
npm run dev
# 访问 http://localhost:5173
```

### 3. 构建扩展

```bash
# Chrome / Edge
npm run build:chrome
# 产物输出到 output/chrome/

# Firefox
npm run build:firefox
# 产物输出到 output/firefox/
```

### 4. 加载到浏览器

**Chrome / Edge:**

1. 打开 `chrome://extensions/`（或 `edge://extensions/`）
2. 右上角开启 **开发者模式**
3. 点击 **加载已解压的扩展程序**
4. 选择 `output/chrome/` 文件夹

**Firefox（临时加载，开发用）:**

1. 打开 `about:debugging#/runtime/this-firefox`
2. 点击 **加载临时附加组件**
3. 选择 `output/firefox/manifest.json`

> 临时加载在 Firefox 重启后会失效。

---

## 自定义

### 视频列表与播放

打开设置面板 → 点击顶部添加区或拖拽一个 / 多个视频文件，视频会自动存入 IndexedDB 并出现在下方列表中。

- 点击列表中的视频名立即切换播放
- 点击行尾的 ✕ 从列表移除；删除正在播放的视频会自动接替下一条，清空列表则回到主题色背景
- 在 **Playback** 中切换 **Random**（默认，尽量不重复上一条）或 **Sequential**（按添加顺序轮播并回绕），保存后从下一次打开新标签页开始生效
- 支持 `.mp4`、`.webm`、`.ogg` 格式
- 旧版本保存的单个视频会在升级后自动迁移为列表第一条

### 显示开关

设置面板中的 **Clock and date** 开关控制时钟与日期行的整体显示 / 隐藏，保存后立即生效。

### 时钟位置

设置面板中的 **Clock Position** 九宫格控制时钟与日期的显示位置：点左上角即显示在左上角，共九档（四角、四边中点、居中），保存后立即生效。

### 修改字体

`App.css` 顶部换掉 Google Fonts 链接，然后全局替换 `Playfair Display` 和 `Noto Serif SC` 即可。

---

## 自动发布（GitHub Actions）

推送 `v*` 标签（须与 `public/manifest.json` 的 `version` 一致，例如 `v0.3.0`）后，`.github/workflows/release.yml` 会自动执行 lint、构建 Chrome 与 Firefox 版本，并用 AMO API 对 Firefox 版本做未列出签名（unlisted），最后创建 GitHub Release，附带 `ptab-chrome.zip` 与签名的 `ptab-firefox.xpi`。也可在 Actions 页面手动触发该工作流（仅构建、签名并上传产物，不创建 Release）。

签名需要在仓库 Secrets 中配置 `AMO_JWT_ISSUER` 与 `AMO_JWT_SECRET`（来自 addons.mozilla.org 开发者账号的 API key）。本地也可在设置 `WEB_EXT_API_KEY` / `WEB_EXT_API_SECRET` 环境变量后执行 `npm run sign:firefox`。

---

## 技术栈

| 技术         | 用途                             |
| ------------ | -------------------------------- |
| React 19     | UI 组件与状态管理                |
| Vite 7       | 构建工具                         |
| CSS3         | 样式（毛玻璃 / 动画 / CSS 变量） |
| localStorage | 设置持久化                       |
| IndexedDB    | 视频列表持久化                   |
| MV3          | 扩展规范                         |

---

## 常见问题

**视频不播放，显示深色背景？**
先确认视频格式为支持的格式（MP4 / WebM / OGG）。如果列表中的某个文件已损坏，点击其它视频名切换，或点行尾的 ✕ 将它移除。

**之前上传的视频还在吗？**
还在。升级后会自动迁移到视频列表的第一条，无需重新上传。

**切换了 Random / Sequential，为什么当前标签页没变化？**
播放模式在保存后的下一次打开新标签页时生效，当前标签页不会立即换片。

**修改代码后扩展没更新？**
重新 `npm run build:chrome`，然后在 `chrome://extensions/` 页面点击扩展的刷新图标，再打开新标签页。

**能在 Edge 上用吗？**
可以，步骤完全相同，地址栏换成 `edge://extensions/`。

---

## License

[MIT](LICENSE)
