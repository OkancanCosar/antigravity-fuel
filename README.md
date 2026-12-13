# Antigravity Fuel — AI Quota Monitor

[![Open VSX Version](https://img.shields.io/open-vsx/v/okancancosar/antigravity-fuel?style=flat-square&color=0ea5e9&label=Open%20VSX)](https://open-vsx.org/extension/okancancosar/antigravity-fuel)
[![Open VSX Downloads](https://img.shields.io/open-vsx/dt/okancancosar/antigravity-fuel?style=flat-square&color=10b981&label=Downloads)](https://open-vsx.org/extension/okancancosar/antigravity-fuel)
[![License: MIT](https://img.shields.io/github/license/okancancosar/antigravity-fuel?style=flat-square&color=6366f1)](https://github.com/okancancosar/antigravity-fuel/blob/master/LICENSE)

Monitor remaining **Gemini**, **Claude**, and **GPT** AI quota percentages, **weekly & 5-hour usage limits**, and live **reset countdowns** directly in the **Antigravity IDE** status bar.

[Türkçe Dokümantasyon](#türkçe)

![Antigravity Fuel Preview](assets/preview.png)

## Features

- **Clean Status Bar Indicator:** Displays your **weekly remaining quota** and reset countdown at a glance (e.g. `✦ Gemini: 97% - 6d 19h`).
- **Smart Low 5-Hour Alert:** Automatically appends the 5-hour quota to the status bar whenever it drops below your configured threshold (default `20%`, e.g. `✦ Gemini: 97% - 6d 19h | 5h: 15% - 54m`).
- **Rich Hover Tooltip & QuickPick Details:** Hover over or click the status bar item to view **weekly** and **5-hour** quotas, progress bars, remaining durations, and exact reset timestamps across all model groups (Gemini, Claude & GPT, etc.).
- **Auto Language Detection (EN / TR):** Automatically matches your Antigravity IDE language (`auto`), with manual override for English (`en`) or Turkish (`tr`).
- **Auto Refresh:** Refreshes automatically on a configurable schedule and whenever the IDE window regains focus.
- **100% Local & Private:** Reads quota state directly from the local Antigravity hub on `127.0.0.1` — no API keys, no external requests, no telemetry.

## Installation

### From Antigravity Extensions (Open VSX)
1. Open the Extensions panel in Antigravity IDE (`Cmd + Shift + X` / `Ctrl + Shift + X`).
2. Search for **Antigravity Fuel** and click **Install** (or view on [Open VSX Registry](https://open-vsx.org/extension/okancancosar/antigravity-fuel)).

### Manual Installation (`.vsix`)
1. Download the latest `.vsix` file from [GitHub Releases](https://github.com/okancancosar/antigravity-fuel/releases) (or package from source with `npx @vscode/vsce package`).
2. Open the Extensions panel in Antigravity IDE (`Cmd + Shift + X` / `Ctrl + Shift + X`).
3. Click the `...` menu in the top-right corner and choose **Install from VSIX...**.
4. Select the downloaded `.vsix` file.

## Settings

| Setting                                  | Default             | Description                                                                                 |
| ---------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------- |
| `antigravityFuel.language`               | `"auto"`            | UI and duration unit language (`"auto"` follows IDE language; `"en"` → `6d 19h`, `"tr"` → `6g 19s`). |
| `antigravityFuel.statusBarDisplay`       | `"weeklyWithLow5h"` | Quota data shown in status bar (`"weeklyWithLow5h"`, `"weekly"`, `"fiveHour"`, `"both"`).   |
| `antigravityFuel.lowFiveHourThreshold`   | `20`                | Threshold percentage below which 5-hour quota is appended in `weeklyWithLow5h` mode.        |
| `antigravityFuel.tooltipDisplay`         | `"both"`            | Quota data shown in hover tooltip (`"both"`, `"weekly"`, `"fiveHour"`).                     |
| `antigravityFuel.detailsDisplay`         | `"both"`            | Quota data shown in QuickPick details panel (`"both"`, `"weekly"`, `"fiveHour"`).           |
| `antigravityFuel.refreshIntervalSeconds` | `30`                | Quota refresh interval in seconds (minimum `10`).                                           |
| `antigravityFuel.showResetCountdown`     | `true`              | Show reset countdown in the status bar.                                                     |

## Commands

- **Antigravity Fuel: Show Quota Details** (`antigravityFuel.showDetails`)
- **Antigravity Fuel: Refresh Quota** (`antigravityFuel.refresh`)

---

<a id="türkçe"></a>

# Antigravity Fuel — Yapay Zeka Kota Takibi (Türkçe)

Antigravity IDE'nin sağ alt status bar alanında **Gemini**, **Claude** ve **GPT** model gruplarının kalan kota yüzdelerini, **haftalık ve 5 saatlik limitlerini** ve sıfırlanma geri sayımlarını canlı olarak gösterir.

## Özellikler

- **Sade Status Bar:** Gemini için **haftalık kalan kotayı** ve sıfırlanma süresini sade biçimde gösterir (ör. `✦ Gemini: 97% - 6g 19s`).
- **Düşük 5 Saatlik Kota Uyarısı:** 5 saatlik kota belirlenen eşiğin (`%20`) altına düştüğünde status bar'a otomatik olarak eklenir (ör. `✦ Gemini: 97% - 6g 19s | 5s: 15% - 54dk`).
- **Hover Tooltip & Detay Paneli:** Status bar üzerine gelindiğinde veya tıklandığında tüm model gruplarının **haftalık** ve **5 saatlik** kotalarını, ilerleme çubuklarını, kalan süreleri ve sıfırlanma tarihlerini gösterir.
- **Otomatik Dil Algılama (TR / EN):** Varsayılan olarak IDE dilini otomatik algılar (`"auto"`), istenirse ayarlardan Türkçe (`"tr"`) veya İngilizce (`"en"`) sabitlenebilir.
- **Otomatik Yenileme:** Belirlenen aralıklarla ve pencere odaklandığında kota bilgisini günceller.
- **Tamamen Yerel ve Gizlilik Odaklı:** Veriyi doğrudan yerel Antigravity hub'ından (`127.0.0.1`) okur — harici sunucu, API anahtarı veya telemetri içermez.

## Kurulum

### Antigravity Extensions (Open VSX) Üzerinden
1. Antigravity IDE'de Extensions panelini açın (`Cmd + Shift + X` / `Ctrl + Shift + X`).
2. **Antigravity Fuel** araması yapıp **Install** butonuna tıklayın (veya [Open VSX](https://open-vsx.org/extension/okancancosar/antigravity-fuel) üzerinden kurun).

### Manuel Kurulum (`.vsix`)
1. [GitHub Releases](https://github.com/okancancosar/antigravity-fuel/releases) sayfasından son `.vsix` dosyasını indirin (veya kaynaktan `npx @vscode/vsce package` ile üretin).
2. Antigravity IDE'de Extensions panelini açın (`Cmd + Shift + X` / `Ctrl + Shift + X`).
3. Sağ üstteki `...` menüsünden **Install from VSIX...** seçeneğini seçin.
4. İndirdiğiniz `.vsix` dosyasını seçin.

## Ayarlar

| Ayar                                     | Varsayılan          | Açıklama                                                                                     |
| ---------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------- |
| `antigravityFuel.language`               | `"auto"`            | Arayüz ve süre birimi dili (`"auto"` IDE dilini izler; `"tr"` → `6g 19s`, `"en"` → `6d 19h`). |
| `antigravityFuel.statusBarDisplay`       | `"weeklyWithLow5h"` | Status bar'da gösterilecek veri (`"weeklyWithLow5h"`, `"weekly"`, `"fiveHour"`, `"both"`).   |
| `antigravityFuel.lowFiveHourThreshold`   | `20`                | `weeklyWithLow5h` modunda 5 saatlik kotanın status bar'a eklenmesi için alt yüzde eşiği.     |
| `antigravityFuel.tooltipDisplay`         | `"both"`            | Hover detay panelinde (tooltip) gösterilecek veri (`"both"`, `"weekly"`, `"fiveHour"`).      |
| `antigravityFuel.detailsDisplay`         | `"both"`            | Genel detaylar panelinde (QuickPick) gösterilecek veri (`"both"`, `"weekly"`, `"fiveHour"`). |
| `antigravityFuel.refreshIntervalSeconds` | `30`                | Kota bilgisini yenileme sıklığı (saniye, minimum `10`).                                      |
| `antigravityFuel.showResetCountdown`     | `true`              | Status bar'da sıfırlanma geri sayımını gösterir.                                             |

## Komutlar

- **Antigravity Fuel: Detayları Göster** (`antigravityFuel.showDetails`)
- **Antigravity Fuel: Yenile** (`antigravityFuel.refresh`)

## Kaynaktan Paketleme

```bash
npx @vscode/vsce package
```
