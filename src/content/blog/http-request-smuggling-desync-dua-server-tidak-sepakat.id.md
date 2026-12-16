---
title: "HTTP Request Smuggling: Saat Dua Server Tidak Sepakat"
description: "Front-end dan back-end tidak sepakat di mana request berakhir. Bedah HTTP request smuggling: CL.TE, TE.CL, CL.0, H2 downgrade, CVE terbaru, mitigasi."
slug: "http-request-smuggling-desync-dua-server-tidak-sepakat"
category: "Keamanan Siber / Tutorial"
tags: ["http request smuggling", "http desync", "http desynchronization", "cl.te", "te.cl", "cl.0", "cwe-444", "request smuggling mitigation", "cdn security", "keamanan siber"]
date: "2026-12-07"
locale: id
status: verified
---

Satu request `POST /checkout` selesai dalam 40 milidetik dan membalas `200 OK`. Body-nya 180 byte dan order itu tercatat di database tanpa protes. Tapi di seberang koneksi, back-end masih menunggu sisa body yang dijanjikan sebuah header — beberapa byte yang tidak akan pernah datang. Front-end sudah menutup transaksi; back-end masih menggantung di tengah kalimat. Beberapa detik kemudian, request user lain masuk ke koneksi yang sama: request sah, dengan cookie sesinya sendiri, yang dibaca bukan sebagai request baru melainkan lanjutan body orang sebelumnya.

Inilah HTTP request smuggling: kelas kerentanan yang menyerang batas antar-request, bukan isi request. Response-nya bisa kembali ke orang yang salah, atau tidak kembali sama sekali, dan satu-satunya gejala yang terlihat adalah user yang tiba-tiba melihat halaman milik orang lain lalu mengira dirinya kena bug UI.

Yang membuatnya licik bukan payload-nya — sering cuma satu header tambahan. Ia hidup di antara komponen, tidak menyentuh kode aplikasi Anda, jadi code review tidak akan menemukannya. Dan karena koneksi dipakai ulang, satu bug parser menjadi masalah semua user di jalur itu.

:::callout 📌 TL;DR — HTTP Request Smuggling & Desync
1. Definisi: Dua HTTP parser menentukan batas akhir sebuah request dengan cara berbeda, sehingga sebagian payload diperlakukan sebagai awal request berikutnya. Klasifikasi **CWE-444**.
2. Cara kerja: HTTP/1.1 menentukan panjang pesan dengan tiga cara — `Content-Length`, `Transfer-Encoding`, dan implicit-zero; HTTP/2 menambah cara keempat lewat framing. Beda prioritas antar-hop = desync.
3. Varian: CL.TE, TE.CL, TE.TE, CL.0, 0.CL, H2.TE/H2.CL saat downgrade, TE.0, funky chunks, dan CRLF-powered desync.
4. Dampak: bypass ACL/WAF/auth, cache poisoning, response queue poisoning yang membocorkan cookie user lain, XSS massal, sampai DoS.
5. Mitigasi: tolak pesan ambigu di edge (CL+TE), normalisasi, HTTP/2 end-to-end, matikan connection reuse saat insiden, patch parser origin.
:::

---

## 🎯 Apa Itu HTTP Request Smuggling?

