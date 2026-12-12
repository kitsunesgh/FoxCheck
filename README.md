# FoxCheck

Chess.com aktivitesini takip eden, yerel Stockfish motoru ile maçları analiz eden ve uzun vadeli performans logları çıkaran kişisel satranç analiz aracı.

## Özellikler

- **Ücretsiz Hesap Bağlantısı (Chess.com Public API):** API anahtarı veya ücretli abonelik olmadan Chess.com kullanıcı adınla son maçlarını ve istatistiklerini çeker.
- **Yerel Stockfish Analizi & Hamle İkonları:** Hamleleri yerel Stockfish WASM motoruyla değerlendirir; `Brilliant (!!)`, `Harika (!)`, `En İyi (★)`, `Mükemmel`, `İyi`, `Hatalı (?!)`, `Hata (?)` ve `Büyük Hata (??)` etiketlerini çıkarır.
- **Gerçekçi Performans Elo Tahmini:** Sadece Chess.com puanını değil, ACPL ve doğruluk oranına göre genel ve aşama bazlı (Açılış / Oyun Ortası / Oyun Sonu) tahmini Elo hesaplar.
- **Maç Sonrası Yansıtma Notu:** Oyun bitiminde *"Sence neyi yanlış yaptın?"* ve *"Eksik bir şeyler görüyor musun?"* notlarını ruh hali etiketiyle kaydedip motor analiziyle kıyaslar.
- **Açılış & Varyant Rehberi:** Oynanan açılışları renk ve kazanma oranına göre inceler, oyun tarzına uygun yeni açılışlar önerir ve kişisel varyant çalışma defteri sunar.
- **Düşük/Sıfır Token Koçluk:** Varsayılan olarak sıfır token harcayan yerel kural motoruyla özet üretir; isteğe bağlı olarak sadece kritik anları gönderen DeepSeek API veya ücretsiz yerel Ollama desteği sunar.
- **Uzun Vadeli Tracking & Loglama:** SQLite veritabanında saatlik performans/tilt analizi, Elo gelişim grafiği ve dışa aktarılabilir CSV/JSON logları tutar.

## Kurulum ve Çalıştırma

Gereksinim: **Node.js 22+** (yerleşik `node:sqlite` desteği için).

```bash
npm install
npm start
```

Uygulama `http://127.0.0.1:3470` adresinde açılır.

## Testler

```bash
npm test
```
