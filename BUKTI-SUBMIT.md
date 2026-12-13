# BUKTI-SUBMIT — LAST COURSE v1

Bounty: best-turn-based-tactics-game-20261213-1600 ($100, paid 50,
deadline 23:00 WIB 14 Des 2026, R1 cutoff 05:00 WIB 14 Des 2026).
Judul entri: LAST COURSE — 10×6 table, sweep eats 2 columns every
2 rounds, 4 vs 6, intent badges.

## Analisa & cross-check (tercatat parent)
- Spec awal Claude (Free, Sonnet 5.5 High) skor 79/100.
- Cross-check Gemini Pro (Neon penalaran Tinggi, Deep Research 394 situs,
  3 prompt debat): blind 64/100 → revisi terkunci 84/100, GO bersyarat.
  Share: https://share.gemini.google/E1zqgSgeqcQB
- Spec terkunci: ~/workspace/bounty-21h00-13des/tactics-spec-revisi-gemini.md

## Checklist DNA spec P0 vs build
- [x] Canvas 2D 1600×900, nol sidebar, tanpa WebGL/emoji/font CDN/network
- [x] Top bar: judul, pil ROUND/SWEEP, turn strip SPD, KO THE BARON, RESET
- [x] Board 10×6 tile 148×104 di x60 y100; bottom action bar kartu unit +
      MOVE/STRIKE/SKILL/WAIT + END TURN kuning; font terkecil 16px
- [x] Sweep: R1 kol9 void, hazard 7-8 sapu akhir R2, 5-6 akhir R4,
      3-4 akhir R6, 0-2 FINAL R8 kalah
- [x] Peta persis spec (G gelas, P piring +1/+1, S tumpahan biaya 2,
      K kue, V void KO)
- [x] 4 pemain Tine/Spoon/Salt/Pin vs 6 musuh (3 Ant, Baron, Beetle, Wasp),
      stat/skill/CD/push/stun/plate/swarm/CrumbCall sesuai spec
- [x] Highlight gerak biru solid, serang merah putus-putus + reticle,
      hazard arsir diagonal + pil SWEEP R2
- [x] Intent badge + panah musuh (WASP→TINE 2 DMG dst di t=0)
- [x] AI BFS-greedy deterministik (kill/dmg/caster/piring/sapuan/pendekatan),
      haram berakhir di zona sapuan ronde genap (teruji)
- [x] Menang THE TABLE IS YOURS / kalah CLEARED AWAY, modal statistik +
      PLAY AGAIN
- [x] Mouse klik + keyboard Tab/1-4/panah/Enter/Escape/M/S/K/W/Spasi
- [x] Suara WebAudio sederhana (opsional, tanpa aset)
- [x] Screenshot 4× render asli kode game (scene query): S1 R1 t=0,
      S2 SKEWER -6 KO/-5 KO, S3 ROLLOUT FALLS OFF — KO, S4 Baron KO modal.
      File 1280×720 (batas dossier long-side 1280, bukan 1600×900),
      tiap file <256 KiB.

## File
- main.ts (53 baris, Node API saja, caps persis kit, tidak menghapus
  direktori output itu sendiri)
- vendor/makefun-game.ts — salinan kit apa adanya
  (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129,
  sama dengan starter kit)
- game/index.html + game/src/{data,rules,ai,render,main}.js
- screenshots/{1-start,2-skewer-ko,3-falls-off,4-baron-ko}.jpg
- tests/rules.test.mjs, README.md (3 badge live), LICENSE (MIT)

## Hasil tes (sesi build ini)
- `node tests/rules.test.mjs`: 9/9 lolos (damage+plate, jadwal sweep,
  gerak spill/glass/flyer, push void/crash/immune, CD, turn order,
  swarm, AI deterministik + kabur sapuan, intent t=0).
- `MAKEFUN_OUTPUT_DIR=<tes> node main.ts` 2×: output byte-identik
  (diff -r bersih), dossier.json 845.998 byte (< 1,5 MiB).
- Grep pola terlarang (Deno/process.cwd/__dirname) + URL http di
  game/+main.ts: 0.
- Screenshot dilihat sendiri: board dominan, terbaca thumbnail;
  perbaikan setelah lihat: turn strip tidak lagi nabrak label,
  highlight biru dilunakkan, intent disembunyikan saat mode skill
  (badge preview tidak tumpang tindih), teks kartu unit tidak kepotong.

## Prediksi pita skor/rank (dengan koreksi)
- Blind spec revisi 84/100; build memenuhi semua P0 tanpa titik potong
  (CrumbCall + Sneeze AoE tetap ada). Koreksi jujur: visual flat-cute
  bukan 3D/isometrik, animasi minim (tanpa tween gerak), intent arrow
  ramai di t=0. Prediksi pita: kompetitif papan atas paid-50, peluang
  #1 bergantung duel screenshot vs entri 3D/polish tinggi — bukan
  jaminan. Perbaikan v2 bila rank R1 lemah: tween + partikel hit,
  siluet lebih besar, kurangi clutter intent.

## Pasca-submit (diisi parent)
- Repo GitHub: (parent)
- Commit submit: (parent)
- Submission id / receipt: (parent)
- Rank/skor R1: (parent)
