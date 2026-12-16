---
title: "Prototype Pollution: Sudut Pandang Server-Side"
description: "Input JSON bisa merusak Object.prototype seisi proses Node.js. Bedah prototype pollution server-side: cara kerja, auth bypass, DoS, CVE nyata, mitigasi berlapis."
slug: "prototype-pollution-sudut-pandang-server-side"
category: "Keamanan Siber / Tutorial"
tags: ["prototype pollution", "prototype pollution node.js", "CWE-1321", "__proto__", "merge vulnerability", "lodash", "qs", "prototype pollution RCE", "denial of service", "Object.create null", "keamanan siber"]
date: "2026-12-01"
locale: id
status: verified
---

Satu request `PATCH /profile`, body-nya cuma JSON rapi: `{"displayName":"budi","__proto__":{"isAdmin":true}}`. Tidak ada sintaks aneh, tidak ada payload panjang, tes Anda tetap hijau, dan request itu balikin `200 OK`. Tapi mulai detik itu, setiap objek baru yang dibuat di proses Node.js Anda — termasuk yang sama sekali tidak berhubungan dengan profil user — punya properti `isAdmin` bernilai `true`. Cek authorization Anda yang bunyinya `if (user.isAdmin)` sekarang lolos untuk siapa pun, tanpa login apa pun. Dan satu-satunya cara menghapusnya adalah restart proses.

Inilah prototype pollution — kerentanan yang di JavaScript punya sifat unik: input yang dikira "data" ternyata diperlakukan sebagai instruksi yang mengubah blueprint semua objek. Bukan memory corruption, bukan injection query. Lebih dekat ke vandalisme state: penyerang tidak mencuri apa-apa di request itu, ia menulis ulang aturan main aplikasi Anda. Artikel ini membedahnya khusus dari sudut server-side — sisi di mana pollution tidak berhenti di satu browser, tapi hidup di proses yang melayani semua orang. Ditulis untuk developer Node.js yang menerima JSON setiap hari.

:::callout 📌 TL;DR — Prototype Pollution Server-Side
1. Definisi: Input attacker menulis properti ke `Object.prototype` lewat key `__proto__`, `constructor.prototype`, atau `prototype`, sehingga semua objek ikut berubah.
2. Cara kerja singkat: input JSON → sink merge/parse rekursif tanpa allowlist key → `Object.prototype` berubah → state global lintas request.
3. Dampak utama: auth bypass lewat flag baru, logika aplikasi kacau, denial of service, dan pada kondisi tertentu eskalasi ke code execution.
4. Pencegahan: tolak key berbahaya di parser, `Object.create(null)` untuk data, merge aman, validasi skema, upgrade lodash dan qs.
:::

---

## 🎯 Apa Itu Prototype Pollution?

Prototype pollution adalah kerentanan di JavaScript ketika attacker berhasil menambahkan atau mengubah properti pada `Object.prototype` — objek induk yang jadi prototype hampir semua objek lain. Karena JavaScript memakai prototype chain untuk resolve properti, satu perubahan di induk otomatis terlihat di seluruh anak: objek yang tidak pernah diisi `isAdmin` tetap akan mengembalikan `true` saat kode membacanya. Klasifikasinya **CWE-1321** (Prototype Pollution), dan ia sering muncul di laporan bersama *deserialization of untrusted data* karena penyebabnya sama: data tak terpercaya diperlakukan sebagai struktur yang sah.

Analogi paling gampang: JavaScript punya satu "cetakan kue" bersama. Normalnya Anda cuma boleh mencetak kue baru dari cetakan itu. Prototype pollution berarti attacker berhasil menambel cetakan pusatnya — dan sejak itu setiap kue yang dicetak siapa pun, di semua lini produksi, ikut ada tambelnya. Yang rusak bukan satu objek, melainkan definisi objek.

