# Antigravity Fuel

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
