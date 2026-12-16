# Pace Line & Bright Text (`pace-bright`)

A standalone plugin for [Token Monitor](https://github.com/Javis603/token-monitor) (`tmApi: 1`) that requires **no `app.asar` patching** and survives automatic app updates.

## Features

1. **Standing Even-Pace Reference Line**
   - Draws a crisp, always-visible `2px` white vertical marker on quota progress bars (`Limits` and `Home` views) showing where an even burn rate would be right now (`remaining_time / cycle_length`, or inverted in Used `%` mode).
   - Includes cycle-duration fallback for providers that omit `windowMinutes` (e.g. Claude `Session` = 5h / `Weekly` = 7d).
   - Reading:
     - **Remaining mode (`% left`)**: Bar longer than the white line = pace is conservative; shorter = burning faster than even pace.
     - **Used mode (`% used`)**: Bar shorter than the white line = pace is conservative; longer = burning faster than even pace.
2. **Brighter Dark-Mode Text & Numbers**
   - Automatically detects dark glass themes and boosts `--text` (`#ffffff`), `--number` (`#ffffff`), and `--muted` (`#d4dbe4`) without affecting light themes.

## Install

### Option 1: Install `.tmplugin` package (Recommended)
1. Download `pace-bright-<version>.tmplugin` from [Releases](https://github.com/Yanming41/token-monitor-pace-bright/releases) (or run `node scripts/pack.mjs` to build into `dist/`).
2. Open Token Monitor → **Settings → Plugins**, import/install the `.tmplugin` package, and approve/enable it.

### Option 2: Manual Folder Install
Copy `manifest.json`, `ui.js`, and `styles.css` into your Token Monitor plugins directory:
- Windows: `%APPDATA%\Token Monitor\plugins\pace-bright\`
- macOS: `~/Library/Application Support/Token Monitor/plugins/pace-bright/`
- Linux: `~/.config/Token Monitor/plugins/pace-bright/`

Then open **Settings → Plugins**, reload, and click **Enable**.

---

# 参考线与高亮白字（Token Monitor 插件）

无需修改 `app.asar` 的原生插件，自动更新不会被覆盖。

- **常驻白色理论参考线**：在「额度」和「首页」进度条上显示当前周期按时间均匀消耗的参考位置（含 Claude 5 小时 / 7 天周期自动兜底）。
- **深色模式字体提亮**：仅在深色主题下把主文字和大数字提亮为纯白 `#ffffff`，次要灰字提亮为 `#d4dbe4`。
