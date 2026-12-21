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

## Sebelum push (WAJIB)
```sh
node scripts/update-pwa-cache.mjs     # kemas kini versi cache PWA
node --test tests/*.mjs               # semua mesti lulus
```
Jangan push jika ujian gagal. Mesej commit dalam Bahasa Melayu, contoh:
`Berita 22 Dis: JDT 2–0 Selangor, Arsenal tewaskan Chelsea`.
