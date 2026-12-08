[![Make the best pinball game](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![Rank](https://make.fun/badge/best-pinball-game-20261208-1600/lulutjati/garuda-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![Reward](https://make.fun/badge/best-pinball-game-20261208-1600/lulutjati/garuda-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

# Garuda Pinball

Meja pinball orisinal bertema pulau vulkanik: tembak bola ke kawah,
kunci tiga bola, dan bangunkan multiball Eruption. Dibangun untuk
kompetisi make.fun "Make the best pinball game".

## Cara main

Buka `game/index.html` lewat server statis apa pun (atau jalankan
`node serve.ts` lalu buka http://localhost:8080). Tidak butuh jaringan:
semua skrip, gambar, dan suara adalah file lokal atau hasil sintesis.

- **Flipper kiri:** `Z`, `A`, atau `←` — **flipper kanan:** `/`, `D`, atau `→`
- **Plunger:** tahan `Space` atau `↓` untuk mengisi, lepas untuk menembak
- **Mouse:** klik kiri/kanan meja untuk flipper; tahan saat bola diservis untuk mengisi plunger
- **Enter:** mulai / main lagi — **P:** jeda — **M:** bisu

## Aturan meja

- **3 bola** per permainan, **3 gong** (100 poin), **2 slingshot** (50 poin).
- **Target rempah** CLOVE, NUTMEG, CHILI (500 poin): jatuhkan ketiganya
  untuk bonus bank +5.000.
- **Tiga jalur lentera** (250 poin): nyalakan ketiganya untuk +1.500 dan
  pengali naik 1, sampai **x5**. Pengali reset tiap bola.
- **Volcano Ramp:** tembakan cepat ke atas masuk ke jalur kawah (1.000
  poin × combo). Tembakan kawah mengunci bola (2.500 poin); dua bola
  terkunci, tembakan ketiga memicu **Eruption**: multiball 3 bola,
  tembakan kawah selama multiball adalah **jackpot 25.000**.
- **Skill Shot:** sensor pertama setelah peluncuran adalah jalur lentera:
  +7.500.
- **Spirit Save:** bola yang jatuh dalam 6 detik setelah peluncuran
  diservis ulang, sekali per bola. Peluncuran lemah yang jatuh kembali
  ke jalur plunger juga diservis ulang.
- **Bonus akhir bola:** (target jatuh × 500 + lentera menyala × 250)
  × pengali. Skor tertinggi tersimpan di browser.

## Teknologi

- Fisika 240 Hz buatan sendiri (tanpa library): segmen, lingkaran,
  kapsul flipper dengan snap, plunger, dan ramp bezier.
- Semua gambar digambar di canvas, semua suara disintesis Web Audio
  (gong inharmonik, musik pentatonik).
- `main.ts` menyalin `game/` dan `screenshots/` lalu menulis
  `dossier.json` dengan `vendor/makefun-game.ts` dari kit.

## Struktur

```
game/
  index.html        halaman game
  src/
    config.js       konstanta tuning
    geometry.js     dinding, gong, target, sensor meja
    physics.js      mesin fisika 240 Hz
    world.js        aturan permainan
    render.js       gambar canvas
    audio.js        sintesis suara Web Audio
    input.js        keyboard dan mouse
    shots.js        adegan ?shot= untuk screenshot
    main.js         boot dan loop permainan
main.ts             program penyerahan (dossier)
vendor/
  makefun-game.ts   pustaka kit, tidak diubah
screenshots/        4 tangkapan layar dari kode game sendiri
```
