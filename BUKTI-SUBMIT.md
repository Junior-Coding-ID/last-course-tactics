# BUKTI BUILD — LAST COURSE v2 (BELUM submit/bundle/upload)

Bounty: best-turn-based-tactics-game-20261213-1600 ($100, paid 50,
R2 cutoff 11:00 WIB 14 Des 2026, deadline 23:00 WIB).
v1 R1: #7.423/8.363, skor 359.912.

## Spec v2 yang diterapkan
- ChatGPT Belajae GPT-6.2 High, 5 prompt, GATE ya,
  share https://chatgpt.com/share/6b1f261a-1c40-83ec-a979e-86a77c1263f6
  (Deep Research rate-limited, dilaporkan). Skor v1 59 -> v2 69.
- Cross-check Gemini Neon Tinggi, 3 prompt, GATE ya,
  share https://share.gemini.google/3xOfaq40C40p (DR macet 23mnt,
  dilaporkan). v1 46 vs v2 68-73. Digabung: screenshot final
  1280x720, dual highlight cyan+crimson serentak, HP bar+angka tiap
  unit, nol teks terrain / kode 2 huruf / tabrakan teks (audit
  thumbnail 400x225), WIN/LOSE terbaca serentak, palet mahogany/brass.

## Checklist v2
- [x] Tile persegi 116x116, board x220-1380 y88-784, canvas 1600x900
- [x] Header "KO BARON BEFORE FINAL CLEAR" 30px + BARON HP + WIN/LOSE
- [x] Turn strip 10 chip 80x56 nama penuh + SPD, outline emas aktif
- [x] Panel kiri YOUR CREW 4, kanan ENEMY FORCE 6 + sweep timeline
      + maks 1 intent badge ungu dari AI aktual
- [x] Bottom HUD MOVE / STRIKE / END UNIT
- [x] Cover dual: MOVE fill cyan tile legal + ATK reticle crimson
      target range, serentak; sweep border amber + hatch sudut,
      tanpa fill penuh
- [x] Roster/map/posisi persis spec (Baron 32 HP RNG 1-2)
- [x] Aktivasi SPD, MOVE lalu STRIKE, Dijkstra ortogonal unit blokir,
      Manhattan range, damage max(1,ATK+plate-DEF-plate)
- [x] AI deterministik: kabur sweep dulu, lalu serang HP terendah;
      Baron tidak bunuh diri ke sweep
- [x] Sweep R2 kol7-8, R4 kol5-6, R6 kol3-4, R8 final kol0-2;
      Baron tersapu = LOSE, WIN hanya Baron HP0 serangan hero
- [x] Screenshot 4 render asli 1280x720: S1 cover dual highlight,
      S2 Spoon->Baron 29/32 floating -3, S3 R3 sweep warning kol5-6,
      S4 victory board penuh + PLAY AGAIN + HUD

## Verifikasi (lihat laporan build)
- node tests/rules.test.mjs: 10/10
- node main.ts 2x: output byte-identik, dossier < cap
- vendor/makefun-game.ts tidak berubah dari v1
- Simulasi balance hero fokus-Baron vs AI: WIN R3, 2 hero tumbang
