# FoxCheck

Chess.com aktivitesini takip eden, maçları analiz eden ve uzun vadeli performans logları çıkaran kişisel satranç analiz aracı.

## Özellikler

- **Hibrit Oyun Analizi:** Hamleleri yerel Stockfish motoruyla değerlendirir (`Brilliant`, `Best`, `Good`, `Mistake`, `Blunder`) ve kritik dönüm noktalarını DeepSeek ile yorumlar.
- **Gerçekçi Elo Tahmini:** Sadece Chess.com puanını değil, doğruluk oranı ve oyun aşamalarındaki performansa göre tahmini Elo hesaplar.
- **Açılış & Varyant Analizi:** Oynanan açılışları inceler, oyun tarzına uygun yeni açılışlar ve varyantlar önerir.
- **Maç Sonrası Değerlendirme:** Oyun bitiminde kendi hatalarını ve gözden kaçırdıklarını not alabileceğin yansıtma akışı sunar.
- **Uzun Vadeli Loglama:** Günlük/saatlik performans, hata trendleri ve açılış istatistiklerini yerel olarak kaydeder.
