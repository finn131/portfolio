---
title: "SSRF: Server-Side Request Forgery, dari Metadata Cloud sampai RCE"
description: "Satu parameter URL bisa membuat server Anda menghubungi dirinya sendiri. Bedah SSRF: CWE-918, blind vs full-read, bypass filter, metadata 169.254.169.254, CVE nyata, mitigasi berlapis."
slug: "ssrf-server-side-request-forgery-metadata-cloud"
category: "Keamanan Siber / Tutorial"
tags: ["ssrf", "server-side request forgery", "cwe-918", "blind ssrf", "cloud metadata", "169.254.169.254", "imdsv2", "dns rebinding", "owasp top 10", "keamanan siber"]
date: "2026-12-14"
locale: id
status: verified
---

Ada fitur kecil yang hampir semua produk punya: kolom "tempel tautan". Anda kirim sebuah URL, server mengambil judul halaman dan gambar cover-nya, lalu menampilkannya sebagai preview. Dua puluh baris kode, tanpa database, tanpa query, tanpa template. Sampai suatu hari kolom itu diisi ini:

`http://169.254.169.254/latest/meta-data/iam/security-credentials/`

Server Anda, dari dalam, memanggil alamat itu. Yang kembali bukan judul halaman, melainkan nama role, lalu `AccessKeyId`, `SecretAccessKey`, dan `Token` untuk instance Anda. Ketiganya masuk ke body respons preview — dan karena preview memang menampilkan isi tautan, kredensial itu tampil rapi di layar penyerang. Tidak ada yang diretas, tidak ada payload. Server Anda hanya diminta menghubungi alamat yang tidak seharusnya ia hubungi, dan ia menuruti.

Inilah *Server-Side Request Forgery* (SSRF) — kelas kerentanan di mana penyerang mengendalikan tujuan request yang dibuat server, bukan isi request yang masuk. Di SQL injection penyerang menyusup ke dalam perintah Anda; di SSRF ia meminjam posisi jaringan Anda. Posisi itu biasanya jauh lebih menguntungkan: di belakang firewall, di dalam VPC, punya kredensial cloud, bisa menjangkau `localhost`. Artikel ini membedahnya dari akar sampai mitigasi, dengan CVE dan insiden nyata sebagai pijakan.