Penting dibedakan dari kerentanan yang lebih sering Anda temui. Pada SQL injection, input disuntikkan ke *query*. Pada XSS, input disuntikkan ke *markup*. Pada prototype pollution, input disuntikkan ke *struktur data runtime* — dan strukturnya dipakai bersama. Tidak ada string query, tidak ada tag HTML, tidak ada memory yang di-overflow. Yang diserang adalah semantik bahasa itu sendiri, lewat key yang secara sah memang dikenali JavaScript.

### Tiga Jalur Key Yang Harus Anda Kenali

Ada lebih dari satu cara mencapai prototype induk, dan filter naif yang cuma memblokir string `__proto__` akan kalah:

- **`__proto__`:** accessor bawaan yang menunjuk ke prototype. `a["__proto__"]["isAdmin"] = true` menulis langsung ke `Object.prototype`. Ini jalur paling umum, dan jalur yang paling sering diblokir.
- **`constructor.prototype`:** lewat konstruktor objek. `a["constructor"]["prototype"]["isAdmin"] = true` berakhir di tempat yang sama, tanpa menyebut `__proto__` sedikit pun.
- **`prototype` pada objek target tertentu:** relevan saat target merge adalah fungsi atau objek yang punya properti `prototype` sendiri.
- **`Object.prototype` dan nested `__proto__`:** payload bisa menumpuk beberapa level (`{"__proto__":{"__proto__":{"x":1}}}`) untuk melewati filter yang cuma memeriksa satu level kedalaman.

### Di Mana "Sink" Biasanya Berada

Prototype pollution selalu butuh *sink*: tempat kode yang menerima input attacker lalu menulis properti secara dinamis tanpa memfilter nama key. Tiga bentuk yang paling sering muncul di aplikasi Node.js produksi:

:::cards
:::card 🔀 Fungsi merge/deep-merge/config-merge yang rekursif. Ini sink klasik: `lodash.merge` versi lama, helper internal `deepMerge(target, req.body)` yang ditulis sendiri di proyek Anda, dan pola "copy config user ke objek default" yang menyalin properti tanpa memeriksa nama key-nya.
:::
:::card ❓ Parser yang membangun objek dari `?a[b]=c`. `qs` versi lama membuat nested object dari query string — termasuk key `__proto__`. Sink ini berbahaya karena input masuk bahkan sebelum handler Anda berjalan.
:::
:::card 🧩 Objek konfigurasi, plugin options, header, atau template context yang di-merge dari input user, file, atau API internal. Sink ini sering luput karena "kan cuma config".
:::
:::

## ⚙️ Cara Kerja: 4 Tahap

Rantai serangnya empat tahap: input yang terlihat sah, satu fungsi yang menulis properti tanpa memeriksa nama key, perubahan state yang berlaku global, dan efek yang baru kelihatan saat aplikasi mengambil keputusan.

1. **Tahap 1 — Delivery:** Payload masuk lewat tempat yang paling biasa: body JSON, query string, cookie, header, atau field formulir. Tidak ada yang special — ia bahkan lolos validasi tipe karena bentuknya memang objek yang sah.
2. **Tahap 2 — Sink Menulis:** Fungsi merge rekursif memproses key satu per satu tanpa memeriksa nama key-nya. Saat ketemu `__proto__`, ekspresi `target["__proto__"]` tidak mengembalikan key biasa — ia mengembalikan `Object.prototype`. Rekursi berikutnya menulis properti attacker langsung ke prototype induk tersebut.
3. **Tahap 3 — State Berubah Global:** Prototype induk sekarang punya properti baru. Efeknya instan, berlaku ke seluruh objek yang sudah ada dan yang akan dibuat, di seluruh modul, dan di seluruh request berikutnya.
4. **Tahap 4 — Eksploitasi Efek:** Aplikasi mulai membaca properti yang "muncul dari mana-mana": cek `if (obj.isAdmin)`, cek `if (obj.role)`, atau sekadar memanggil method yang kini tertimpa. Di titik inilah dampak konkret terjadi — auth bypass, logika rusak, atau crash.