HTTP request smuggling adalah kelas kerentanan di mana dua HTTP parser yang berurutan — reverse proxy atau CDN di depan, origin server di belakang — membaca batas akhir sebuah request secara berbeda, sehingga sebagian byte dari satu request diperlakukan sebagai bagian dari request lain. Dalam [CWE-444 (Inconsistent Interpretation of HTTP Requests)](https://cwe.mitre.org/data/definitions/444.html), akarnya disebut ketidaksepakatan interpretasi antar-komponen. Spesifikasi yang mengatur ini adalah [RFC 9112 §6.3](https://datatracker.ietf.org/doc/html/rfc9112#section-6.3), bagian yang mendefinisikan bagaimana panjang message body ditentukan — dan bagian yang paling mudah diimplementasikan berbeda oleh dua tim.

Analogi yang paling mendekati: bayangkan dua petugas pos yang memotong pita paket. Paket dikirim tanpa pemisah fisik antar-paket — hanya ada angka "panjang paket ini sekian sentimeter" yang ditempel di atasnya. Petugas pertama punya penggaris metrik dan memotong sesuai angka. Petugas kedua punya penggaris inci, membaca angka yang sama, dan memotong di tempat lain. Sejak itu setiap paket yang lewat bergeser: isi paket A masuk ke amplop B, label B menempel di paket C. Tidak ada yang mencuri apa pun; keduanya bekerja sesuai penggarisnya masing-masing.

Karena itu kerentanan ini hampir tidak pernah muncul sebagai error. Front-end merasa sudah meneruskan request dengan benar; back-end merasa sudah menerima request yang valid. Yang salah cuma asumsi bahwa keduanya membaca header dengan cara yang sama — dan di HTTP/1.1 asumsi itu tidak dijamin apa pun: tidak ada delimiter antar-request, tidak ada checksum panjang total, tidak ada negosiasi interpretasi.

### Request Smuggling vs Desynchronization: Beda Istilah, Beda Cakupan

Dua istilah ini sering dipakai bergantian, dan wajar: keduanya menunjuk fenomena yang sama dengan cakupan berbeda. Request smuggling adalah teknik — menyelundupkan request di dalam request lain agar dieksekusi tanpa melewati kontrol yang seharusnya. HTTP desynchronization adalah kondisinya, sekaligus nama payung seluruh kelas: koneksi dua hop yang state-nya tidak lagi sinkron. Istilah payung ini dipopulerkan PortSwigger lewat riset James Kettle; tidak ada definisi formalnya di RFC maupun CWE, yang tetap memakai frasa *inconsistent interpretation*.

Payung desync lebih lebar dari yang dibayangkan orang pada 2019. Di dalamnya ada client-side desync (CSD), di mana front-end-nya adalah browser korban sendiri dan tidak ada proxy di jalur itu — cukup satu server yang salah membaca body. Ada juga request tunnelling, di mana request attacker menjadi terowongan yang dilalui byte request lain, sering milik korban. Kettle menyebutnya desync endgame justru karena ranah ini tidak lagi butuh infrastruktur eksotis.

### Empat Cara Menentukan Panjang Pesan

Di sinilah akar teknisnya. HTTP/1.1 tidak punya satu cara untuk menyatakan "request ini selesai di sini". Ia punya tiga, lalu HTTP/2 menambahkan yang keempat. Implementasi boleh memilih prioritas berbeda selama tidak melanggar teks spesifikasi — dan di situlah celahnya:

- **`Content-Length` (CL)** — angka desimal yang menyatakan jumlah byte body. Paling tua, paling sederhana, dan paling sering dipakai. Parser yang percaya CL akan membaca tepat N byte setelah header selesai.
- **`Transfer-Encoding: chunked` (TE)** — body dipecah menjadi chunk, masing-masing diawali ukuran dalam heksadesimal, ditutup chunk berukuran `0`. Parser yang percaya TE akan membaca sampai ia menemukan chunk penutup, berapa pun byte-nya.
- **Implicit zero** — request tanpa CL dan tanpa TE dianggap tidak punya body sama sekali. Ini default yang sering tidak disadari: begitu parser menganggap panjangnya nol, semua byte setelah header dianggap awal request berikutnya.
- **HTTP/2 framing** — di HTTP/2 tidak ada satu angka panjang pesan; batasnya ditandai frame `DATA` dan flag `END_STREAM`. Framing biner ini tidak ambigu di sisi transport. Masalah muncul saat pesan itu diterjemahkan kembali ke HTTP/1.1 untuk hop berikutnya.

RFC 9112 mengantisipasi kombinasi berbahaya ini. Di [§6.3](https://datatracker.ietf.org/doc/html/rfc9112#section-6.3), kalau sebuah pesan membawa TE sekaligus CL, TE yang menang, dan pesan semacam itu "mungkin mengindikasikan upaya request smuggling" sehingga sebaiknya diperlakukan sebagai error. Aturan tegasnya ada di §6.1: server boleh menolak atau memproses dengan TE saja, tetapi *wajib menutup koneksi* setelah merespons pesan seperti itu; §6.2 menambahkan bahwa pengirim tidak boleh mengirim CL bersama TE. Itu dasar normatif untuk mitigasi paling murah: tolak, jangan pilih salah satu. Sayangnya banyak implementasi memilih "TE menang, CL diabaikan, lanjut saja" — dan di situ pintu masuknya.

## 🔀 Anatomi: Kenapa Dua Server Bisa Beda Pendapat

Request smuggling butuh tiga syarat yang harus terpenuhi sekaligus. Kalau salah satu tidak ada, kelas ini tidak bisa terjadi — dan itu berguna secara operasional, karena berarti Anda punya tiga tempat untuk memutus rantainya.

:::cards
:::card 🧩 Dua komponen yang sama-sama mem-parse HTTP dan punya opini soal batas pesan: CDN/WAF, load balancer, reverse proxy, lalu origin. Setiap hop bisa menulis ulang header.
:::
:::card 📏 Tidak sepakat soal prioritas CL vs TE, header mana yang valid, atau apakah body kosong. Satu perbedaan kecil sudah cukup: cara menghitung spasi, dua header CL, atau chunk extension.
:::
:::card 🔁 Front-end memakai connection pool dan memakai ulang koneksi untuk user lain. Sisa byte request A otomatis jadi prefix request B — dan B milik orang lain.
:::
:::

Syarat ketiga paling sering dilupakan, padahal ia yang mengubah bug parsing lokal menjadi insiden lintas user. Tanpa reuse, desync cuma menghasilkan satu request gagal. Dengan connection pool, satu koneksi melayani puluhan user per detik, dan prefix yang tertinggal tidak peduli siapa pemilik request berikutnya.

ALUR REQUEST & TITIK SPLIT
[ browser ]
    │  TLS, satu koneksi
    ▼
[ CDN edge ] ← parser #1: baca CL, teruskan body
    │  HTTP/1.1 keep-alive
    ▼
[ WAF / LB ] ← parser #2: normalisasi header
    │  connection pool (dipakai ulang!)
    ▼
[ origin app ] ← parser #3: baca TE, body masih "jalan"
    │
    ▼
[ koneksi ke DB ] state hop terakhir sudah tidak sinkron

Setiap panah adalah batas parsing baru, bukan sekadar pipa. Setiap hop membaca request, memutuskan di mana ia berakhir, lalu menulis ulang ke hop berikutnya — sering dengan header yang ditambah, dihapus, atau digabung. Di situlah dua penggaris berbeda bertemu. Di rantai CDN → WAF → LB → origin, Anda bisa punya empat parser dan hanya mengontrol satu atau dua.

## ⚙️ Varian: Dari CL.TE sampai CRLF Desync

Notasi varian dibaca sederhana: sisi kiri cara front-end membaca panjang, sisi kanan cara back-end. Jadi CL.TE berarti front-end memakai `Content-Length`, back-end memakai `Transfer-Encoding`. Sembilan baris di bawah adalah bentuk yang paling sering muncul di laporan nyata, bukan daftar lengkap.

| Varian | Front-end Baca | Back-end Baca | Kondisi Khas | Contoh 2025–2026 |
| --- | --- | --- | --- | --- |
| **CL.TE** | `Content-Length` | `Transfer-Encoding` | Kedua header dikirim; front-end percaya CL, back-end percaya TE. | Masih muncul di appliance yang belum menolak CL+TE. |
| **TE.CL** | `Transfer-Encoding` | `Content-Length` | Sisa byte muncul karena back-end berhenti lebih awal dari body sebenarnya. | Umum di proxy yang men-dechunk lalu meneruskan CL yang salah. |
| **TE.TE** | TE (satu header) | TE (header lain) | Dua header TE, satu dibuat tidak valid agar satu sisi mengabaikannya. | Dasar teknik obfuscation dan funky chunks (CVE-2026-2332). |
| **CL.0** | `Content-Length` | 0 (body diabaikan) | Endpoint atau file statis yang tidak membaca body tapi tetap keep-alive. | Akamai Ghost, CVE-2025-32094. |
| **0.CL** | 0 (CL tak terlihat) | `Content-Length` | Butuh early-response gadget: front-end membalas sebelum body habis dibaca. | Pola pada jalur redirect/error di riset 2025. |
| **H2.TE** | Frame length HTTP/2 | `Transfer-Encoding` | Front-end downgrade H2 ke HTTP/1.1 tapi meneruskan header TE dari klien. | Vektor utama CVE proxy 2025–2026. |
| **H2.CL** | Frame length HTTP/2 | `Content-Length` | Header content-length yang tidak cocok dengan panjang frame ikut diteruskan. | Membuat back-end berhenti di tengah body yang sah. |
| **TE.0 / funky chunks** | `Transfer-Encoding` | 0 / berhenti di tengah chunk | Chunk extension berisi quoted string dibaca berbeda antar-parser. | Eclipse Jetty, CVE-2026-2332. |
| **CRLF-powered** | CL (hasil injeksi) | TE | Input yang di-decode ulang menyuntikkan CRLF ke request line. | "CRLF-Powered Desync Attacks" (Agu 2026). |

### CL.TE: Bentuk Paling Tua dan Paling Diajarkan

Contoh di bawah adalah fragmen HTTP mentah untuk lab lokal. Host sengaja `lab.local`, dan tidak ada target nyata yang terlibat. Yang perlu Anda perhatikan cuma aritmetikanya.

**📝 CL.TE — Fragmen Ilustratif (lab lokal)**

```http
POST /search HTTP/1.1
Host: lab.local
Content-Length: 13
Transfer-Encoding: chunked

0

GET /adm

# front-end (CL): membaca 13 byte body = "0\r\n\r\nGET /adm"
#   → dianggap body selesai, request diteruskan utuh
# back-end (TE): membaca "0" sebagai chunk penutup
#   → request selesai di situ
# sisa "GET /adm" tertinggal di buffer koneksi,
#   menunggu request korban berikutnya untuk dilengkapi
```

Perhatikan bahwa "`GET /adm`" bukan request lengkap — tidak ada versi HTTP, header, atau akhir baris. Teknik ini disebut *prefix*: attacker menanam awal sebuah request, dan byte dari request korban berikutnya yang melengkapinya. Payload jadi sangat pendek dan sulit dikenali sebagai request mencurigakan di log.

### TE.CL: Arah Sebaliknya, Logika Terbalik

Pada TE.CL, front-end memakai TE dan back-end memakai CL. Banyak orang salah paham soal arah angkanya: `Content-Length` harus **lebih kecil** dari total body yang diteruskan. Kalau lebih kecil, back-end berhenti lebih awal dan sisanya tertinggal sebagai prefix; kalau lebih besar, back-end cuma menunggu byte tambahan dan hasilnya timeout, bukan desync.

**📝 TE.CL — Fragmen Ilustratif (lab lokal)**

```http
POST /search HTTP/1.1
Host: lab.local
Content-Length: 3
Transfer-Encoding: chunked

8
SMUGGLED
0

# front-end (TE): membaca sampai chunk penutup "0"
#   → body chunked diteruskan apa adanya
# back-end (CL: 3): hanya menelan "8\r\n" (3 byte)
#   → sisa byte dianggap awal request berikutnya
# aturan praktis: CL < total body, bukan CL > total body
```

### H2.TE: Saat Downgrade Menambah Cara Keempat

HTTP/2 seharusnya menutup ambiguitas ini, karena panjang pesan dibawa oleh frame, bukan header. Masalahnya, mayoritas origin masih bicara HTTP/1.1. Jadi CDN menerima HTTP/2 dari browser, lalu menerjemahkannya ke HTTP/1.1 untuk diteruskan ke belakang. Di proses penerjemahan itu, header yang seharusnya dilarang di HTTP/2 bisa lolos ke hop berikutnya — dan hop berikutnya kini punya opini baru tentang panjang body.

**📝 H2.TE — Header yang Seharusnya Dilarang (lab lokal)**

```http
:method: POST
:path: /search
:scheme: https
:authority: lab.local
transfer-encoding: chunked

0

GET /adm HTTP/1.1
Host: lab.local

# HTTP/2 tidak mendukung transfer-encoding: chunked —
# nilai TE di HTTP/2 hanya boleh "trailers" (RFC 9113).
# Tapi proxy yang men-downgrade ke HTTP/1.1 bisa
# meneruskan header itu apa adanya.
# front-end (H2): batas body = END_STREAM di frame DATA
# back-end (H1): lihat TE chunked → "0" = request selesai
# sisa baris GET /adm jadi request berikutnya
```

Itulah kenapa "pindah ke HTTP/2" bukan jawaban tunggal. Kalau edge bicara HTTP/2 tapi origin-nya HTTP/1.1, Anda tidak menghilangkan ambiguitas — Anda menambah lapisan terjemahan yang justru bisa jadi sumbernya. Ambiguitas benar-benar menyusut hanya kalau HTTP/2 dipakai di semua hop upstream, tanpa downgrade; koneksi dari browser ke edge tidak wajib HTTP/2.

### Keluarga Varian yang Sering Terlewat

**CL.0** terjadi ketika back-end tidak membaca body sama sekali — misalnya endpoint statis atau redirect. Front-end meneruskan body; back-end menganggap tidak ada body dan menutup request, sehingga sisanya jadi prefix. Varian ini tidak butuh header aneh, cuma `Content-Length` yang sah. **0.CL** adalah cerminnya: `Content-Length`-nya disembunyikan dari front-end (biasanya lewat discrepancy H-V), jadi front-end menganggap request tanpa body sementara back-end menunggu body. Hasil defaultnya deadlock; supaya bisa dieksploitasi butuh *early-response gadget* — endpoint yang membalas lebih dulu, seperti file statis di nginx, `/con` di IIS, atau redirect di level server. 0.CL juga bisa dikonversi jadi CL.0 lewat *double desync*.

**TE.0** atau dechunking terjadi saat back-end menerima TE tapi memutuskan body selesai lebih awal — sering karena chunk extension yang tidak dikenali. **Funky chunks** memperhalusnya: chunk extension berisi quoted string dibaca sebagai bagian dari ukuran oleh satu parser dan sebagai ekstensi oleh parser lain. Selisihnya bisa satu digit, dan itu cukup untuk menggeser seluruh batas pesan.

Terakhir, **CRLF-powered desync**. Mekanismenya tetap CL.TE, tapi jalur masuknya berbeda: attacker mengirim input yang di-decode ulang oleh komponen tengah — misalnya `%0d%0a` yang jadi CRLF setelah normalisasi URI — sehingga *request line* itu sendiri yang terbelah. Penyebabnya ada di konfigurasi proxy, bukan di header. Riset Agustus 2026 menamainya memenggal kepala HTTP stream.

:::callout
**🔗 Terkait:** Efek paling sering dari desync adalah request yang "nyasar" ke cache atau ke response orang lain. Mekanisme penyalahgunaan cache-nya dibedah di [Web Cache Poisoning & Deception](https://edusoftcenter.com/web-cache-poisoning-deception-risiko-di-balik-http-cache/). Pola pikirnya juga mirip dengan [Prototype Pollution](https://edusoftcenter.com/prototype-pollution-a-server-side-perspective/): input yang terlihat seperti data, tapi diperlakukan sebagai instruksi oleh lapisan di bawahnya.
:::

## 📊 Dampak: Bukan Cuma Request Nyasar

Dampaknya bergerak dari bypass kontrol akses sampai pencurian sesi lintas user, dan semuanya berakar dari satu primitif: request berpindah pemilik. Karena itu tabel di bawah bukan daftar serangan terpisah, melainkan beberapa cara memakai primitif yang sama.

| Dimensi | Yang Terjadi | Bentuk Konkret |
| --- | --- | --- |
| **Kontrol akses** | Request yang lolos ke back-end tidak pernah dievaluasi oleh aturan front-end. | Bypass ACL path-based, aturan WAF, bahkan pengecekan autentikasi yang hanya ada di edge. |
| **Cache** | Response hasil request selundupan disimpan untuk URL publik. | Cache poisoning: halaman statis menyajikan konten yang dibuat attacker ke semua pengunjung. |
| **Kebocoran lintas user** | Response kembali ke antrean yang salah (response queue poisoning). | Attacker menerima response milik user lain — lengkap dengan cookie sesi, token reset password, atau isi dashboard. |
| **XSS massal** | Payload tercermin di response yang dilayani ke banyak orang. | Satu request menghasilkan stored/reflected XSS yang tidak lewat sanitasi aplikasi karena masuk dari lapisan transport. |
| **Availability** | Koneksi berakhir di state yang tidak bisa dilanjutkan. | Deadlock di connection pool, request menggantung sampai timeout, worker habis — DoS tanpa trafik besar. |
| **Session** | Request attacker dijalankan dengan konteks sesi korban. | Session hijack satu arah: attacker menempelkan request ke sesi korban tanpa pernah memegang cookie-nya. |

:::callout
**⚠️ Kenapa Skornya Sering 9+**
Skor tinggi di kelas ini bukan karena tekniknya sulit, tapi karena *blast radius*-nya tidak bisa dibatasi. Satu bug parser di satu hop berlaku untuk semua user yang lewat hop itu, tanpa interaksi korban dan tanpa jejak di log aplikasi. Di SQL injection, dampaknya besar tapi biasanya terkurung di satu endpoint. Di desync, yang rusak adalah asumsi "request mana milik siapa" — dan seluruh model otorisasi Anda dibangun di atas asumsi itu.
:::

## 🧾 CVE dan Kasus Nyata

Ini bukan teori dari makalah 2019. Sepanjang 2025–2026 CVE-nya datang dari komponen yang justru dipasang untuk *mengamankan* traffic: CDN, load balancer, reverse proxy, framework. Skor CVSS v3.1 di bawah diambil dari record NVD; bila metrik primer belum ada, angkanya dari CNA/ADP di record yang sama. Versi aman mengikuti advisory proyek, diverifikasi 07 Des 2026 lewat NVD API dan OSV.dev.

### Tabel CVE: Parser yang Jadi Titik Lemah

| Komponen | CVE | Mekanisme | Skor CVSS (v3.1) | Versi Aman |
| --- | --- | --- | --- | --- |
| **ASP.NET Core (Kestrel)** | `CVE-2025-55315` | Chunk extension dengan line ending tidak valid memicu desync framing HTTP/1.x; butuh akun untuk dieksploitasi. | **9.9** (v3.1) | 8.0.21 / 9.0.10 / 2.3.6 |
| **Apache `mod_proxy`** | `CVE-2023-25690` | Substitusi variabel di `RewriteRule` memungkinkan HTTP request splitting. | **9.8** (v3.1) | 2.4.56 |
| **Cloudflare Pingora** | `CVE-2026-2835` | Body HTTP/1.0 close-delimited dikombinasikan dengan beberapa header TE → desync. | **9.1** (v3.1) | Pingora ≥ 0.8.0 |
| **Cloudflare Pingora** | `CVE-2026-2833` | Header `Upgrade` membuat byte diteruskan sebelum upgrade benar-benar diterima. | **9.1** (v3.1) | Pingora ≥ 0.8.0 |
| **Go `net/http`** | `CVE-2025-22871` | Bare LF di chunk-size diterima, membuka jalur smuggling antar-parser. | **9.1** (v3.1) | Go 1.23.8 / 1.24.2 |
| **GCP Classic ALB** | `CVE-2025-4600` | Data nyasar setelah chunk terakhir tidak ditolak. | 7.5 (v3.1) | Perbaikan platform 2025-04-26 |
| **Eclipse Jetty** | `CVE-2026-2332` | Chunk extension berisi quoted string → "funky chunks" yang dibaca beda antar-parser. | 9.1 (v3.1) | 9.4.60 / 10.0.28 / 11.0.29 / 12.0.33 / 12.1.7 |
| **Pingora `pingora-cache`** | `CVE-2025-4366` | Cache HIT tidak mengonsumsi body request → sisa body mencemari koneksi. | 6.1 (v3.1) | Pingora ≥ 0.5.0 |
| **Node.js `llhttp`** | `CVE-2022-32213` | Parsing TE yang tidak konsisten dengan hop lain → HTTP request smuggling. | 6.5 (v3.1) | 14.20.1 / 16.17.1 / 18.9.1 |
| **Akamai Ghost (CDN)** | `CVE-2025-32094` | `OPTIONS` + `Expect: 100-continue` + obsolete line folding → CL.0. | 4.0 (v3.1) | Mitigasi sebelum 2025-03-26 |
| **Next.js rewrites** | `CVE-2026-29057` | `DELETE`/`OPTIONS` dengan TE chunked → ketidaksepakatan batas request. | 6.5 (v3.1) | 15.5.13 / 16.1.7 |

Catatan skor: angka di atas memakai CVSS v3.1 dari record NVD. Vendor kadang menerbitkan CVSS v4 dengan hasil lebih tinggi — Cloudflare menilai CVE-2026-2833/2835 **9.3** (v3.1: 9.1), Google menilai CVE-2025-4600 **8.7** (v3.1: 7.5), dan Cloudflare menilai CVE-2025-4366 **7.4** (v3.1: 6.1). Prioritas patch tidak berubah: semuanya tinggi sampai kritis.

### Pola di Balik Kasus-kasus Ini

Polanya jelas. **Pertama**, yang kena komponen infrastruktur: Pingora, Kestrel, Akamai Ghost, ALB, `mod_proxy`, `net/http` — masuk akal: di situlah parser HTTP hidup. **Kedua**, Pingora muncul dua kali pada 2026 setelah setahun sebelumnya kena: patch sekali tidak menutup kelas ini. **Ketiga**, banyak akar masalahnya sepele — satu LF tanpa CR, satu chunk extension dengan tanda kutip.

:::callout 🕒 Timeline: Pingora, 22 Jam
**11 April 2025, 09:20 UTC** — laporan masuk ke Cloudflare dari James Kettle dan Wannes Verwimp, melibatkan interaksi cache dan framing request.

**12 April 2025, 06:44 UTC** — mitigasi selesai: sekitar **22 jam** dari laporan ke aman.

**Setelahnya** — perbaikan permanen di **Pingora 0.5.0**, post-mortem publik ditulis, dan bug tercatat sebagai `CVE-2025-4366` (skor NVD 6.1 di v3.1).
:::

Dua puluh dua jam itu mengesankan sekaligus peringatan: Cloudflare butuh hampir sehari penuh, dengan tim yang sudah menunggu kelas bug ini. Kalau temuan serupa mendarat di stack Anda, berapa lama sampai aman?

Pergeseran targetnya jelas: 2019–2021 didominasi CDN besar, sekarang parser di dalam produk — Kestrel, Go `net/http`, Jetty, Next.js rewrites. Desync bukan lagi cuma masalah proxy lama di depan aplikasi modern.

### Pelajaran dari AWS ALB vs IIS

Satu kasus layak jadi pelajaran kebijakan: **AWS ALB berhadapan dengan IIS**. Perbedaan kecil dalam memperlakukan header dan nilainya (H-V discrepancy) menghasilkan desync yang tidak bisa diperbaiki AWS tanpa memutus kompatibilitas pelanggan. AWS memilih tidak menambal dan menyerahkan mitigasi ke dua setelan: `routing.http.drop_invalid_header_fields.enabled=true` dan `routing.http.desync_mitigation_mode=strictest`.

## 🛡️ Mitigasi Berlapis

Tidak ada satu setelan yang menyelesaikan kelas ini. Yang bekerja adalah memutus salah satu dari tiga syarat desync: buat parser sepakat, tolak pesan ambigu sebelum hop kedua, atau jangan pakai ulang koneksi saat state-nya meragukan.

### Mitigasi di Edge dan Proxy

- **Tolak request yang membawa CL dan TE sekaligus.** Jawaban yang benar bukan "pilih TE lalu lanjut", melainkan `400` — RFC 9112 §6.3 menyebut pesan semacam itu berpotensi jadi upaya smuggling, dan §6.1 mewajibkan koneksinya ditutup setelah direspons. Sama kerasnya: tolak dua `Content-Length` dengan nilai berbeda, dan tolak CL yang bukan digit murni.
- **Normalisasi sebelum meneruskan.** Satukan casing header, buang header hop-by-hop yang tidak relevan, dan jangan teruskan `Transfer-Encoding` dari klien ke upstream HTTP/2. Hop berikutnya harus menerima representasi yang *Anda* sudah pahami, bukan representasi mentah dari klien.
- **HTTP/2 di semua hop upstream, tanpa downgrade.** Batas pesan dibawa frame, jadi ambiguitas menyusut drastis. Yang penting adalah koneksi front-end ke origin, bukan koneksi browser ke edge: HTTP/2 hanya di edge dengan origin HTTP/1.1 justru menambah lapisan penerjemahan — dan penerjemahan itu sumber H2.TE dan H2.CL.
- **Saat insiden, matikan reuse koneksi ke back-end.** Paksa koneksi baru per request dari edge ke upstream supaya prefix yang tertinggal tidak menumpang ke request user lain. Ini membatasi dampak lintas user, bukan memperbaiki discrepancy-nya — request tunnelling dan client-side desync tetap jalan. Biayanya performa, jadi pakai hanya selama jendela darurat.
- **Nyalakan mode desync mitigation paling ketat.** Di AWS: `routing.http.desync_mitigation_mode=strictest`. Di CDN lain, cari opsi serupa: tolak header ganda, TE tidak valid, dan karakter kontrol di header.

### Mitigasi di Origin dan Aplikasi

- **Patch parser, bukan cuma framework.** Update runtime HTTP (Kestrel, `net/http`, llhttp, Jetty, Pingora) ke versi yang menutup CVE di tabel. Runtime sering tertinggal karena ia bukan dependency di `package.json`, melainkan bagian image dasar yang tidak pernah diperhatikan.
- **Jangan ambil keputusan routing dari header klien.** Kalau aplikasi memilih backend, tenant, atau aturan otorisasi berdasarkan `X-Forwarded-*`, `X-Original-URL`, atau `Content-Length`, attacker ikut mengontrol keputusan yang seharusnya dipegang edge.
- **Jangan taruh `$uri` atau `$document_uri` di `proxy_pass` dan `return` nginx.** Nilainya sudah di-decode dan dinormalisasi, jadi `%0d%0a` di path bisa berubah jadi baris baru di request line upstream. Pakai `proxy_pass http://backend;` tanpa variabel.
- **Validasi panjang dan tipe body — lapis terakhir, bukan pertama.** Framework yang menolak body tidak sesuai skema membantu, tapi desync terjadi *sebelum* kode aplikasi Anda dijalankan.

**📝 nginx: Pola Berbahaya vs Aman + Setelan AWS**

```text
# ❌ BERBAHAYA — $uri sudah di-decode & dinormalisasi
#    %0d%0a di path bisa jadi baris baru di request line upstream
location /api/ {
    proxy_pass http://backend$uri;
}

# ✅ AMAN — tanpa variabel URI, path diteruskan apa adanya
location /api/ {
    proxy_pass http://backend;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
}

# ✅ Kalau perlu rewrite, validasi request line MENTAH dulu
if ($request_uri ~* "%0d|%0a") {
    return 400;
}
```

```text
# AWS ALB — dua setelan yang menutup sebagian besar jalur
aws elbv2 modify-load-balancer-attributes \
  --load-balancer-arn arn:aws:elasticloadbalancing:ap-southeast-1:123456789012:loadbalancer/app/prod/abc123 \
  --attributes \
    Name=routing.http.drop_invalid_header_fields.enabled,Value=true \
    Name=routing.http.desync_mitigation_mode,Value=strictest
```

### Deteksi dan Operasional

Mitigasi tanpa deteksi ibarat pagar tanpa pemeriksaan. Kesulitannya struktural: request yang jadi serangan terlihat sah di log aplikasi, karena yang tercatat adalah request berikutnya. Deteksi harus di lapisan transport, bukan handler.

- **Gunakan Burp HTTP Request Smuggler v3.** Versi ini tidak lagi mengandalkan timing yang rawan false positive, tapi *discrepancy*: ia membandingkan respons front-end dan back-end untuk framing yang sama.
- **Log anomali framing, bukan payload.** Yang dicari: dua CL dengan nilai berbeda, TE bersamaan dengan CL, TE bernilai aneh (`chunked, chunked`), body berisi request-line di tengah, dan karakter kontrol di header. Semua jarang muncul pada traffic sah.
- **WAF sebagai lapis tambahan, bukan solusi.** Regex menangkap pola jelas, tapi mudah di-bypass dengan variasi encoding dan tidak menyelesaikan akar masalahnya. Kalau WAF memblokir, itu tanda ada yang mencoba — bukan tanda sistem Anda aman.
- **Uji regresi setelah perubahan infrastruktur.** Kirim CL+TE, dua CL, dan chunk extension aneh; pastikan edge membalas `400`, bukan meneruskannya.

:::callout
**✨ Tips Praktis**
• **Tanyakan "siapa parser pertama dan terakhir di jalur saya?"** lalu gambar rantainya. Kalau Anda tidak tahu jawabannya, Anda juga tidak tahu di mana menaruh mitigasi.
• **Audit semua `proxy_pass` yang memakai variabel** — satu baris `$uri` di config lama bisa jadi jalur masuk CRLF yang tidak tersentuh bertahun-tahun.
• **Cek apakah edge benar-benar menolak CL+TE**, bukan cuma mengabaikan salah satunya. Perbedaan antara "ditolak" dan "diabaikan" adalah perbedaan antara aman dan rentan.
• **Simpan baseline panjang respons** — anomali framing sering lebih terlihat sebagai selisih ukuran daripada sebagai error.
:::

:::callout
**🔗 Terkait:** Kalau parser yang bermasalah datang dari dependency atau image dasar, itu wilayah [Software Supply Chain Attack](https://edusoftcenter.com/software-supply-chain-attack-satu-library-ribuan-korban/). Dan kalau tujuan akhir attacker adalah melewati autentikasi, bandingkan pendekatannya dengan [SQL Injection: Studi Kasus Auth Bypass](https://edusoftcenter.com/sql-injection-studi-kasus-auth-bypass-pada-labkeu/) — beda lapisan, sama tujuan.
:::

## ⏰ Checklist 24 Jam

Gunakan ini kalau Anda menduga ada desync aktif: laporan bug bounty, CVE baru di komponen yang dipakai, atau gejala aneh seperti user melihat halaman orang lain. Penghentian penyebaran ditaruh di depan, karena investigasi elegan di sistem yang masih bocor cuma memperpanjang jendela damage.

### Langkah Darurat: 0–6 Jam

1. **Matikan connection reuse di jalur yang dicurigai.** Paksa koneksi baru per request dari edge ke upstream, atau restart pool. Ini menghentikan mekanisme penyebaran tanpa harus tahu varian mana yang aktif. Lakukan bertahap dan pantau latensi.
2. **Invalidasi cache untuk path yang terdampak.** Purge host/path terkait supaya response hasil request selundupan tidak terus dilayani ke semua orang jauh setelah sumbernya ditutup.
3. **Aktifkan mode mitigasi paling ketat di edge.** Tolak CL+TE, header ganda, dan karakter kontrol. Bukan perbaikan permanen, tapi menutup jalur paling umum dalam hitungan menit.

### Forensik dan Pagar Permanen

1. **Cari request berpasangan di log transport.** Yang dicari bukan payload, tapi pola: request yang berakhir di tengah body request lain, dua request dengan timestamp sangat berdekatan di koneksi yang sama, atau panjang response yang tidak cocok dengan request tercatat.
2. **Rotasi session dan token bila ada indikasi response queue poisoning.** Cookie sesi, token reset password, dan kredensial lain yang lewat jalur itu harus dianggap sudah terekspos. Rotasi massal mahal, tapi lebih murah dari insiden berikutnya.
3. **Patch, lalu uji regresi framing.** Update ke versi aman, tambahkan test CL+TE, dua CL, dan chunk extension aneh, lalu pastikan edge membalas `400`. Test ini murah dan menangkap regresi saat konfigurasi berubah lagi.

:::callout
⚠️ Peringatan: Semua contoh di artikel ini adalah fragmen ilustratif untuk lab lokal atau environment milik Anda sendiri, dengan izin tertulis. Jangan menguji request smuggling ke sistem yang bukan milik Anda — mengirim byte yang menggeser batas request orang lain sudah masuk kategori akses tidak sah di banyak yurisdiksi, bahkan kalau Anda tidak membaca datanya. Dampak nyata juga tergantung rantai: CL.0 di endpoint statis tanpa cache mungkin cuma menghasilkan request gagal, sementara CL.TE di depan connection pool bersama bisa berarti kebocoran sesi lintas user.
:::

## 🎯 Kesimpulan

HTTP request smuggling bukan bug di kode Anda, melainkan bug di *perjanjian* antar-komponen — perjanjian yang tidak pernah ditulis, hanya diwariskan lewat implementasi. Selama HTTP/1.1 dipakai di salah satu hop, selama connection pool memakai ulang koneksi, dan selama dua parser punya opini berbeda soal batas pesan, kelas ini akan terus muncul.

Kabar baiknya, pertahanannya tidak mahal. Tolak pesan ambigu di edge, normalisasi sebelum meneruskan, kurangi lapisan terjemahan, patch parser di runtime, dan jangan biarkan aplikasi mengambil keputusan routing dari header klien. Tidak ada satu langkah yang menghilangkan risiko sepenuhnya, tapi masing-masing memutus satu syarat desync — dan itu cukup untuk mengubah insiden lintas user menjadi request gagal yang tidak menarik bagi siapa pun.

:::callout 🚀 Rangkuman Praktis
- **Tolak CL+TE sekaligus** — balas `400`, jangan pilih salah satu dan lanjut.
- **Tolak dua CL berbeda** dan nilai CL yang bukan digit murni.
- **Normalisasi di setiap hop** — casing header, header hop-by-hop, dan TE dari klien.
- **HTTP/2 end-to-end** — kalau cuma di edge, downgrade ke HTTP/1.1 mengembalikan risikonya.
- **Jangan pakai `$uri` di `proxy_pass`/`return`** — sumber CRLF-powered desync.
- **Patch parser runtime** — Kestrel, `net/http`, llhttp, Jetty, Pingora, `mod_proxy`.
- **Deteksi discrepancy, bukan timing** — Burp HTTP Request Smuggler v3 + log anomali framing.
:::

## ❓ FAQ HTTP Request Smuggling

### Apa itu HTTP request smuggling?

HTTP request smuggling adalah kerentanan di mana dua HTTP parser membaca batas akhir sebuah request secara berbeda, sehingga sebagian payload diperlakukan sebagai awal request berikutnya. Akarnya ketidaksepakatan soal panjang pesan, dan klasifikasinya CWE-444.

### Apa bedanya dengan HTTP desynchronization?

Request smuggling adalah tekniknya; HTTP desynchronization adalah kondisi dan nama payung untuk seluruh kelasnya. Desync mencakup kasus tanpa proxy sama sekali, seperti client-side desync di mana browser korban berperan sebagai front-end.

### Apa itu CL.TE dan TE.CL?

Notasi itu menunjukkan header mana yang dipakai tiap hop: CL.TE berarti front-end memakai `Content-Length` dan back-end memakai `Transfer-Encoding`; TE.CL kebalikannya. Pada CL.TE, back-end berhenti di chunk penutup dan menyisakan byte sebagai prefix request berikutnya.

### Apakah HTTPS melindungi dari request smuggling?

Tidak. HTTPS hanya mengenkripsi jalur sampai titik terminasi TLS, sedangkan desync terjadi pada framing HTTP yang di-parse setiap hop di belakangnya. Sebagian besar serangan desync di produksi justru berjalan di atas HTTPS.

### Apakah WAF bisa mencegah request smuggling?

Bisa menangkap pola paling jelas seperti CL+TE, tapi tidak menyelesaikan akar masalahnya. Aturan berbasis regex mudah di-bypass dengan variasi encoding atau header ganda, dan WAF tidak mengubah cara parser di belakangnya membaca batas pesan.

### Bagaimana cara mendeteksi request smuggling?

Deteksi *discrepancy*, bukan timing: bandingkan respons front-end dan back-end untuk framing yang sama. Scanner seperti Burp HTTP Request Smuggler v3 mengotomatiskan ini, sementara log anomali framing — dua CL berbeda, TE bersamaan CL — membantu di sisi operasional.

### Apakah HTTP/2 bebas dari masalah ini?

Tidak sepenuhnya. HTTP/2 mengurangi ambiguitas drastis karena panjang pesan dibawa frame, tapi downgrade ke HTTP/1.1 di origin memunculkan kembali H2.TE dan H2.CL. Ambiguitas benar-benar menyusut hanya kalau HTTP/2 dipakai di semua hop upstream tanpa downgrade.

### Apa CWE untuk request smuggling?

CWE-444, *Inconsistent Interpretation of HTTP Requests*. Frasa "HTTP Request/Response Smuggling" yang sering muncul di advisory adalah judul lama CWE ini sekaligus *alternate term*-nya.

## 📚 Referensi

Semua sumber diakses 07 Desember 2026.

- James Kettle, *HTTP Desync Attacks: Request Smuggling Reborn*, PortSwigger Research, 2019 (diperbarui September 2025). [portswigger.net/research/http-desync-attacks-request-smuggling-reborn](https://portswigger.net/research/http-desync-attacks-request-smuggling-reborn).
- James Kettle, *HTTP/2: The Sequel is Always Worse*, PortSwigger Research, 2021. [portswigger.net/research/http2](https://portswigger.net/research/http2).
- James Kettle, *Browser-Powered Desync Attacks*, PortSwigger Research, 2022. [portswigger.net/research/browser-powered-desync-attacks](https://portswigger.net/research/browser-powered-desync-attacks).
- James Kettle, *HTTP/1.1 must die: the desync endgame*, PortSwigger Research, Agustus 2025. [portswigger.net/research/http1-must-die](https://portswigger.net/research/http1-must-die).
- Stacey & Righi, *CRLF-Powered Desync Attacks: Beheading HTTP Streams*, PortSwigger Research, Agustus 2026 (update November 2026). [portswigger.net/research/crlf-powered-desync-attacks](https://portswigger.net/research/crlf-powered-desync-attacks).
- IETF, *RFC 9112 — HTTP/1.1, §6.3 Message Body Length*. [datatracker.ietf.org/doc/html/rfc9112#section-6.3](https://datatracker.ietf.org/doc/html/rfc9112#section-6.3).
- MITRE, *CWE-444: Inconsistent Interpretation of HTTP Requests*. [cwe.mitre.org/data/definitions/444.html](https://cwe.mitre.org/data/definitions/444.html).
- Cloudflare, *Resolving a request smuggling vulnerability in Pingora*, Mei 2025. [blog.cloudflare.com/resolving-a-request-smuggling-vulnerability-in-pingora/](https://blog.cloudflare.com/resolving-a-request-smuggling-vulnerability-in-pingora/).
- NIST, *National Vulnerability Database* (NVD API 2.0) — skor dan versi untuk seluruh CVE di artikel ini. [nvd.nist.gov](https://nvd.nist.gov).
- OWASP, *WSTG — HTTP Request Smuggling*; OSV.dev untuk verifikasi versi patch per ekosistem. [osv.dev](https://osv.dev).

Terakhir diperbarui: 07 Desember 2026.

Dibuat oleh:

[Eduardus Defino Ananda Hutama](https://portfolio.edusoftcenter.com/contributors/eduardus-defino-ananda-hutama)