:::callout 📌 TL;DR — SSRF (Server-Side Request Forgery)
1. Definisi: penyerang mengendalikan URL yang dipanggil server, sehingga server jadi proxy ke jaringan internal, metadata cloud, atau dirinya sendiri. Klasifikasi [CWE-918](https://cwe.mitre.org/data/definitions/918.html).
2. Cara kerja singkat: input attacker → sink HTTP client tanpa validasi tujuan → request keluar dari IP server → hasilnya dibaca penyerang atau dipakai mengubah state.
3. Dampak utama: kredensial IAM dari `169.254.169.254`, scan port internal, layanan loopback tanpa auth, baca file lokal, eskalasi ke RCE lewat `gopher://`.
4. Pencegahan: allowlist tujuan, pin hasil DNS ke koneksi, blokir rentang privat termasuk IPv4-mapped IPv6, matikan redirect, paksa IMDSv2, egress firewall.
:::

---

## 🎯 Apa Itu SSRF?

SSRF adalah kerentanan di mana penyerang bisa memaksa server melakukan request jaringan ke tujuan yang ia pilih. Dalam [CWE-918 (Server-Side Request Forgery)](https://cwe.mitre.org/data/definitions/918.html), akarnya adalah kegagalan memvalidasi alamat tujuan sebelum request dibuat. Di [OWASP Top 10 2021](https://owasp.org/Top10/A10_2021-Server-Side_Request_Forgery_%28SSRF%29/) ia berdiri sebagai kategori sendiri, A10 — satu-satunya kategori yang lahir dari tren, bukan dari data insiden massal yang sudah terkumpul.

Analogi yang paling dekat: bayangkan resepsionis kantor. Tamu tidak boleh masuk ke ruang server, ruang arsip, atau ruang direktur — itu aturannya. Tapi resepsionis punya wewenang menelepon ke nomor internal mana pun, dan ia melakukannya untuk siapa saja yang meminta dengan sopan. Penyerang tidak membobol pintu; ia cukup berdiri di lobi dan berkata "tolong sambungkan saya ke ruang arsip". SSRF adalah penyalahgunaan kepercayaan pada posisi, bukan pada identitas. Server Anda dipercaya oleh jaringan internal karena ia memang bagian dari jaringan internal — dan kepercayaan itulah yang dipinjam penyerang.

Karena itu SSRF bukan "bug yang bocor data". Ia adalah kerentanan yang mengubah server Anda menjadi kaki tangan. Dalam laporan pengujian, SSRF sering muncul dengan skor menengah karena dampaknya bergantung pada apa yang bisa dijangkau. Dalam praktik, ia salah satu jalur paling sering berujung pada kompromi penuh, justru karena yang bisa dijangkau biasanya adalah hal-hal yang tidak pernah dirancang untuk diakses dari internet.

### SSRF vs CSRF vs Open Redirect: Tiga yang Sering Tertukar

Tiga nama ini sering dianggap satu keluarga karena sama-sama bermain di URL dan request. Bedanya jelas begitu Anda lihat siapa yang mengirim request dan ke mana.

| Kerentanan | Siapa yang Mengirim Request | Ke Mana | Yang Dieksploitasi |
| --- | --- | --- | --- |
| SSRF | Server Anda | Jaringan internal, loopback, metadata cloud, atau host eksternal sembarang | Kepercayaan jaringan terhadap server (posisi, bukan identitas) |
| CSRF | Browser korban, tanpa sepengetahuannya | Aplikasi Anda, memakai sesi korban yang masih hidup | Kepercayaan aplikasi pada cookie sesi yang dikirim otomatis |
| Open redirect | Browser korban, mengikuti header `Location` | Situs lain, supaya URL Anda yang terlihat sah | Kepercayaan pengguna pada domain Anda |

Yang membedakan SSRF secara tajam: request-nya keluar dari *server*, bukan dari browser. Artinya tidak ada cookie korban, tidak ada tab yang bisa ditutup, dan tidak ada batasan same-origin yang berlaku. Server adalah klien yang sangat berkuasa — ia punya kredensial, sertifikat, alamat IP yang di-whitelist firewall, dan sering kali akses ke layanan internal yang bahkan tidak punya autentikasi karena dianggap "kan cuma internal".

### Tiga Syarat yang Harus Ada Bersamaan

SSRF bisa diputus dengan memutus salah satu dari tiga syarat berikut. Ini berguna secara operasional: Anda tidak perlu memperbaiki semuanya sekaligus, cukup pastikan minimal satu lapis tidak bisa ditembus.

:::cards
:::card 🔗 1. Input Mengendalikan Tujuan
Ada satu nilai yang berasal dari attacker dan dipakai untuk menentukan host, port, path, atau protokol. Bisa berupa parameter `url=`, field webhook, nama file, header `Host`, atau isi dokumen yang di-parse server.
:::
:::card 📡 2. Server yang Melakukan Request
Ada HTTP client, image fetcher, renderer, atau parser yang benar-benar memanggil URL tersebut. Bukan browser pengguna — server Anda, dengan IP dan kredensialnya sendiri.
:::
:::card 🚪 3. Tujuan Itu Tidak Seharusnya Terjangkau
Dari sisi penyerang, host tersebut tertutup: loopback, RFC1918, metadata `169.254.169.254`, atau layanan internal tanpa auth. Kalau tujuannya memang publik dan aman, tidak ada yang bisa dieksploitasi.
:::
:::

Syarat ketiga yang paling sering diabaikan saat *threat modeling*. Banyak tim berhenti di "kami sudah cek URL-nya harus http/https" dan menganggap selesai. Padahal justru syarat ketigalah yang menentukan apakah temuan ini masuk kategori low atau critical: satu parameter yang sama, di satu aplikasi yang punya akses ke metadata cloud, nilainya naik dari "bisa fetch gambar" menjadi "bisa mengambil kredensial AWS".

### Di Mana Sink SSRF Biasanya Ada

SSRF tidak lahir dari niat buruk. Ia lahir dari fitur yang wajar: sesuatu yang memang perlu mengambil URL. Lima pola berikut menutupi mayoritas temuan di produksi.

- URL preview dan unfurl tautan — fitur "tempel tautan" yang mengambil judul, deskripsi, dan gambar Open Graph. Sink paling klasik, karena hasilnya memang ditampilkan balik ke pengguna: full-read SSRF dengan UI bawaan.
- Image proxy dan generator thumbnail — server mengunduh gambar dari URL lalu me-resize atau mengonversinya. Sering juga menerima `?width=`, `?format=`, atau path relatif yang bisa diubah jadi absolut.
- Webhook dan integrasi keluar — pengguna mendaftarkan URL tujuan notifikasi. Sah untuk fitur, tetapi tujuannya hampir tidak pernah divalidasi, dan hasil kirimnya kadang disimpan di log yang bisa dibaca pengguna lain.
- Renderer HTML/PDF dan screenshot service — konversi HTML ke PDF atau pengambilan screenshot memuat subresource apa pun yang dirujuk dokumen: ``, ``, ``, bahkan referensi gambar eksternal di dalam file SVG yang diunggah.
- Importer dan fetcher data — impor dari URL, sinkronisasi feed RSS, pembacaan sitemap, konektor database, atau pipeline scraping. Inputnya bukan "URL milik pengguna" melainkan "URL yang ditemukan di dalam dokumen pihak ketiga", dan itulah kenapa validasinya sering terlewat.

Pola terakhir layak digarisbawahi, karena ia menjelaskan gelombang CVE SSRF 2025–2026: aplikasi memvalidasi URL utama yang dimasukkan pengguna, lalu lupa bahwa ada URL lain yang datang dari dalam dokumen yang diambilnya. Itu persis mekanisme CVE-2026-47260 pada Koel dan CVE-2026-46497 pada Crawlee — keduanya dibahas di bagian CVE nanti.

## ⚙️ Cara Kerja: 4 Tahap

Rantainya pendek: satu nilai yang dikendalikan penyerang, satu panggilan HTTP tanpa validasi, satu request yang keluar dari dalam, dan satu hasil yang kembali atau satu efek samping yang terjadi.

1. Tahap 1 — Delivery: Tujuan yang dikendalikan attacker masuk lewat parameter biasa: `?url=`, field JSON, form, header, nama file, atau isi dokumen. Bentuknya sering lolos validasi tipe karena memang string URL yang valid secara sintaks.
2. Tahap 2 — Sink Memanggil: Kode memanggil `fetch()`, `axios.get()`, `requests.get()`, `curl_exec()`, `file_get_contents()`, atau `http.Get()` dengan nilai itu sebagai alamat. Tidak ada allowlist, tidak ada pemeriksaan IP hasil resolusi, tidak ada batas protokol.
3. Tahap 3 — Request Keluar dari Dalam: Server membuka koneksi ke tujuan. Dari sudut pandang firewall dan layanan internal, ini request yang sah: sumbernya server Anda, tujuannya jaringan internal, dan ia membawa semua kredensial yang melekat pada proses Anda.
4. Tahap 4 — Hasil atau Efek: Kalau respons dikembalikan ke penyerang, itu full-read SSRF — isi layanan internal bocor. Kalau tidak, tetap ada blind SSRF: request-nya sudah terjadi dan bisa memicu aksi, misalnya memanggil endpoint internal yang mengubah state.

### Contoh Sink dan Payload

**📝 Sink Klasik + Payload + Bukti (ilustratif, lab lokal)**

```js
// routes/preview.js — fitur "tempel tautan", dua puluh baris
app.post("/api/preview", async (req, res) => {
  const { url } = req.body;

  // validasi yang terasa cukup, padahal tidak
  if (!/^https?:\/\//i.test(url)) {
    return res.status(400).json({ error: "invalid url" });
  }

  const r = await fetch(url, { headers: { "User-Agent": "MyApp/1.0" } });
  const html = await r.text();

  const title = html.match(/<title>(.*?)<\/title>/is)?.[1] ?? "";
  const og = html.match(/property="og:image"\s+content="(.*?)"/i)?.[1] ?? "";

  res.json({ title, image: og });          // ← respons mentah, apa pun isinya
});
```

```bash
# 1) probe: apakah server bisa menjangkau loopback?
curl -X POST http://target/api/preview \
  -H "Content-Type: application/json" \
  -d '{"url":"http://127.0.0.1:8080/admin"}'

# 2) panen kredensial instance dari metadata service
curl -X POST http://target/api/preview \
  -H "Content-Type: application/json" \
  -d '{"url":"http://169.254.169.254/latest/meta-data/iam/security-credentials/app-role"}'
```

```text
# yang kembali ke penyerang di body respons preview:
{
  "Code": "Success",
  "AccessKeyId": "ASIA...",
  "SecretAccessKey": "...",
  "Token": "...",
  "Expiration": "2026-12-14T22:00:00Z"
}

# dari sini: aws sts get-caller-identity --profile stolen
# lalu enumerate S3, Secrets Manager, DynamoDB — sesuai izin role itu.
```

Perhatikan bahwa validasi regex di atas terlihat masuk akal dan sama sekali tidak berguna: `http://169.254.169.254/...` memang lolos `^https?://`. Ini pola yang paling sering saya temui di review kode — pemeriksaan sintaks URL dianggap sudah validasi keamanan. Padahal yang perlu divalidasi bukan bentuk URL-nya, melainkan *alamat IP yang benar-benar akan dihubungi setelah DNS selesai diresolusi*. Dua hal itu bisa berbeda jauh.

### Kenapa Susah Terdeteksi

:::callout
⚠️ Tiga Alasan Ia Lolos dari Deteksi
(1) Request-nya sah — yang menghubungi alamat internal adalah server Anda sendiri, dari IP yang memang berhak. Di log firewall, ini bukan anomali. (2) Tidak ada payload berbahaya — tidak ada `UNION`, tidak ada ``, tidak ada `../`. Isi body cuma URL yang sintaksnya benar. (3) Arahnya keluar — WAF dan IDS yang memeriksa request *masuk* tidak melihat apa pun; request yang berbahaya adalah yang keluar dari server, dan jarang ada yang memantau arah itu.
:::

Konsekuensinya praktis: SSRF hampir selalu ditemukan belakangan, dan biasanya bukan oleh pemantauan. Ia ditemukan saat seseorang melakukan audit, saat pentest, atau saat sudah terjadi sesuatu. Karena itu kontrol yang efektif untuk SSRF bukan deteksi berbasis signature, melainkan pembatasan tegas di jalur keluar — egress allowlist, validasi IP, dan metadata yang menolak akses tanpa sesi.

:::callout
🔗 Terkait: SSRF satu keluarga dengan kerentanan yang memanfaatkan kepercayaan antar-komponen. Pada [HTTP Request Smuggling](https://edusoftcenter.com/http-request-smuggling-desync-dua-server-tidak-sepakat/), yang dieksploitasi adalah ketidaksepakatan dua parser di jalur yang sama. Pada [Web Cache Poisoning & Deception](https://edusoftcenter.com/web-cache-poisoning-deception-risiko-di-balik-http-cache/), yang dieksploitasi adalah cache bersama. Tiga-tiganya berbagi satu asumsi yang sama: lapisan perantara dipercaya tanpa diverifikasi.
:::

## 🗺️ Jenis-Jenis SSRF: Full-Read, Semi-Blind, Blind

Pengelompokan yang paling berguna bukan berdasarkan teknik, melainkan berdasarkan berapa banyak yang bisa dilihat penyerang. Ini menentukan seberapa cepat eksploitasi berjalan, dan seberapa berbahaya temuan itu saat dilaporkan.

| Tipe | Yang Dilihat Penyerang | Contoh Fitur | Kegunaan bagi Penyerang |
| --- | --- | --- | --- |
| Full-read | Isi respons apa adanya | URL preview, image proxy, konversi HTML ke PDF yang mengembalikan berkas | Paling berbahaya. Kredensial metadata, isi layanan internal, dan file lokal bisa dibaca langsung. |
| Semi-blind | Metadata respons: status code, panjang body, waktu, pesan error | Fetcher yang hanya menyimpan status, health check, sinkronisasi feed | Cukup untuk memetakan port dan layanan internal, lalu memilih target yang tepat. |
| Blind | Tidak ada respons sama sekali — hanya keyakinan bahwa request terkirim | Webhook, pingback, event async, tracking pixel sisi server | Dipakai untuk memicu aksi di endpoint internal yang tidak butuh autentikasi, atau untuk out-of-band confirmation. |

Untuk blind SSRF, penyerang biasanya memakai kanal out-of-band: server target diarahkan ke host miliknya, lalu ia melihat apakah koneksi datang. Kalau datang, berarti request memang keluar — dan itu sudah cukup untuk membuktikan kerentanannya. Beberapa alat seperti Burp Collaborator atau interactsh mengotomatiskan ini, termasuk mendeteksi koneksi DNS dan SMB yang tidak terlihat di lapisan HTTP.

### Varian Bypass Filter yang Harus Anda Kenali

Kalau validasi Anda berbasis string — regex, `startsWith`, `includes`, atau daftar kata terlarang — hampir semua teknik di bawah ini akan lolos. Ini bukan daftar teoretis; semuanya ada di payload nyata dan di laporan bug bounty.

### Tujuh Teknik Bypass dan Kenapa Filter Naif Lolos

| Teknik | Contoh | Kenapa Filter Naif Lolos |
| --- | --- | --- |
| Encoding IP | `2852039166`, `0xa9fea9fe`, `0251.0376.0251.0376`, `169.254.43518` | Blocklist mencari string `169.254`. Parser URL di bawahnya tetap menormalkan bentuk desimal, heksadesimal, dan oktal menjadi IP yang sama. |
| IPv6-mapped | `[::ffff:169.254.169.254]`, `[::ffff:a9fe:a9fe]`, `[::1]` | Regex IPv4 tidak mengenali bentuk IPv6. Di sistem dual-stack, alamat ini benar-benar sampai ke loopback atau metadata. |
| DNS rebinding | Domain attacker dengan TTL 0: resolusi pertama ke IP publik, resolusi kedua ke `127.0.0.1` | Validasi dan koneksi memakai resolusi yang berbeda. Cek dilakukan saat memvalidasi, koneksi terjadi setelah TTL habis. |
| Redirect terbuka | `https://allowed.example/r?next=http://169.254.169.254/` | Host awal ada di allowlist. HTTP client mengikuti `302` tanpa memvalidasi ulang tujuan, jadi hop kedua bebas. |
| Kebingungan parser URL | `http://expected.com@evil.com/`, `http://evil.com\@expected.com/`, `http://evil.com#@expected.com/` | Validasi memakai `includes("expected.com")`, sementara parser memperlakukan bagian sebelum `@` sebagai kredensial dan `evil.com` sebagai host. |
| Protokol non-HTTP | `gopher://127.0.0.1:6379/_SET%20x%20...`, `file:///etc/passwd`, `dict://` | Filter hanya memeriksa host, bukan skema. `gopher://` mengirim byte mentah, cukup untuk menulis ke Redis atau SMTP tanpa autentikasi. |
| Shortener dan open redirect pihak ketiga | URL pendek resmi yang mengarah ke alamat internal | Host-nya nyata dan publik. Yang berbahaya adalah tujuan setelah redirect. |

**📝 Payload Bypass (ilustratif, hanya untuk lab sendiri)**

```yaml
# target yang sama, tujuh penulisan berbeda
http://169.254.169.254/latest/meta-data/
http://2852039166/latest/meta-data/
http://0xa9fea9fe/latest/meta-data/
http://0251.0376.0251.0376/latest/meta-data/
http://[::ffff:169.254.169.254]/latest/meta-data/
http://[::ffff:a9fe:a9fe]/latest/meta-data/
http://169.254.169.254.nip.io/latest/meta-data/    # DNS wildcard publik

# lewat redirect di domain yang di-allowlist
https://allowed.example/redirect?to=http://169.254.169.254/

# lewat parser yang berbeda membaca host
http://allowed.example@169.254.169.254/
http://169.254.169.254#@allowed.example/
```

Kesimpulan dari tabel ini sederhana dan sering menyakitkan untuk didengar: *tidak ada validasi berbasis string yang cukup*. Anda harus memvalidasi hasil akhirnya — alamat IP yang benar-benar akan dibuka — dan melakukannya pada saat koneksi dibuat, bukan sebelumnya. Itu sebabnya bagian mitigasi nanti menekankan resolusi DNS yang dipin, bukan regex yang lebih panjang.

## ☁️ SSRF di Cloud: 169.254.169.254 dan Kredensial yang Menunggu

Kalau ada satu alamat yang membuat SSRF naik kelas dari "menarik" menjadi "kritis", itu `169.254.169.254`. Ini alamat link-local yang disediakan penyedia cloud untuk *instance metadata service*: tempat instance bertanya "saya siapa, dan apa kredensial saya". Layanan ini by design hanya bisa diakses dari dalam instance, tanpa autentikasi di generasi pertama. Artinya, bagi penyerang yang punya SSRF, ia adalah mesin ATM tanpa PIN.

### Kenapa Metadata Service Jadi Target Utama

JALUR SSRF KE KREDENSIAL CLOUD
[ penyerang ]
    │  POST /api/preview {"url": "http://169.254.169.254/..."}
    ▼
[ aplikasi Anda ] ← validasi regex: lolos, karena sintaksnya sah
    │  fetch() dari dalam VPC
    ▼
[ IMDS 169.254.169.254 ] ← tidak butuh auth (IMDSv1), percaya karena sumbernya internal
    │
    ▼
[ kredensial role ] AccessKeyId + SecretAccessKey + Token
    │  dikembalikan di body respons preview
    ▼
[ S3 / Secrets Manager / DynamoDB ] ← semua yang boleh dilakukan role itu

### Endpoint Metadata per Penyedia Cloud

| Penyedia | Endpoint Metadata | Pengamanan Khas |
| --- | --- | --- |
| AWS EC2 | `169.254.169.254` | IMDSv2: wajib `PUT` dulu untuk mengambil token, lalu token dikirim di header `X-aws-ec2-metadata-token`. IMDSv1 (GET langsung) masih bisa dinyalakan dan itulah yang dieksploitasi. |
| Google Cloud | `metadata.google.internal`, `169.254.169.254` | Wajib header `Metadata-Flavor: Google`. Ini menaikkan standar: SSRF yang hanya bisa mengirim GET tanpa header kustom gagal. |
| Azure | `169.254.169.254` | Wajib header `Metadata: true` dan parameter `api-version`. |
| Alibaba Cloud | `100.100.100.200` | Alamat berbeda dari 169.254.x, jadi blocklist yang hanya menyasar 169.254.169.254 akan melewatkannya. |
| Kubernetes (kubelet) | `127.0.0.1:10250`, `10255`, API server internal | Bukan metadata, tapi sama berbahayanya: endpoint internal yang sering tanpa auth di jaringan pod. |

Pelajaran dari tabel ini: daftar blokir IP yang hardcoded akan selalu ketinggalan satu penyedia. Karena itu mitigasi yang benar bukan "blokir 169.254.169.254", melainkan "tolak semua alamat yang bukan publik" — ditambah allowlist tujuan untuk fitur yang memang butuh URL eksternal. Dua lapis itu menutup kasus yang belum Anda pikirkan.

:::callout
✨ Catatan IMDSv2: token-nya diminta lewat `PUT` ke `/latest/api/token` dengan header `X-aws-ec2-metadata-token-ttl-seconds`. Ini penting karena banyak sink SSRF hanya bisa mengirim `GET` sederhana. Jadi memaksa IMDSv2 bukan sekadar menambah autentikasi — ia mempersempit bentuk request yang bisa dipakai penyerang. Di AWS, pengaturan ini bisa dikunci di level akun dan di level instance (`HttpTokens: required`, `HttpPutResponseHopLimit: 1`).
:::

## 📊 Dampak: Empat Dimensi

Dampak SSRF tidak tunggal. Ia menyebar ke empat dimensi, dan dimensi ketiga sering yang paling merusak justru karena tidak terlihat seperti kebocoran data.

| Dimensi | Yang Terjadi | Bentuk Konkret |
| --- | --- | --- |
| Kerahasiaan | Isi layanan internal dan kredensial cloud terbaca penyerang. | Kredensial IAM dari IMDS, isi Redis atau Elasticsearch internal, halaman admin di loopback, file lokal lewat `file://`. |
| Integritas | Request yang keluar bisa memicu perubahan state di layanan internal yang tidak punya autentikasi. | Mengirim perintah ke Redis lewat `gopher://`, memanggil endpoint admin internal, memicu job atau webhook internal. |
| Pengintaian | Peta jaringan internal dan layanan yang hidup. | Scan port lewat perbedaan status code dan waktu respons; temuan ini sering jadi titik awal pivot, bukan tujuan akhir. |
| Ketersediaan | Server dipakai membanjiri target atau menahan koneksi sampai habis. | Request ke endpoint yang lambat tanpa timeout, atau membanjiri layanan internal dari IP Anda sehingga yang diblokir adalah IP Anda. |

Ada satu dimensi tambahan yang jarang masuk laporan tetapi sering muncul di insiden: *reputasi*. Kalau server Anda dipakai mengirim request ke pihak ketiga, yang tercatat sebagai pelaku adalah IP dan domain Anda. Dalam kasus ekstrem, ini berujung pada domain Anda masuk daftar blokir atau akun cloud Anda dibatasi — kerusakan yang tidak bisa di-rollback dengan patch.

## 🧾 CVE dan Kasus Nyata

SSRF bukan kelas yang berhenti di teori. Berikut advisory yang terdokumentasi, dari komponen infrastruktur sampai library yang mungkin ada di `package.json` Anda.

### Tabel CVE: Infrastruktur, Aplikasi, dan Library

| Komponen | Advisory | Mekanisme | Versi Aman |
| --- | --- | --- | --- |
| Apache HTTP Server (`mod_proxy`) | CVE-2021-40438, CVSS 9.0, masuk CISA KEV | URI-path yang dirancang khusus membuat `mod_proxy` meneruskan request ke origin server pilihan penyerang. SSRF langsung di lapisan reverse proxy, tanpa perlu kode aplikasi. | 2.4.49 ke atas |
| Microsoft Exchange Server | CVE-2021-26855 (ProxyLogon), CVSS 9.8 | SSRF tanpa autentikasi lewat endpoint front-end Exchange. Ini contoh SSRF sebagai langkah pertama rantai penuh: setelah itu penyerang menulis file dan menanam web shell. | Patch Maret 2021 untuk seluruh versi terdampak |
| Atlassian Jira | CVE-2019-8451 | Endpoint `/plugins/servlet/gadgets/makeRequest` bisa dipakai membaca sumber daya jaringan internal. Penyebabnya logika di kelas `JiraWhitelist` — allowlist yang salah, bukan yang tidak ada. | Jira 8.4.0 ke atas |
| Request Baskets | CVE-2023-27163, CVSS 6.5 | SSRF lewat `/api/baskets/{name}`. Kasus ini terkenal karena dipakai sebagai batu pijakan menuju RCE pada layanan lain di host yang sama — pola yang berulang di dunia nyata. | Tidak ada rilis perbaikan resmi; komponen sudah tidak dipelihara |
| npm `ip` (node-ip) | CVE-2024-29415, lalu CVE-2025-59436 dan CVE-2025-59437 | Fungsi `isPublic()` salah mengategorikan sejumlah alamat sebagai publik. Dua CVE terakhir adalah perbaikan tidak lengkap: `017700000001` dan `0` masih dianggap global. Ini *library yang dipakai untuk mencegah SSRF*, dan ia sendiri yang bocor. | Tidak ada versi aman sampai 2.0.1; pakai `node:net` BlockList atau ganti library |
| npm `axios` | CVE-2025-27152, CVE-2025-62718 | CVE-2025-27152: URL absolut di parameter yang seharusnya relatif bisa mengalihkan request ke host lain sekaligus membocorkan kredensial. CVE-2025-62718: normalisasi hostname membuat bypass `NO_PROXY` berujung SSRF. | 1.8.2 dan 1.15.0 (atau 0.30.0 dan 0.31.0 di jalur 0.x) |

### Advisory 2025–2026: Pola Validasi yang Bocor

Tujuh advisory di tabel ini semuanya terbit pada 2026, dan semuanya punya bentuk yang mirip: validasi ada, tetapi tidak mencakup kasus yang benar-benar dipakai penyerang. Perhatikan kolom "Mekanisme" — tidak ada satu pun yang berbunyi "tidak ada validasi".

| Komponen | Advisory | Mekanisme | Versi Aman |
| --- | --- | --- | --- |
| Tautulli | CVE-2026-43986, CVSS 9.9 (advisory) | Pengguna guest bisa menanam URL gambar eksternal ke tabel lookup; route publik `/image/` lalu mengambil URL itu tanpa autentikasi. SSRF terautentikasi berubah jadi gadget SSRF persisten yang bisa dipicu siapa saja. | 2.17.1 |
| Starlette (`StaticFiles` di Windows) | CVE-2026-48818, CVSS 7.5 | Path UNC seperti `\\attacker.com\share` memicu `os.path.realpath` membuka koneksi SMB keluar sebelum path ditolak. Responsnya tetap 404, tetapi kredensial NTLMv2 service account sudah terkirim. | 1.1.0 |
| Fedify | CVE-2026-50131, CVSS 8.6 (advisory) | Validasi IPv4 memblokir rentang privat umum tetapi meloloskan rentang reserved, multicast, benchmarking, dan CGNAT. Perbaikan atas advisory SSRF sebelumnya, dan tetap belum lengkap. | 1.9.12, 1.10.11, 2.0.19, 2.1.15, 2.2.4 |
| Sync-in Server | CVE-2026-47684, CVSS 7.7 (advisory) | Regex blocklist IP privat tidak mengenali IPv4-mapped IPv6 seperti `::ffff:127.0.0.1`, sehingga proteksi SSRF bisa dilewati di sistem dual-stack. | 2.3.0 |
| Koel | CVE-2026-47260, CVSS 7.7 (advisory) | URL feed podcast divalidasi, tetapi URL `` di dalam RSS disimpan tanpa validasi. Saat episode diputar, server mengunduh URL itu dan men-stream hasilnya ke pengguna. | 9.3.5 |
| Erlang/OTP `ftp` | CVE-2026-48858, CVSS 6.5 | Handler PASV mengambil IP dari respons `227` milik server FTP lalu menyambung ke sana tanpa membandingkannya dengan peer koneksi kontrol. Server FTP jahat bisa mengalihkan koneksi data ke host internal. | OTP 27.3.4.13, 28.5.0.2, 29.0.2 |
| Crawlee (Python) | CVE-2026-46497, CVSS v4 2.3 | SSRF lewat URL yang diturunkan dari sitemap. Skornya rendah karena butuh interaksi, tetapi mekanismenya penting: URL berbahaya datang dari dokumen yang diambil server, bukan dari input pengguna. | 1.7.0 |

### Pola di Balik Kasus-Kasus Ini

Empat pola berulang muncul dari daftar di atas, dan semuanya bisa Anda periksa di kode sendiri hari ini.

- Validasi ada, tetapi tidak lengkap. Jira punya allowlist yang salah logika. Fedify memblokir sebagian rentang lalu lupa sisanya. Sync-in memakai regex yang tidak mengenal IPv6-mapped. Ini lebih berbahaya daripada tidak ada validasi sama sekali, karena menciptakan rasa aman.
- Validasi di titik masuk, bukan di titik pakai. Koel memvalidasi URL feed yang dimasukkan pengguna, lalu lupa bahwa URL yang lebih berbahaya datang dari dalam XML yang diunduhnya. Prinsipnya: setiap URL yang akan dipanggil harus divalidasi di saat dipanggil, bukan di saat disimpan.
- Library yang dipakai untuk bertahan justru jadi sumber celah. Paket `ip` adalah contoh telak: `isPublic()` dipakai untuk menolak alamat internal, dan justru fungsi itu yang salah mengategorikan. Perbaikan pertamanya bocor dua kali. Jangan menaruh seluruh pertahanan pada satu helper pihak ketiga.
- SSRF sebagai langkah pertama, bukan tujuan akhir. ProxyLogon dan Request Baskets sama-sama memakai SSRF untuk mencapai langkah berikutnya. Artinya penilaian risiko "hanya SSRF" hampir selalu meremehkan.

### Pelajaran dari Insiden Capital One

Kalau ada satu insiden yang layak dijadikan studi kasus wajib untuk SSRF, itu breach Capital One pada 2019. Penyerang tidak membobol aplikasi lewat celah eksotis. Ia menemukan SSRF pada web application firewall yang salah konfigurasi — sebuah komponen keamanan yang justru menjadi pintu masuk. Dari sana ia meminta kredensial ke metadata service EC2, mendapat token role, lalu memakai izin role itu untuk membaca data di S3. Hasilnya: data pribadi sekitar 100 juta pemohon kartu kredit di Amerika Serikat dan Kanada, ditambah sejumlah data lain, keluar dari lingkungan cloud tanpa pernah menyentuh database secara langsung.

Tiga hal membuat insiden ini instruktif. Pertama, komponen yang rentan adalah lapisan keamanan itu sendiri — bukan kode bisnis. Kedua, kerusakannya tidak berasal dari satu kesalahan, melainkan dari rantai: SSRF, lalu metadata tanpa perlindungan, lalu role yang izinnya terlalu luas. Ketiga, tidak ada satu pun dari ketiga mata rantai itu yang terlihat berbahaya saat diuji terpisah. Kalau Anda hanya memperbaiki satu, rantainya putus — dan itulah alasan mitigasi SSRF harus berlapis.

:::callout
🔗 Terkait: Kalau akar masalahnya ada di dependency, itu wilayah [Software Supply Chain Attack](https://edusoftcenter.com/software-supply-chain-attack-satu-library-ribuan-korban/) — dan kasus paket `ip` menunjukkan bagaimana library yang dirancang untuk bertahan justru bisa jadi sumber celah. Untuk pola eskalasi dari satu akses kecil menjadi kompromi penuh, bandingkan dengan [Prototype Pollution: Sudut Pandang Server-Side](https://edusoftcenter.com/prototype-pollution-sudut-pandang-server-side/).
:::

## 🛡️ Mitigasi Berlapis

Defense in depth di SSRF punya bentuk yang jelas: batasi apa yang boleh dipanggil, batasi bagaimana cara memanggilnya, lalu batasi ke mana server boleh pergi. Urutannya dari yang paling murah dan paling spesifik ke yang paling mahal tetapi paling tahan lama.

### Mitigasi di Titik Masuk: Allowlist, Bukan Blocklist

- Pakai allowlist domain yang sempit. Untuk fitur seperti preview atau integrasi, biasanya ada daftar domain yang memang relevan. Kalau bisa di-allowlist, jangan pakai blocklist. Blocklist selalu kalah karena daftar alamat internal tidak ada habisnya dan terus bertambah.
- Batasi skema ke `http` dan `https`. Tolak `file://`, `gopher://`, `dict://`, `ftp://`, `ldap://`, dan skema lain. Kalau HTTP client Anda menerima skema apa pun, itu jalur serangan gratis.
- Jangan percaya bentuk URL — validasi hasil resolusinya. Normalisasi dengan parser URL yang benar, lalu periksa IP yang akan dihubungi. String URL bisa punya banyak wajah; alamat IP tidak.
- Tolak kredensial di URL. Bentuk `http://user:pass@host/` hampir tidak pernah sah di fitur pengguna, dan ia sering dipakai untuk membingungkan parser.

### Mitigasi di Lapisan Fetch: Pin IP dan Matikan Redirect

Ini lapis yang paling sering dilewatkan. Validasi yang baik harus terjadi *pada saat koneksi dibuat*, dan hasil resolusinya harus dipakai untuk koneksi itu juga. Tanpa itu, Anda hanya memindahkan celah dari validasi string ke celah time-of-check-to-time-of-use.

### Implementasi: Safe Fetch dengan net.BlockList

**📝 Safe Fetch: Blokir Rentang Privat + Pin IP + Tanpa Redirect**

```js
import net from "node:net";
import { lookup } from "node:dns/promises";
import { Agent } from "undici";

// 1) Semua rentang yang tidak boleh dijangkau — bukan cuma 169.254.
const blocked = new net.BlockList();
for (const [addr, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4],
]) blocked.addSubnet(addr, prefix, "ipv4");

for (const [addr, prefix] of [
  ["::1", 128], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8],
  ["::ffff:0:0", 96],   // IPv4-mapped IPv6 — jalur bypass yang sering terlewat
]) blocked.addSubnet(addr, prefix, "ipv6");

const ALLOWED_HOSTS = new Set(["images.example.com", "cdn.partner.id"]);

// 2) Resolusi sekali, lalu pakai hasilnya untuk koneksi (hindari DNS rebinding)
async function resolveAndCheck(url) {
  const u = new URL(url);
  if (u.protocol !== "https:") throw new Error("protocol not allowed");
  if (u.username || u.password) throw new Error("credentials in url");

  const host = u.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) throw new Error("host not allowed");

  const addrs = await lookup(host, { all: true, verbatim: true });
  if (addrs.length === 0) throw new Error("no address");

  for (const { address, family } of addrs) {
    if (blocked.check(address, family === 4 ? "ipv4" : "ipv6")) {
      throw new Error(`blocked address: ${address}`);
    }
  }
  return addrs[0];                      // { address, family } — dipin
}

// 3) Koneksi memakai IP yang sudah divalidasi, redirect dimatikan
async function safeFetch(url) {
  const { address, family } = await resolveAndCheck(url);

  const res = await fetch(url, {
    redirect: "manual",                       // jangan ikuti 3xx otomatis
    signal: AbortSignal.timeout(3000),        // batasi waktu
    headers: { "User-Agent": "MyApp/1.0" },
    dispatcher: new Agent({
      connect: { lookup: (_h, _o, cb) => cb(null, address, family) },
    }),
  });

  if (res.status >= 300 && res.status < 400) throw new Error("redirect not allowed");

  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > 2 * 1024 * 1024) throw new Error("response too large");
  return res;
}
```

Perhatikan tiga detail yang membuat kode di atas berbeda dari validasi biasa. Pertama, `net.BlockList` dipakai untuk rentang IP, bukan regex — dan IPv4-mapped IPv6 masuk daftar. Kedua, hasil `lookup` dipin dan dipakai untuk koneksi lewat `dispatcher`, sehingga tidak ada jendela waktu bagi DNS untuk berubah di antara validasi dan koneksi. Ketiga, `redirect: "manual"` memutus teknik open-redirect: kalau pun ada `302`, ia tidak diikuti, dan kalau Anda memang perlu mengikuti redirect, validasi ulang setiap hop.

### Mitigasi di Lapisan Jaringan dan Cloud

- Egress allowlist di level infrastruktur. Ini lapis yang paling tidak bisa dibohongi kode. Kalau pod atau VM Anda hanya boleh keluar ke beberapa host, SSRF yang berhasil pun tidak ke mana-mana. Di Kubernetes, NetworkPolicy egress; di AWS, security group keluar yang sempit atau VPC endpoint; di data center, firewall keluar.
- Paksa IMDSv2 dan batasi hop limit. Di AWS, set `HttpTokens: required` dan `HttpPutResponseHopLimit: 1` di level instance dan akun. Token IMDSv2 butuh `PUT` dengan header khusus, yang mempersempit sink SSRF sederhana.
- Jangan taruh kredensial di instance. Kalau beban kerja bisa memakai peran dengan izin sempit dan kredensial jangka pendek, kerusakan dari SSRF yang berhasil jauh lebih kecil. Prinsip least privilege di sini bernilai langsung sebagai kontrol keamanan, bukan sekadar kebersihan arsitektur.
- Isolasi layanan internal. Redis, Elasticsearch, kubelet, dan panel admin sebaiknya tidak bisa dijangkau dari jaringan aplikasi. Kalau memang harus, minta autentikasi. Anggapan "kan cuma internal" adalah asumsi yang persis dipakai penyerang.
- Pertimbangkan pemisah jaringan untuk fetcher. Untuk fitur yang memang harus mengambil URL eksternal dalam skala besar, jalankan fetcher di subnet terisolasi yang tidak punya rute ke jaringan internal dan tidak punya peran IAM. Arsitektur ini memindahkan risiko dari "kritis" ke "terbatas".

### Deteksi dan Operasional

- Catat setiap outbound request yang dipicu pengguna. Simpan host, IP hasil resolusi, status, ukuran respons, dan siapa yang memicunya. Tanpa log ini, investigasi SSRF praktis mustahil — Anda tidak akan tahu request mana yang keluar karena fitur dan mana yang karena penyerang.
- Alert pada pola yang jelas. Request ke rentang privat, ke `169.254.169.254`, ke port non-standar, atau URL dengan encoding IP yang tidak biasa. Ini signature murah yang menangkap pemindaian otomatis, meski tidak akan menangkap penyerang yang sabar.
- Aktifkan rule SAST untuk pola sink. Cari pemanggilan HTTP client dengan variabel yang berasal dari `req.body`, `req.query`, atau parameter fungsi publik. Semgrep dan alat sejenis punya rule untuk ini; yang paling berharga adalah menangkap sink baru sebelum masuk produksi.
- Uji sendiri secara berkala. Kirim URL ke `127.0.0.1`, ke hostname yang resolve ke `127.0.0.1`, ke `http://[::ffff:127.0.0.1]/`, dan ke URL yang redirect. Kalau salah satu lolos, Anda punya temuan — dan lebih baik menemukannya sendiri.

:::callout
✨ Tips Praktis
• Grep dulu repo Anda — cari `fetch(`, `axios`, `http.get`, `request(`, `curl_exec`, `file_get_contents`, `urlopen`, dan `HttpClient`. Untuk setiap panggilan, tanya satu hal: dari mana nilai URL-nya berasal? Dua puluh menit, dan biasanya langsung ketemu.
• Periksa juga URL yang datang dari dalam dokumen — RSS, sitemap, SVG, HTML yang di-render, metadata EXIF. Itu sumber yang paling sering terlewat.
• Kalau Anda memakai library untuk memvalidasi IP, cek apakah versinya masih kena CVE. Paket `ip` adalah peringatan nyata bahwa helper semacam ini bukan jaminan.
:::

## ⏰ Checklist 24 Jam

Gunakan urutan ini ketika ada indikasi SSRF dieksploitasi — misalnya alert request ke metadata service, temuan audit, atau advisory yang membuat salah satu dependency Anda jadi sink. Gejalanya sering tidak dramatis: sebuah endpoint yang tiba-tiba dipanggil dari dalam, atau log keluar yang tidak biasa.

### Langkah Darurat: 0–6 Jam

1. Anggap kredensial yang bisa dijangkau sudah bocor. Kalau server Anda sempat bisa menjangkau metadata service, rotasi semua kredensial yang bisa dibaca dari sana: kunci IAM, token sesi, secret di Secrets Manager yang terjangkau role tersebut. Rotasi dulu, investigasi kemudian — token yang sudah keluar tidak bisa ditarik kembali.
2. Tutup sink-nya, jangan cari root cause dulu. Nonaktifkan endpoint yang menerima URL, matikan fitur preview, atau pasang allowlist sementara. Investigasi yang elegan sementara endpoint masih terbuka hanya memperpanjang jendela kerusakan.
3. Baca log egress untuk menentukan cakupan. Cari request ke rentang privat, ke `169.254.169.254`, ke port non-standar, dan ke host yang tidak biasa. Tentukan kapan dimulai dan seberapa sering. Ini yang mengubah "kami mungkin kena" menjadi "kami kena sejak tanggal ini".
4. Periksa jejak setelah SSRF. Kalau kredensial cloud sempat bocor, periksa CloudTrail atau audit log penyedia: pemanggilan API dari IP yang tidak dikenal, pembuatan user atau kunci akses baru, perubahan kebijakan bucket, atau akses massal ke data. SSRF jarang menjadi langkah terakhir.

### Forensik dan Pagar Permanen

1. Telusuri semua sink, bukan hanya yang dilaporkan. Kalau satu endpoint ketahuan rentan, kemungkinan besar ada endpoint lain dengan pola yang sama. Cari berdasarkan pola pemanggilan HTTP client, bukan berdasarkan daftar endpoint.
2. Pasang kontrol di lapisan yang tidak bisa dilewati kode. Egress allowlist dan IMDSv2 wajib. Validasi di aplikasi bisa saja benar hari ini dan salah setelah refactor berikutnya; kebijakan jaringan tidak ikut berubah karena pull request.
3. Tambahkan test regresi payload. Satu test yang mengirim `http://127.0.0.1/`, `http://[::ffff:127.0.0.1]/`, `http://2852039166/`, dan URL yang redirect ke internal, lalu memastikan semuanya ditolak. Test ini murah dan menjadi pagar permanen terhadap contributor berikutnya.

:::callout
⚠️ Peringatan: Checklist ini pedoman umum. Dampak nyata sangat tergantung pada apa yang bisa dijangkau server Anda. Kalau lingkungan Anda punya metadata service yang bisa diakses, role dengan izin luas, atau layanan internal tanpa autentikasi, perlakukan insiden ini sebagai insiden serius: rotasi kredensial, forensik penuh, dan koordinasi dengan tim cloud. Semua contoh payload di artikel ini bersifat ilustratif dan hanya untuk environment lab atau pengujian yang Anda miliki izinnya.
:::

## 🎯 Kesimpulan

SSRF adalah kerentanan tentang posisi, bukan tentang payload. Server Anda dipercaya oleh jaringan internal karena ia memang bagian dari jaringan internal — punya alamat yang di-whitelist, kredensial yang melekat, dan akses ke layanan yang tidak pernah dirancang untuk menerima tamu. SSRF adalah cara meminjam kepercayaan itu lewat satu parameter URL yang tidak divalidasi. Karena itu ia tidak bisa ditutup dengan regex, tidak bisa ditutup dengan WAF, dan tidak bisa ditutup dengan library validasi saja.

Kabar baiknya, pencegahannya jelas dan bisa dikerjakan bertahap. Mulai dari allowlist tujuan, blokir semua rentang non-publik termasuk IPv4-mapped IPv6, pin hasil DNS ke koneksi yang sama, matikan redirect otomatis, dan batasi skema ke http dan https. Setelah itu pasang lapis yang tidak bergantung pada kode: egress allowlist, IMDSv2 wajib, dan layanan internal yang benar-benar berautentikasi. Dan yang paling murah untuk dilakukan hari ini: grep semua pemanggilan HTTP client di repo Anda, lalu tanya dari mana nilai URL-nya berasal. Karena di SSRF, yang diserang bukan data Anda — melainkan kepercayaan yang diberikan jaringan kepada server Anda.

:::callout 🚀 Rangkuman Praktis
- Allowlist domain yang sempit — blocklist selalu kalah, daftar alamat internal tidak ada habisnya.
- Batasi skema ke http dan https — tolak `file://`, `gopher://`, `dict://`.
- Blokir semua rentang non-publik, termasuk IPv4-mapped IPv6 `::ffff:0:0/96`.
- Resolusi DNS sekali, pin hasilnya ke koneksi — ini yang menutup DNS rebinding.
- Matikan redirect otomatis; kalau perlu, validasi ulang setiap hop.
- Paksa IMDSv2 dengan hop limit 1, dan jangan taruh kredensial di instance.
- Egress allowlist di level jaringan — lapis yang tidak bisa dibohongi kode.
- Log setiap outbound request yang dipicu pengguna, plus test regresi payload.
:::

## ❓ FAQ SSRF

### Apa itu SSRF?

SSRF (Server-Side Request Forgery) adalah kerentanan di mana penyerang mengendalikan alamat tujuan request yang dibuat oleh server. Karena request keluar dari server, penyerang bisa memakai posisi jaringan server untuk menjangkau loopback, jaringan internal, atau metadata service cloud yang tidak bisa ia akses langsung. Klasifikasinya CWE-918, dan di OWASP Top 10 2021 ia menjadi kategori A10.

### Apa bedanya SSRF dengan CSRF?

Pada CSRF, request dikirim oleh browser korban tanpa sepengetahuannya, dan yang dieksploitasi adalah kepercayaan aplikasi pada cookie sesi yang dikirim otomatis. Pada SSRF, request dikirim oleh server Anda sendiri, dan yang dieksploitasi adalah kepercayaan jaringan internal terhadap server tersebut. SSRF tidak membutuhkan korban manusia, tidak butuh sesi, dan tidak dibatasi same-origin policy karena request-nya bukan dari browser.

### Kenapa alamat 169.254.169.254 berbahaya?

Itu alamat instance metadata service di AWS, Azure, GCP, dan beberapa penyedia lain: tempat instance meminta kredensial sementara untuk role-nya. Pada generasi pertama layanan ini tidak membutuhkan autentikasi apa pun, karena dianggap hanya bisa dijangkau dari dalam instance. Kalau server Anda punya SSRF, penyerang bisa meminta kredensial itu dan mendapat akses ke semua yang diizinkan role tersebut — inilah jalur yang dipakai pada insiden Capital One 2019. Pencegahan utamanya adalah memaksa IMDSv2, yang mewajibkan token lewat request PUT dengan header khusus.

### Apa itu blind SSRF?

Blind SSRF adalah SSRF di mana penyerang tidak menerima isi respons — ia hanya tahu bahwa request-nya terkirim. Ini terjadi pada fitur seperti webhook atau event asinkron. Meski tidak ada data yang bocor langsung, blind SSRF tetap berbahaya: penyerang bisa memicu aksi di endpoint internal yang tidak berautentikasi, atau memakai kanal out-of-band untuk memastikan koneksi terjadi. Varian semi-blind memberi petunjuk lewat status code, panjang respons, atau waktu respons.

### Apakah allowlist domain sudah cukup mencegah SSRF?

Belum. Allowlist domain adalah lapis yang baik, tetapi bisa dilewati lewat beberapa cara: domain di allowlist yang punya open redirect, DNS rebinding pada domain yang Anda percaya, atau domain milik pihak ketiga yang bisa dikendalikan penyerang. Karena itu allowlist harus dilengkapi pemeriksaan IP hasil resolusi, peminjaman IP ke koneksi, dan penonaktifan redirect otomatis. Untuk keamanan penuh, tambahkan egress allowlist di level jaringan.

### Apakah firewall atau WAF cukup mencegah SSRF?

Tidak. WAF memeriksa request yang masuk, sedangkan request berbahaya pada SSRF adalah request yang keluar dari server. Ia juga tidak bisa menilai apakah sebuah URL akan berujung ke alamat internal, karena itu bergantung pada resolusi DNS dan perilaku redirect. WAF bisa membantu menangkap pola paling kasar, tetapi pertahanan utamanya ada di validasi tujuan, pembatasan egress, dan metadata yang berautentikasi.

### Apakah SSRF bisa berujung ke remote code execution?

Bisa, meski tidak langsung. Jalur yang umum: SSRF dipakai menjangkau layanan internal tanpa autentikasi seperti Redis atau antrean pesan, lalu protokol seperti `gopher://` dipakai mengirim byte mentah untuk menulis data atau menjalankan perintah. Jalur lain: kredensial cloud yang bocor memberi akses ke layanan yang lebih luas, atau SSRF menjadi langkah pertama dalam rantai seperti pada ProxyLogon. Karena itu SSRF sebaiknya selalu dinilai berdasarkan apa yang bisa dijangkau dari server, bukan berdasarkan ada tidaknya respons yang terlihat.

### Bagaimana cara mendeteksi SSRF?

Tiga cara yang saling melengkapi. Pertama, uji payload ke alamat yang seharusnya ditolak: `127.0.0.1`, `[::ffff:127.0.0.1]`, `2852039166`, dan URL yang redirect ke internal. Kedua, pakai kanal out-of-band seperti Burp Collaborator atau interactsh untuk melihat apakah server benar-benar menghubungi host yang Anda kendalikan, terutama untuk blind SSRF. Ketiga, baca log egress: request ke rentang privat, ke `169.254.169.254`, atau ke port non-standar adalah sinyal yang tidak bisa disembunyikan.

## 📚 Referensi

Semua sumber diakses 14 Desember 2026.

- MITRE, *CWE-918: Server-Side Request Forgery (SSRF)*. [cwe.mitre.org/data/definitions/918.html](https://cwe.mitre.org/data/definitions/918.html).
- OWASP, *Top 10 2021 — A10: Server-Side Request Forgery (SSRF)*. [owasp.org/Top10/A10_2021-Server-Side_Request_Forgery](https://owasp.org/Top10/A10_2021-Server-Side_Request_Forgery_%28SSRF%29/).
- OWASP, *Server-Side Request Forgery Prevention Cheat Sheet*. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
- PortSwigger Web Security Academy, *Server-Side Request Forgery* — termasuk materi blind SSRF dan bypass filter berbasis blacklist. [portswigger.net/web-security/ssrf](https://portswigger.net/web-security/ssrf).
- AWS, *Use IMDSv2 — Instance Metadata Service*. [docs.aws.amazon.com](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/configuring-instance-metadata-service.html).
- NIST, *National Vulnerability Database* (NVD API 2.0) — deskripsi, metrik, dan versi terdampak untuk seluruh CVE di artikel ini. [nvd.nist.gov](https://nvd.nist.gov).
- OSV.dev — verifikasi advisory dan versi perbaikan per ekosistem, termasuk GHSA untuk axios, ip, dan undici. [osv.dev](https://osv.dev).
- Advisory resmi: GHSA-m6j6-rc2c-8vpm (Tautulli), GHSA-wqp7-x3pw-xc5r (Starlette), GHSA-xw9q-2mv6-9fr8 (Fedify), GHSA-q4x5-8cj6-52wg (Sync-in), GHSA-7j2f-6h2r-6cqc (Koel), GHSA-24cv-hwgr-37fq (Erlang/OTP ftp), GHSA-3r75-xc34-5f44 (Crawlee).

Terakhir diperbarui: 14 Desember 2026.

Dibuat oleh:

[Eduardus Defino Ananda Hutama](https://portfolio.edusoftcenter.com/contributors/eduardus-defino-ananda-hutama)