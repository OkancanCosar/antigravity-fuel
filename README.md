# Antigravity Fuel

Displays remaining Gemini and other AI model group (Claude, GPT, etc.) quota percentages and reset countdowns in the bottom-right status bar of Antigravity IDE.

[Türkçe Dokümantasyon](#türkçe)

## Features

- **Status Bar:** Cleanly displays the **weekly remaining quota** and reset countdown for Gemini (e.g. `✦ Gemini: 97% - 6d 19h`).
- **Low 5-Hour Quota Warning:** Automatically appends the 5-hour quota to the status bar when it drops below `20%` (e.g. `✦ Gemini: 97% - 6d 19h | 5h: 15% - 54m`).
- **Hover Tooltip & Details Panel:** Hovering or clicking on the status bar shows **weekly** and **5-hour** quotas, progress bars, remaining times, and reset timestamps for all model groups.
- **Auto Refresh:** Updates quota info at configurable intervals and when the IDE window regains focus.

## Installation

### From Open VSX / Antigravity Extensions
1. Open the Extensions panel in Antigravity IDE (`Cmd + Shift + X` / `Ctrl + Shift + X`).
2. Search for **Antigravity Fuel** and click **Install**.

### From `.vsix`
1. Open the Extensions panel in Antigravity IDE (`Cmd + Shift + X` / `Ctrl + Shift + X`).
2. Click the `...` menu in the top-right corner and choose **Install from VSIX...**.
3. Select the `antigravity-fuel-1.0.1.vsix` file.

## Settings

| Setting                                  | Default             | Description                                                                                 |
| ---------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------- |
| `antigravityFuel.language`               | `"tr"`              | UI and duration unit language (`"tr"` → `6g 19s`, `"en"` → `6d 19h`).                       |
| `antigravityFuel.statusBarDisplay`       | `"weeklyWithLow5h"` | Quota data shown in status bar (`"weeklyWithLow5h"`, `"weekly"`, `"fiveHour"`, `"both"`).   |
| `antigravityFuel.lowFiveHourThreshold`   | `20`                | Threshold percentage below which 5-hour quota is appended in `weeklyWithLow5h` mode.        |
| `antigravityFuel.tooltipDisplay`         | `"both"`            | Quota data shown in hover tooltip (`"both"`, `"weekly"`, `"fiveHour"`).                     |
| `antigravityFuel.detailsDisplay`         | `"both"`            | Quota data shown in QuickPick details panel (`"both"`, `"weekly"`, `"fiveHour"`).           |
| `antigravityFuel.refreshIntervalSeconds` | `30`                | Quota refresh interval in seconds (minimum `10`).                                           |
| `antigravityFuel.showResetCountdown`     | `true`              | Show reset countdown in the status bar.                                                     |

## Commands

- **Antigravity Fuel: Detayları Göster** (`antigravityFuel.showDetails`)
- **Antigravity Fuel: Yenile** (`antigravityFuel.refresh`)

---

<a id="türkçe"></a>

# Antigravity Fuel (Türkçe)

Antigravity IDE'nin sağ alt status bar alanında Gemini ve diğer model gruplarının (Claude & GPT vb.) kalan kota yüzdelerini ve sıfırlanma geri sayımlarını gösterir.

## Özellikler

- **Status Bar:** Gemini için **haftalık kalan kotayı** ve sıfırlanma süresini sade biçimde gösterir (ör. `✦ Gemini: 97% - 6g 19s`).
- **Düşük 5 Saatlik Kota Uyarısı:** 5 saatlik kota `%20`'nin altına düştüğünde status bar'a otomatik olarak eklenir (ör. `✦ Gemini: 97% - 6g 19s | 5s: 15% - 54dk`).
- **Hover Tooltip & Detay Paneli:** Status bar üzerine gelindiğinde veya tıklandığında tüm model gruplarının **haftalık** ve **5 saatlik** kotalarını, ilerleme çubuklarını, kalan süreleri ve sıfırlanma tarihlerini gösterir.
- **Otomatik Yenileme:** Belirlenen aralıklarla ve pencere odaklandığında kota bilgisini günceller.

## Kurulum (.vsix)

1. Antigravity IDE'de Extensions panelini açın (`Cmd + Shift + X`).
2. Sağ üstteki `...` menüsünden **Install from VSIX...** seçeneğini seçin.
3. `antigravity-fuel-1.0.1.vsix` dosyasını seçin.

## Ayarlar

| Ayar                                     | Varsayılan          | Açıklama                                                                                     |
| ---------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------- |
| `antigravityFuel.language`               | `"tr"`              | Arayüz ve süre birimi dili (`"tr"` → `6g 19s`, `"en"` → `6d 19h`).                           |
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
