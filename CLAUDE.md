# plus+ Football — panduan penyelenggaraan

Laman: https://plusfootball.pages.dev — portal berita bola sepak berbahasa Melayu (Malaysia), dihoskan di
Cloudflare Pages (projek `plusfootball`). Setiap push ke `main` terus dideploy.
Site ini diselenggara oleh Claude sejak 21 Dis 2026 (sebelum ini automasi ChatGPT).

## Struktur
- `news-data.js` — SEMUA berita. Satu objek setiap berita, yang terbaru di ATAS.
- `app.js` — logik paparan. Jangan letak berita di sini.
- `match-data.js`, `match-centre.js`, `intelligence.js` — data/papar perlawanan.
- `functions/api/football.js` — Cloudflare Pages Function (kunci API di server).
- `sw.js` — service worker. Senarai cache dijana oleh skrip; jangan edit tangan.

## Format berita (news-data.js)
```js
{"id":62,"category":"EPL","cover":"PASUKAN A 2–1<br><em>PASUKAN B</em>",
 "title":"…","summary":"…",
 "content":["Perenggan 1…","Perenggan 2…","Nama Sumber (DD Mmm YYYY): https://…"],
 "source":"Nama Sumber (DD Mmm YYYY)","image":"","date":"DD Mmm YYYY",
 "theme":"red","verified":true},
```
- `id`: nombor unik, satu lebih besar daripada id tertinggi sedia ada.
- `category`: HANYA `Malaysia`, `EPL`, `UCL`, `Antarabangsa`.
  - Malaysia = Liga Super, Piala FA/Malaysia, Harimau Malaya, kelab Malaysia di AFC.
  - UCL = Liga Juara-Juara UEFA sahaja. Europa League dsb. = Antarabangsa.
- `date`: tarikh terbit dalam format Melayu ringkas (Jan, Feb, Mac, Apr, Mei, Jun,
  Jul, Ogo, Sep, Okt, Nov, Dis).
- `cover`: teks pendek huruf besar; `<br><em>` sahaja dibenarkan.
- Perenggan terakhir `content` mesti ada sekurang-kurangnya satu pautan https sumber.

## Standard editorial (WAJIB)
1. Setiap fakta (skor, penjaring, minit, tarikh, petikan) mesti datang daripada
   sumber yang dibuka dan dibaca: AFC, FAM, MFL, Premier League, UEFA, FIFA,
   Bernama, RTM, Berita Harian, Harian Metro, Utusan, NST, The Star, Reuters, AP,
   AFP, BBC, The Guardian, ESPN, Sky Sports, Al Jazeera, laman rasmi kelab,
   Opta Analyst. Untuk skor, sahkan dengan sekurang-kurangnya dua sumber jika boleh.
2. Jangan terbitkan khabar angin pemindahan sebagai fakta. Jika laporan belum
   disahkan kelab, tulis "dilaporkan" dan nyatakan sumbernya, atau langkau.
3. Jangan reka statistik, petikan atau minit gol. Jika sumber tidak menyatakan,
   jangan tulis.
4. Tulis dalam Bahasa Melayu sendiri — jangan salin ayat daripada sumber.
   Gaya: tajuk bertenaga, isi ringkas 2–4 perenggan.
5. Gambar: hanya gambar berlesen (Wikimedia Commons CC) disimpan setempat sebagai
   WebP dalam `images/`, dengan rekod dalam `images/photo-credits.json`.
   Jika ragu, biarkan `"image":""` (kad teks).
6. Jangan padam atau ubah fakta berita lama kecuali membetulkan kesilapan yang
   terbukti.

## Data Liga Super (match-data.js → `malaysiaSnapshot`)
Senarai perlawanan Liga Super yang dipaparkan di halaman Skor apabila API percuma
tiada data. Format setiap baris:
`["YYYY-MM-DD","HH:MM","Tuan rumah","Pelawat",golTuanRumah,golPelawat]`
- Masa dalam MYT (24 jam). Perlawanan belum dimain: gol `null,null`.
- Nama pasukan ikut ejaan sedia ada: "Johor Darul Ta'zim", "Selangor FC",
  "Kuching City FC", "Sabah FC", "Terengganu FC", "Penang FC", "Negeri Sembilan FC",
  "Kuala Lumpur City FC", "Star City FC", "DPMM FC", "Melaka FC", "Kelantan Red Warrior FC".
- Kemas kini harian: isi skor perlawanan yang sudah tamat (sahkan dengan MFL /
  Bernama / RTM / TNT Sports), dan tambah perlawanan 14 hari akan datang dengan
  tarikh + masa daripada laman MFL, jadual rasmi MFL atau Flashscore.
- Perlawanan ditangguhkan: buang baris itu (jangan letak skor).
- Jangan padam keputusan lama yang betul. Susun ikut tarikh, kemudian masa.

## Kedudukan liga (app.js → `leagues.msl.rows`)
Format: `["Pasukan",main,bezaGol,mata]`. Kemas kini HANYA jika jadual penuh 12
pasukan yang terkini diperoleh daripada satu sumber yang boleh dipercayai, dan
jumlah perlawanan setiap pasukan konsisten dengan keputusan. Jangan campur angka
daripada sumber berbeza. Kemas kini juga medan `source` dengan nama sumber + tarikh.
Jika tidak pasti, jangan ubah.

## Sebelum push (WAJIB)
```sh
node scripts/update-pwa-cache.mjs     # kemas kini versi cache PWA
node --test tests/*.mjs               # semua mesti lulus
```
Jangan push jika ujian gagal. Mesej commit dalam Bahasa Melayu, contoh:
`Berita 22 Dis: JDT 2–0 Selangor, Arsenal tewaskan Chelsea`.