### Contoh Sink dan Payload

**📝 Sink Klasik + Payload + Bukti (ilustratif, lab lokal)**

```js
// utils/merge.js — helper yang kelihatannya tak berbahaya
function merge(target, source) {
  for (const key in source) {
    if (typeof source[key] === "object" && source[key] !== null) {
      if (typeof target[key] !== "object" || target[key] === null) target[key] = {};
      merge(target[key], source[key]);       // recurse: target["__proto__"] === Object.prototype
    } else {
      target[key] = source[key];             // di sini target sudah Object.prototype
    }
  }
  return target;
}

app.patch("/profile", (req, res) => {
  merge(profiles[req.params.id], req.body); // sink
  res.json({ ok: true });
});
```

```bash
curl -X PATCH http://localhost:3000/profile/42 \
  -H "Content-Type: application/json" \
  -d '{"displayName":"budi","__proto__":{"isAdmin":true}}'

# {"ok":true}   ← request sukses, tidak ada error, tidak ada alert
```

```text
// beberapa detik kemudian, di request lain, milik user lain:
console.log(Object.keys(profiles["42"])); // ["displayName"] ← own property bersih
console.log(profiles["42"].isAdmin);      // true  ← diwarisi dari Object.prototype
console.log(({}).isAdmin);                // true  ← objek baru, tak pernah diisi
console.log(Object.prototype.isAdmin);    // true  ← prototype induk ikut berubah

// cek authorization yang sekarang lolos untuk semua orang:
if (user.isAdmin) { allowAdminPanel(); }  // ← always true
```

Perhatikan detail yang bikin ini licik: own property di `profiles["42"]` tetap bersih — cuma `displayName`. Kalau Anda debug dengan melihat isi objek user, datanya kelihatan normal. Tapi begitu kode membaca `isAdmin`, jawabannya `true` — bukan karena datanya diisi, melainkan karena nilainya diwarisi dari prototype yang baru saja ditambel. Debug yang berorientasi "coba cek datanya" akan gagal menemukan masalah ini.

### Kenapa Susah Terdeteksi

:::callout
**⚠️ Tiga Alasan Ia Lolos dari Deteksi**
(1) **Request-nya sah** — body JSON yang lolos validasi dan mengembalikan 200 tidak masuk kategori anomali di WAF mana pun. (2) **Bug-nya jauh dari penyebabnya** — gejala muncul di modul yang berbeda dari modul yang menyerap payload, jadi stack trace tidak menunjuk ke sink. (3) **Effect-nya pasif** — tidak ada crash, tidak ada error, tidak ada log mencurigakan; aplikasi tetap jalan, hanya keputusannya yang berubah.
:::

## 🖥️ Server-Side vs Client-Side

Prototype pollution sering dibahas sebagai isu frontend, dan di sana ia memang nyata. Tapi sudut server-side membuatnya jauh lebih berbahaya: skalanya jadi lain level. Di browser, pollution terbatas pada satu tab, satu user, dan hilang saat page reload. Di Node.js, satu request merusak satu *proses* — dan proses itu melayani semua user sekaligus.

| Dimensi | Client-Side (browser) | Server-Side (Node.js) |
| --- | --- | --- |
| **Cakupan** | Satu tab, satu user. User lain tidak terpengaruh. | Satu proses, semua user yang dilayaninya. Di proses tunggal, satu payload kena semua orang. |
| **Durasi** | Hilang saat reload. Serangan harus diulang tiap session. | Persisten sampai proses restart. Bisa berminggu-minggu kalau tidak ada redeploy. |
| **Dampak** | UI rusak, self-XSS, cek sisi klien dilewati (tapi server tetap pegang otoritas). | Authorization server sendiri yang dilewati, logic internal rusak, DoS service seluruh user. |
| **Eskalasi** | Terbatas sandbox browser. | Potensi lanjut ke code execution kalau pollution mengenai objek yang nilainya dipakai template, options, atau eksekusi perintah. |
| **Deteksi** | Relatif gampang: lihat console user yang melaporkan. | Sulit: gejala tersebar antar-request, tanpa log, tanpa crash. |

