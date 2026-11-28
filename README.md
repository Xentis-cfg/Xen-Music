# Xen Music

Link tabanlı, reklamsız, yerel müzik çalar. Spotify veya YouTube bağlantısı yapıştırın; Xen Music şarkı listesini okur, sesi indirir ve diskten çalar.

> Yalnızca Windows için geliştirilmiştir (Windows 10/11, x64).

## Özellikler

- **Spotify desteği:** Şarkı, albüm ve çalma listesi bağlantıları. Hesap veya API anahtarı gerekmez.
- **YouTube desteği:** Tek video ve video çalma listeleri.
- **Otomatik eşleştirme:** Spotify şarkıları, sanatçı + başlık ile YouTube'da aranır ve en iyi sonuç seçilir.
- **MP3 320 kbps:** İndirme sonrası ffmpeg ile dönüştürme, kapak görseli gömme. Ayarlardan 256/192 kbps seçilebilir.
- **Yerel kitaplık:** İndirilenler diskte kalır, uygulama yeniden açıldığında korunur.
- **Reklamsız oynatma:** Oynatma tamamen yerel dosyalardan yapılır.
- **Kuyruk yönetimi:** Aynı anda 2 indirme, kalanlar sırada bekler. İlerleme, hız ve hata durumu görünür.
- **Türkçe ve İngilizce arayüz.** Sağ üstteki `TR / EN` düğmesiyle anında değişir; seçim kitaplık ayarlarına yazılır.
- **XENCOM teması:** [xencom.xyz](https://xencom.xyz) ile aynı monokrom, terminal estetiği.

## Kurulum (geliştirme)

Gereksinimler: Node.js 20+ ve npm.

```bash
npm install
npm run dev
```

İlk çalıştırmada uygulama `yt-dlp` ikilisini kendi indirir (internet bağlantısı gerekir). `ffmpeg` ise `ffmpeg-static` paketiyle birlikte gelir.

## Windows kurulum dosyası üretme

```bash
npm run dist
```

Çıktı: `release/Xen Music-0.1.0-setup.exe`. Kurulum dosyası NSIS tabanlıdır; kurulum klasörü seçilebilir. Uygulama ve kurulum simgesi `build/icon.ico` dosyasından gelir.

Kurulum dosyası kod imzalı değildir; Windows SmartScreen "Bilinmeyen yayıncı" uyarısı gösterebilir. "Ek bilgi → Yine de çalıştır" ile devam edebilirsiniz.

## Kullanım

1. Sol üstteki **Bağlantı ekle** düğmesine basın.
2. Spotify ya da YouTube bağlantısını yapıştırın.
3. Uygulama bağlantıyı çözer ve şarkı listesini önizler.
4. **Ekle** ile çalma listesini oluşturun; indirmeler otomatik başlar.
5. İndirme bitince şarkıya tıklayıp çalın.

Kısayollar:

| Kısayol | İşlev |
| --- | --- |
| `Space` | Oynat / duraklat |
| `Ctrl + ←` / `Ctrl + →` | Önceki / sonraki şarkı |
| `Esc` | Açık pencereleri kapat |

## Nasıl çalışır?

- **Spotify:** Herkese açık `open.spotify.com/embed/{tür}/{id}` sayfasındaki `__NEXT_DATA__` JSON'u okunur. Giriş, OAuth veya API anahtarı kullanılmaz. Normal (embed olmayan) sayfa bu veriyi içermediği için her zaman embed adresi kullanılır.
- **YouTube:** `yt-dlp -J --flat-playlist` ile video/çalma listesi meta verisi alınır.
- **Eşleştirme:** Spotify parçaları için `ytsearch8:sanatçı başlık` araması yapılır; süre, başlık benzerliği ve kanal ipuçlarına göre puanlama uygulanır.
- **İndirme:** `yt-dlp` en iyi ses akışını indirir, `ffmpeg` ile MP3 320 kbps'ye dönüştürür, kapağı gömer.
- **Oynatma:** Dosyalar `xen-media://` özel protokolü üzerinden sunulur; HTTP range desteği sayesinde ileri/geri sarma çalışır.

## Dosya konumları

| İçerik | Konum |
| --- | --- |
| Müzik | `%USERPROFILE%\Music\Xen Music` |
| Kitaplık verisi | `%APPDATA%\xen-music\library.json` |
| Kapak görselleri | `%APPDATA%\xen-music\covers` |
| `yt-dlp` ikilisi | `%APPDATA%\xen-music\bin` |

Müzik klasörü Ayarlar ekranından değiştirilebilir. Kitaplıktan bir şarkıyı silmek, diskteki dosyayı da siler.

## Sınırlamalar

- **Özel Spotify çalma listeleri desteklenmez.** Yalnızca herkese açık içerik okunabilir.
- Spotify embed sayfası çalma listelerinde yaklaşık 50–100 parça gösterebilir; daha uzun listelerin tamamı alınamayabilir.
- Spotify parçaları YouTube'dan eşleştirildiği için nadiren yanlış video seçilebilir (canlı kayıt, remix, farklı sürüm).
- Ses kalitesi kaynağa bağlıdır. YouTube kaynağı 320 kbps'den düşükse dosya yine 320 kbps MP3 olarak kodlanır; bu, kaynak kalitesini yükseltmez.
- Spotify ve YouTube kendi hizmet şartlarını uygular. Bu araç kişisel kullanım içindir; indirdiğiniz içeriklerin haklarına ve bulunduğunuz ülkenin telif kurallarına uymak sizin sorumluluğunuzdadır.

## Sorun giderme

- **"yt-dlp indirilemedi"**: İnternet/proxy bağlantısını kontrol edin. Ayarlar ekranından yeniden kurmayı deneyin.
- **İndirme başarısız**: Video kaldırılmış, bölgesel kısıtlı veya yaş doğrulaması gerektiriyor olabilir. Kuyrukta yeniden deneyin.
- **Eşleşme yanlış**: Parçayı silip aynı bağlantıyı tekrar ekleyin; arama sonuçları zamanla değişebilir.
- **Uygulama açılmıyor**: Başka bir Xen Music örneği çalışıyor olabilir; uygulama tek örnek kilidi kullanır.

## Güvenlik

- `contextIsolation` ve `sandbox` açık, `nodeIntegration` kapalı.
- Her IPC çağrısı yalnızca ana pencereden kabul edilir; parametreler tür, uzunluk ve şema açısından doğrulanır.
- Üretim derlemesinde katı CSP uygulanır (`default-src 'none'`, `script-src 'self'`).
- `xen-media://` protokolü yalnızca uygulamanın yönettiği klasörlerdeki dosyaları sunar.
- Şarkı silme ve dosya gösterme işlemleri yalnızca yönetilen klasörlerde çalışır.
- Kapak indirme yalnızca `http(s)` ve `image/*` kabul eder, 8 MB ile sınırlıdır.
- Tüm izin istekleri reddedilir; webview ve dış gezinme engellenir.
- Uzak hata ayıklama portu yalnızca geliştirme modunda açılabilir.

## Teknolojiler

Electron 45, electron-vite 6, Vite 8, React 19, TypeScript. Medya işleme: `yt-dlp` + `ffmpeg-static`.

## Lisans

MIT. `ffmpeg-static` ve `yt-dlp` kendi lisanslarına tabidir.
