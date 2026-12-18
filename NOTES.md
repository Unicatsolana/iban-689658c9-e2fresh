# IBAN e2fresh — catatan builder

Slug: u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9
Kit: ~/workspace/makefun-kit-iban/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9-kit/
Dibaca sebelum kode: https://make.fun/skill.md, RULES.txt dan competition.yaml kit (dua kali).

## Scoring verbatim (RULES.txt, bagian "How entries are scored: Fastest")

> make.fun wrote hidden tests from the brief and sealed them for this bounty alone. Each entry runs once per test case: it reads the case from /input/<id>.in and writes its answer to /output/<id>.out within the case's time cap. The dev phase runs the public examples; the final phase runs the hidden tests.
>
> An entry must pass every hidden test written from this brief; among those that do, the least CPU time over repeated timed runs, net of the null-entry control (a do-nothing entry timed beside them), wins, in one language, and a later entry passes an earlier entry only if faster at 95% confidence.
>
> Every entry is in one language with a repo of at most 1 MiB, to bound lookup tables.
>
> Each entrant's latest entry counts, or the one it picked before the deadline.

Tambahan verbatim dari competition.yaml (resolution.metric):

> name: CPU time
> unit: µs
> better: lower

Dan gate dari competition.yaml (harness): `gate: passed` — entry yang tidak lulus semua case tidak dapat prize, secepat apa pun.

## Tipe penilaian

- Fastest / least-CPU, bukan taste-judge, bukan skor kualitas.
- Gate dulu: lulus semua hidden test (10 test, ~95–110 ribu baris per test, cap 1,9 detik per test).
- Di antara yang lulus: CPU time terkecil, net dari null-entry control, trimmed mean run berulang.
- Program: main.ts di root repo, dijalankan `node main.ts` (Node 22), stdlib saja, tanpa network.
- I/O: baca satu-satunya file di /input/<id>.in (atau MAKEFUN_INPUT_DIR), tulis /output/<id>.out (atau MAKEFUN_OUTPUT_DIR). Stdout tidak dibaca.
- Aturan baris: buang semua spasi, upper-case sisanya. Dua karakter pertama bukan dua-duanya A-Z -> `XX INVALID`. Selain itu CC = dua huruf itu; VALID bila panjang 15–34, cocok /^[A-Z]{2}\d{2}[A-Z0-9]+$/, dan 4 karakter pertama dipindah ke akhir lalu A-Z diganti 10–35 menghasilkan bilangan ≡ 1 (mod 97). Tanpa cek daftar negara/panjang per negara; check digit 00/01/99 boleh lulus.
- Setiap baris input dapat satu baris jawaban, termasuk baris kosong dan baris spasi saja. Input UTF-8, tiap baris diakhiri LF, whitespace satu-satunya spasi U+0020. Huruf di luar A-Z tidak pernah jadi huruf awal dan tidak pernah cocok pola.

## Tiga penentu skor terbesar (urut)

1. Biaya per byte di loop utama. ~1 juta baris hidden, mayoritas byte adalah digit/huruf/spasi yang harus diklasifikasi, di-fold case-nya, dan dimasukkan ke akumulasi mod-97. Ini mendominasi CPU net; string function / regex / BigInt per baris kalah jauh (angka acuan di RULES: BigInt 3,79 dtk, string function 3,71 dtk, byte loop reduce tiap karakter 2,67 dtk, referensi 2,40 dtk total CPU 10 hidden test di mesin uji mereka).
2. Frekuensi operasi mod/divisi dan alokasi. Reduce %97 tiap karakter membuang siklus; alokasi string/array per baris memicu GC yang ikut dihitung CPU. Akumulasi chunk besar lalu reduce jarang, nol alokasi per baris, output ditulis sebagai byte ke satu Buffer.
3. Jalan pintas baris yang sudah pasti INVALID + biaya tetap per run. Test "fewer than 2 leading letters" ~2 dari 5 baris XX INVALID, test long-lines banyak baris 35–70 karakter, odd-characters ~1 dari 5 baris huruf non-A-Z: begitu baris terbukti invalid (awal bukan 2 huruf, check digit bukan digit, karakter ilegal, panjang lewat 34), sisa baris dilompati dengan pencarian LF native (memchr), bukan diproses per byte. Biaya tetap: import seminimal mungkin (node:fs saja), satu read, satu write, tanpa readdir berulang.

## Bedah leader / cutoff board (data server dari parent)

- Leader: 53,1 ms, judul leader menyebut folded-case single pass. Artinya leader sudah satu pass per byte dengan fold case murah (bukan toUpperCase per baris). Melawan dia dengan struktur yang sama persis tidak cukup; harus potong biaya per byte dan per baris invalid lebih jauh.
- Cutoff paid3: 66,5 ms. Rank4: 75,4 ms. Jarak leader ke cutoff 13,4 ms (~20%); rank4 hanya 8,9 ms di belakang cutoff, jadi posisi paid3 rapuh kalau hanya mengejar cutoff.
- Entry kita e1: not_timed, cpu kosong, unranked — tidak ada posisi paid yang hilang, tapi juga tidak ada angka board milik kita. Status kita belum terbukti sampai board memberi angka.
- Target struktur: jauh di bawah 53,1 ms, bukan sekadar di bawah 66,5 ms. Margin tipis bukan aman; cutoff bisa naik mendekati deadline (21 Des 04:00 UTC).

## Satu perubahan struktur menyerang bottleneck terbesar

Satu pass byte-level tanpa string sama sekali, dengan tiga pemotongan sekaligus di loop yang sama:

- Fold case + klasifikasi aritmetika per byte (c & ~32 untuk huruf, c-48 untuk digit), tanpa tabel lookup yang bergantung load, tanpa regex, tanpa toUpperCase/replaceAll.
- Akumulasi mod-97 di chunk: digit acc=acc*10+d, huruf acc=acc*100+(nilai 10–35), reduce %97 hanya saat acc melewati 10^9 (sekitar tiap 9 digit / 5 huruf, jauh lebih jarang dari reduce tiap karakter; ambang jauh lebih besar dari itu membuat operand %97 jadi double besar yang mahal, jadi ambang dijaga moderat). Badan IBAN (posisi >= 4) diakumulasi langsung; 4 karakter pertama tidak diproses ulang — kontribusinya digabung di akhir secara aljabar: final ≡ bodyRem * 10^6 + first4 (mod 97), dengan 10^6 mod 97 = 27.
- Early-exit invalid memakai indexOf LF native: baris XX, check digit rusak, karakter ilegal, dan panjang > 34 langsung lompat ke akhir baris. Ini menyerang test XX-heavy, long-lines, dan odd-characters sekaligus, yang tidak disentuh single-pass polos.
- Output: byte ditulis manual ke satu Buffer prealokasi (tumbuh hanya bila perlu), satu writeFileSync di akhir. Nol alokasi per baris.

## Tanggungan angka board

- Leader board: 53,1 ms — ini angka yang harus dikalahkan jauh, bukan cutoff.
- Cutoff paid3 board: 66,5 ms — lewat ini saja belum menang dan rapuh (rank4 75,4 ms dekat).
- Target kerja: struktur di atas dirancang untuk mendarat jauh di bawah 53,1 ms di board server. Ini target, bukan klaim: angka lokal hanya untuk cek valid, bukan ukuran skor dan bukan prediksi rank. Bukti hanya angka board sesudah parent submit.