Satu konsekuensi operasional yang sering dikira remeh: karena pollution menempel di proses, *restart adalah mitigasi*. Container yang jarang di-restart, proses long-lived, atau aplikasi yang jalan di satu instance kecil bisa terpollute sangat lama. Dan kalau payload pertama datang dari attacker yang sabar, ia cukup mengirim satu request — bukan ribuan.

:::callout
**🔗 Terkait:** Prototype pollution satu keluarga dengan kerentanan "input berubah jadi logika". Bandingkan dengan [SQL Injection: Studi Kasus Auth Bypass pada LabKeu](https://edusoftcenter.com/sql-injection-studi-kasus-auth-bypass-pada-labkeu/) — tujuan akhirnya sama (lolos cek authorization), mekanismenya beda total. Untuk efek global lintas pengguna lewat komponen bersama, baca juga [Web Cache Poisoning & Deception](https://edusoftcenter.com/web-cache-poisoning-deception-risiko-di-balik-http-cache/).
:::

## 📊 Dampak Server-Side

Kerusakannya menyebar ke empat dimensi, dan semuanya menimpa seluruh user dalam satu proses — bukan satu akun seperti kebocoran data biasa.

| Dimensi | Yang Terjadi | Bentuk Konkret |
| --- | --- | --- |
| **Integritas & Authorization** | Flag yang tidak pernah di-set jadi selalu ada, dan cek truthy lolos. | `if (user.isAdmin)`, `if (req.body.role)`, atau default `scope` berubah untuk semua request setelah satu payload. |
| **Availability (DoS)** | Method bawaan yang dipakai library tertimpa atau rusak, proses crash. | CVE-2022-24999 pada `qs`: key `__proto__` di query string membuat proses Node hang — DoS tanpa perlu satu pun handler di aplikasi Anda. |
| **State & Data** | Objek internal, cache, config, dan default yang dipakai bersama berubah nilai. | Perilaku fitur berubah diam-diam di sebagian user, hasil tes produksi tidak cocok dengan hasil tes lokal — susah direproduksi. |
| **Eskalasi & Trust** | Nilai terpollute yang dipakai template engine, options, atau eksekusi perintah bisa naik kelas. | Pada kondisi tertentu prototype pollution berlanjut ke remote code execution. Ini skenario terburuk, bukan yang paling sering — tapi konsekuensinya beda total. |

Yang membedakan prototype pollution server-side dari kerentanan lain: **damage-nya tidak terlokalisir di satu user**. Pada IDOR, attacker mendapat akses ke satu data milik satu korban. Pada prototype pollution, attacker mengubah perilaku aplikasi untuk seluruh user sekaligus, dan perubahannya tidak tercatat di mana pun.

## 🧾 CVE dan Kasus Nyata

Kelas ini bukan teori. Ada CVE yang terdokumentasi di dependency yang hampir pasti ada di project Node.js Anda.

| Komponen | Advisory | Yang Terjadi | Versi Aman |
| --- | --- | --- | --- |
| **lodash `defaultsDeep`, `merge`, `mergeWith`** | CVE-2018-16487 (< 4.17.11) dan CVE-2019-10744 (< 4.17.12) | Payload `{"constructor":{"prototype":{...}}}` menambah/mengubah properti `Object`. Ini sink klasik di backend Node.js karena `merge` dipakai di mana-mana. | lodash 4.17.12 ke atas |
| **lodash `_.unset`, `_.omit`, `_.pullAt`** | CVE-2025-13465 (< 4.17.23) dan CVE-2026-2950 (< 4.18.0) | Path yang disiapkan penyerang membuat method di prototype global ikut terhapus. CVE-2026-2950 adalah bypass dari fix CVE-2025-13465: guard-nya cuma memeriksa key string, dilewati lewat path berbasis array. | 4.17.23 ke atas, idealnya 4.18.1 |
| **`qs` (parser query string, dipakai Express)** | CVE-2017-1000048 (< 6.0.4/6.1.2/6.2.3/6.3.2) dan CVE-2022-24999 (< 6.10.3) | Key `__proto__` di query string membuat proses Node hang — denial of service. Berbahaya karena Express mem-parse query *sebelum* kode aplikasi Anda berjalan. | qs 6.10.3 ke atas (6.17.x terkini); Express 4 ≥ 4.17.3 |
| **Helpers internal "deepMerge"** | Kategori CWE-1321, bukan satu CVE tunggal | Yang paling sering jadi penyebab di proyek nyata: merge config dan merge body yang ditulis tim sendiri tanpa filter key. | Tidak ada — harus ditulis ulang (lihat mitigasi) |

Dua hal yang perlu dicatat dari tabel ini. Pertama, `lodash` dan `qs` punya CVE prototype pollution yang muncul berulang selama bertahun-tahun — 2018, 2019, 2022, 2025, sampai 2026 — dan yang terakhir adalah bypass dari fix sebelumnya. Artinya kelas ini bukan bug sekali-patch-selesai; guard yang setengah jalan (mis. hanya memeriksa key string) sudah cukup untuk jebol. Kedua, mayoritas kasus produksi bukan datang dari library terkenal, tapi dari **helper merge internal**: sepuluh baris fungsi yang ditulis untuk merge config, dan tidak pernah diaudit. Baris itulah yang akan Anda temukan kalau melakukan review serius.

## 🛡️ Mitigasi Prototype Pollution

Gunakan defense in depth. Tidak ada satu fix tunggal, karena masalahnya ada di dua tempat sekaligus: parser yang menerima key berbahaya, dan kode yang menulis properti secara dinamis. Lapisnya tiga, urut dari yang paling murah: guard di titik masuk, merge dan validasi yang aman, lalu dependency plus deteksi runtime.

### Guard di Titik Masuk

- **Tolak key berbahaya di titik masuk.** Sebelum data masuk merge, filter key `__proto__`, `constructor`, dan `prototype`. Lakukan di level parser, bukan di setiap call site — satu guard di middleware lebih andal daripada ingat-ingat di tiga puluh tempat. Jangan lupa cek nested, bukan cuma level pertama.
- **Pakai `Object.create(null)` untuk data murni.** Objek tanpa prototype tidak punya rantai yang bisa diisi payload. Cocok untuk map, lookup table, hasil parse query, dan tempat penampung input user. Kalau objek memang cuma dipakai sebagai data, ia tidak perlu prototype.

### Merge dan Validasi Aman

- **Tulis merge yang aman.** Iterasi hanya `Object.keys(source)`, skip key berbahaya, dan jangan pernah rekursi ke `target[key]` sebelum key-nya divalidasi — karena `target["__proto__"]` adalah `Object.prototype`. Hindari juga tes lama seperti `key in target` yang ikut meloloskan property warisan. Alternatif yang lebih sehat: pakai `Map` untuk struktur key-value dinamis.
- **Validasi dengan skema, bukan asumsi tipe.** JSON Schema + Ajv (atau Zod di TypeScript) dengan `additionalProperties: false` dan whitelist field. Ini menggugurkan payload sebelum ia bertemu sink mana pun — dan sekaligus memperbaiki kualitas data Anda.

### Dependency dan Deteksi Runtime

- **Pin dan upgrade dependency.** `lodash` minimal 4.17.23 (terkini 4.18.1), `qs` minimal 6.10.3 (terkini 6.17.x), dan Express 4 minimal 4.17.3 karena ia ikut mem-bundle `qs`. Cek `npm audit` dan OSV.dev. Untuk parser query: `qs` modern sudah menolak prototyping secara default — jangan pernah menyalakan `allowPrototypes: true`, dan pertimbangkan `plainObjects: true` supaya hasil parse berupa objek tanpa prototype. Express 4 memakai parser nested secara default; `app.set("query parser", "simple")` menutup jalur nested itu di luar kode aplikasi Anda (Express 5 default-nya sudah `simple`).
- **Tambah rule SAST.** Semgrep dan alat static analysis lain punya rule untuk prototype pollution; aktifkan di CI supaya helper merge baru ketahuan sebelum masuk production. Rule murah, dan ia menangkap kasus yang paling sering terjadi: merge tulisan internal.
- **Pasang deteksi runtime.** Smoke test sederhana: buat sentinel, cek apakah properti asing muncul di prototype. Kalau muncul, proses Anda terpollute — matikan traffic, restart, dan buru sink-nya.

**📝 Guard Parser + Merge Aman + Sentinel**

```js
// 1) Guard: satu tempat, semua masuk
const BLOCKED = new Set(["__proto__", "constructor", "prototype"]);

function assertSafeKeys(obj, depth = 0) {
  if (depth > 8) throw new Error("nested too deep");
  for (const k of Object.keys(obj)) {
    if (BLOCKED.has(k)) throw new Error(`blocked key: ${k}`);
    if (obj[k] && typeof obj[k] === "object") assertSafeKeys(obj[k], depth + 1);
  }
}

app.use(express.json());
app.use((req, res, next) => {
  try {
    if (req.body) assertSafeKeys(req.body);
    next();
  } catch (e) { res.status(400).json({ error: "invalid keys" }); }
});

// 2) Merge aman: own key only, tidak pernah menyentuh prototype
function safeMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (BLOCKED.has(key)) continue;
    if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key])) {
      target[key] = safeMerge(target[key] ?? {}, source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

// 3) Data-only object: tidak punya prototype yang bisa diisi payload
const lookup = Object.create(null);

// 4) Sentinel runtime: baseline prototype saat boot, cek berkala
const BASELINE = Object.getOwnPropertyNames(Object.prototype).sort().join(",");
setInterval(() => {
  if (Object.getOwnPropertyNames(Object.prototype).sort().join(",") !== BASELINE) {
    console.error("PROTOTYPE POLLUTION DETECTED", { at: new Date().toISOString() });
    // drain traffic / restart proses / matikan endpoint merge
  }
}, 5 * 60_000);
```

:::callout
**🔗 Terkait:** Kalau sink pollution Anda ada di dependency (lodash atau qs), itu masuk wilayah [Software Supply Chain Attack](https://edusoftcenter.com/software-supply-chain-attack-satu-library-ribuan-korban/) — patch library saja tidak cukup kalau helper internal Anda punya pola merge yang sama.
:::

:::callout
**✨ Tips Praktis**
• **Grepp dulu repo Anda** — cari `merge(`, `extend(`, `Object.assign(`, dan pola `[key]` dengan key dinamis yang sumbernya `req.body`, `req.query`, `req.headers`, atau config eksternal. Ini 20 menit, dan biasanya langsung ketemu.
• **Audit query parser framework Anda**, bukan cuma endpoint. Sink yang berada di middleware tidak akan muncul saat Anda mereview kode bisnis.
• **Cek cara Anda menulis authorization** — cek berbasis `if (obj.flag)` lebih rapuh daripada nilai eksplisit (`user.role === "admin"`) yang diverifikasi dari sumber terpercaya.
:::

## ⏰ Checklist 24 Jam

Gunakan checklist ini saat proses Anda diduga terpollute. Gejalanya beragam: fitur berubah sendiri, user biasa bisa masuk area admin, atau server crash tanpa sebab. Kadang pemicunya sekadar advisory — Anda sadar salah satu dependency Anda jadi sink. Ini urutannya:

### Langkah Darurat: 0–6 Jam

1. **Restart dan bersihkan proses.** Ini satu-satunya cara membuang pollution yang sudah terjadi. Drain traffic, rolling restart, dan catat waktu restart sebagai batas forensic — semua kejadian sebelum itu dianggap terdampak.
2. **Diff `Object.prototype` sekarang.** Daftar property own di prototype dan bandingkan dengan baseline yang Anda tahu. Yang muncul di luar baseline adalah jejak payload — catat namanya, itu petunjuk intent penyerang (`isAdmin`, `role`, `toString`, dsb).
3. **Tutup sink-nya duluan, jangan cari root cause dulu.** Nonaktifkan endpoint merge, matikan fitur config dynamic, atau pasang guard key. Hentikan eksposur, lalu investigasi. Investigasi yang elegan di produksi yang masih terpollute cuma memperlebar jendela damage.

### Forensik dan Pagar Permanen

1. **Audit log request untuk jejak payload.** Cari string `__proto__`, `constructor`, `prototype`, dan request body yang bersarang tidak wajar di access log, WAF log, dan body logging. Kalau Anda tidak pernah logging body, sekarang Anda tahu kenapa harus logging — dan pasang batas ukur supaya logging-nya aman.
2. **Review semua keputusan authorization selama jendela eksposur.** Setiap cek truthy terhadap flag yang mungkin di-inherit harus dianggap tidak valid: session, role, approval, quota, status verifikasi. Untuk data yang terlanjur berubah, perbaiki dengan revalidasi eksplisit dari sumber terpercaya, bukan asumsi.
3. **Pasang guard permanen + test regresi.** Tambahkan test yang mengirim payload `__proto__` ke endpoint yang menerima objek dan memastikan proses tetap bersih. Test itu jadi pagar permanen, dan ia akan mencegah bug yang sama muncul lagi dari contributor baru.

:::callout
⚠️ Peringatan: Checklist ini pedoman umum. Dampak nyata sangat tergantung pada apa yang terpollute: kalau yang tertimpa adalah method bawaan (`toString`, `then`) atau objek yang nilainya masuk ke template engine dan eksekusi perintah, penanganannya naik kelas jadi insiden serius — pertimbangkan forensik penuh dan rotasi credential, bukan hanya restart. Semua contoh payload di artikel ini bersifat ilustratif dan hanya untuk environment lab atau authorized test milik Anda sendiri.
:::

## 🎯 Kesimpulan

Prototype pollution bukan kerentanan eksotis. Ia adalah konsekuensi langsung dari cara JavaScript resolve properti, dan hampir semua backend Node.js yang menerima objek dari luar punya permukaan untuknya. Yang bikin berbahaya bukan kompleksitasnya — payload-nya justru pendek dan kelihatan sah — melainkan cakupannya: satu request mengubah prototype yang dipakai bersama seluruh proses, untuk semua user, sampai Anda restart.

Kabar baiknya, pencegahannya murah dan jelas. Guard key di middleware, `Object.create(null)` untuk data, merge yang iterasi own key saja, validasi skema, dependency ter-upgrade, rule SAST, dan sentinel runtime. Mulai dari grep helper merge internal Anda hari ini — di sebagian besar proyek, itu satu-satunya tempat yang perlu diperbaiki lebih dulu. Karena di prototype pollution, yang diserang bukan data Anda, melainkan aturan bagaimana data didefinisikan.

:::callout 🚀 Rangkuman Praktis
- **Guard key di middleware** — blokir `__proto__`, `constructor`, `prototype`, termasuk nested.
- **`Object.create(null)` untuk data** — tidak ada prototype, tidak ada rantai yang bisa diisi payload.
- **Merge aman: `Object.keys()` + skip key berbahaya** — jangan rekursi ke `target["__proto__"]`.
- **Validasi skema (Ajv/Zod)** — whitelist field, `additionalProperties: false`.
- **Upgrade dependency** — lodash ≥ 4.17.23, qs ≥ 6.10.3; cek versi qs yang di-bundle Express.
- **Rule SAST di CI** — menangkap helper merge tulisan internal.
- Sentinel runtime + test regresi payload — deteksi dalam menit, bukan minggu.
:::

## ❓ FAQ Prototype Pollution

### Apa itu prototype pollution?

Prototype pollution adalah kerentanan JavaScript di mana input attacker menulis properti ke `Object.prototype` lewat key `__proto__`, `constructor.prototype`, atau `prototype`. Karena semua objek mewarisi prototype itu, objek yang tidak pernah diisi properti tersebut ikut mengembalikannya. Klasifikasinya CWE-1321, dan dampaknya berkisar dari logika rusak, auth bypass, denial of service, sampai code execution pada kondisi tertentu.

### Apa bedanya prototype pollution dengan SQL injection dan XSS?

Bedanya di lapisan yang diserang. SQL injection menyuntik input ke query database; XSS menyuntik input ke markup yang dirender browser. Prototype pollution menyuntik input ke struktur data runtime, dan struktur itu dipakai bersama oleh seluruh proses. Tidak ada string query, tidak ada tag HTML, tidak ada memory overflow — yang berubah adalah semantik objek. Karena itu, parameterized query dan escaping HTML sama sekali tidak melindungi Anda dari kelas ini.

### Apakah prototype pollution hanya masalah JavaScript?

Prototype pollution sebagai mekanisme spesifik memang milik JavaScript, karena prototype chain adalah fitur bahasanya. Tapi pola dasarnya — deserialization tanpa validasi dan penulisan properti dinamis dari input tak terpercaya — ada di bahasa lain: Python dengan `setattr` dan unpickle, PHP dengan property injection, Java dengan deserialization gadget. Kalau tim Anda multibahasa, jangan anggap ini isu yang cuma perlu dipikir tim frontend.

### Apakah `JSON.parse` sudah aman dari prototype pollution?

Ya, untuk tahap parsingnya — `JSON.parse('{"__proto__":{"x":1}}')` membuat `__proto__` sebagai own property, bukan mengubah prototype. Yang berbahaya adalah langkah setelahnya: merge object hasil parse ke object lain, atau kode yang mengakses key dinamis dari input user. Sink-nya hampir selalu ada di code Anda, bukan di `JSON.parse`. Parser query string (`qs`) adalah pengecualian penting karena ia memang membangun nested object dari string.

### Kenapa `Object.create(null)` membantu mencegah prototype pollution?

Karena objek hasil `Object.create(null)` tidak punya prototype sama sekali. Tidak ada prototype berarti tidak ada rantai yang bisa ditumpangi: payload `__proto__` hanya jadi key biasa, dan penulisannya tidak merambat ke objek lain. Ini paling pas untuk objek yang memang hanya menampung data — map, lookup, hasil parse query, hasil validasi. Konsekuensinya: method bawaan seperti `hasOwnProperty` tidak tersedia, jadi pakai `Object.hasOwn(obj, key)` atau `Map`.

### Apakah prototype pollution bisa dicegah 100%?

Untuk permukaan yang Anda kendalikan: hampir, dan itu memang targetnya. Guard key di satu titik masuk, validasi skema whitelist, merge yang iterasi own key saja, dependency ter-patch, dan SAST menutup sebagian besar jalur. Yang tidak bisa Anda hilangkan sepenuhnya adalah dependency yang mengubah perilakunya, helper baru yang ditulis contributor, dan pola cek truthy pada flag yang diwarisi. Defense in depth di sini berfungsi seperti di kerentanan lain: kalau satu lapis bocor, lapis berikutnya menahan sebelum user ikut terdampak.

Dibuat oleh:

[Eduardus Defino Ananda Hutama](https://portfolio.edusoftcenter.com/contributors/eduardus-defino-ananda-hutama)