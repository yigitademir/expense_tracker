#!/bin/bash
# ─── BütçeM — Tek Tıkla Başlat ───
# Bu script uygulamayı production modda açar (build dosyalarından).
# Terminal'e gerek kalmadan çift tıklayarak çalıştırabilirsiniz.

DIR="$(cd "$(dirname "$0")" && pwd)"
PORT=4200

# Eğer bu portta zaten çalışan bir process varsa, doğrudan aç
if lsof -i :$PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
  open "http://localhost:$PORT"
  exit 0
fi

# Build yoksa oluştur
if [ ! -d "$DIR/dist" ]; then
  echo "⏳ İlk kez çalıştırılıyor, build oluşturuluyor..."
  cd "$DIR"
  npm run build
fi

# Preview server'ı arka planda başlat
cd "$DIR"
npx vite preview --port $PORT &
SERVER_PID=$!

# Server'ın hazır olmasını bekle
sleep 2

# Tarayıcıda aç
open "http://localhost:$PORT"

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   🟢 BütçeM çalışıyor!              ║"
echo "║   → http://localhost:$PORT           ║"
echo "║   Kapatmak için Ctrl+C basın        ║"
echo "╚══════════════════════════════════════╝"
echo ""

# Server kapanana kadar bekle
wait $SERVER_PID
