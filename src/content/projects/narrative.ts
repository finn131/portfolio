// Case-study narrative, written from the four repositories themselves.
//
// Every claim here is traceable to a README, an architecture note, a migration, or a commit in
// the project's own repo. Where a repo has no supporting evidence for a section, the slot is
// left out on purpose and the section stays omitted from the page (PRD 12, roadmap 2.4):
// - atlas-homeserver has no benchmark or uptime numbers, so it has no "results" chapter.
// - cybercode's own README states it is "Phase 0 (fork + rebrand) only", and its results
//   chapter says exactly that rather than claiming more.
//
// Both locales are authored, not machine-translated, and marked verified. Multi-paragraph
// values are separated by a blank line; NarrativeBlock renders them with whitespace-pre-line.

import type { L10n } from "@/types/content";
import type { ProjectSlug } from "./index";

export type NarrativeSection =
  | "problem"
  | "architecture"
  | "development"
  | "challenges"
  | "results";

type Narrative = Partial<Record<NarrativeSection, L10n<string>>>;

const narratives: Partial<Record<ProjectSlug, Narrative>> = {
  "atlas-homeserver": {
    problem: {
      en: {
        status: "verified",
        value:
          "A home server usually stops at a web page. I wanted something closer to a small enterprise stack: web, storage, monitoring, remote access and hardening in one Debian 13 machine, light enough to run inside VirtualBox.\n\nThe point was to learn how the pieces fit together, not to run a single service.",
      },
      id: {
        status: "verified",
        value:
          "Server rumahan biasanya berhenti di halaman web. Saya ingin sesuatu yang lebih dekat ke stack enterprise kecil: web, penyimpanan, monitoring, akses jarak jauh, dan hardening dalam satu mesin Debian 13, cukup ringan untuk berjalan di VirtualBox.\n\nTujuannya memahami bagaimana potongan-potongannya menyatu, bukan menjalankan satu layanan saja.",
      },
    },
    architecture: {
      en: {
        status: "verified",
        value:
          "NGINX serves the landing page and acts as reverse proxy for the services behind it. Storage is a dedicated disk mounted at /srv/storage, separate from the OS, shared through File Browser and Samba. Metrics flow from Node Exporter and the NGINX exporter into Prometheus, then Grafana. Tailscale provides remote access without opening ports, and nftables, Fail2Ban and key-only SSH close the rest.\n\nOn top of that sits a Security Observatory: journald and NGINX logs feed a Python collector into a SQLite database in WAL mode, a rule-based detector scores events, and a notifier sends alerts through ntfy. Every part runs as a native systemd service, with no containers.",
      },
      id: {
        status: "verified",
        value:
          "NGINX melayani halaman landing dan menjadi reverse proxy untuk layanan di belakangnya. Penyimpanan memakai disk terpisah yang di-mount di /srv/storage, terpisah dari OS, dibagikan lewat File Browser dan Samba. Metrik dari Node Exporter dan eksporter NGINX masuk ke Prometheus, lalu Grafana. Tailscale memberi akses jarak jauh tanpa membuka port, sementara nftables, Fail2Ban, dan SSH berbasis kunci menutup sisanya.\n\nDi atasnya ada Security Observatory: log journald dan NGINX masuk ke collector Python, tersimpan di SQLite mode WAL, detector berbasis aturan memberi skor pada event, dan notifier mengirim alert lewat ntfy. Semuanya berjalan sebagai layanan systemd native, tanpa container.",
      },
    },
    development: {
      en: {
        status: "verified",
        value:
          "Built in a documented sequence: Debian install, static networking, NGINX, reverse proxy, storage, File Browser, Samba, Prometheus, Grafana, Node Exporter, Tailscale, hardening, HTTPS, status page, then the Security Observatory in three stages — collection and detection, API and dashboards, alerting.\n\nThe repository keeps the plan and the architecture notes next to the code, so the build order is part of the project.",
      },
      id: {
        status: "verified",
        value:
          "Dibangun dalam urutan yang terdokumentasi: instalasi Debian, jaringan statis, NGINX, reverse proxy, penyimpanan, File Browser, Samba, Prometheus, Grafana, Node Exporter, Tailscale, hardening, HTTPS, halaman status, lalu Security Observatory dalam tiga tahap — koleksi dan deteksi, API dan dashboard, alerting.\n\nRepositori menyimpan rencana dan catatan arsitektur berdampingan dengan kode, jadi urutan pembangunannya adalah bagian dari proyek.",
      },
    },
    challenges: {
      en: {
        status: "verified",
        value:
          "Two decisions shaped the build. The status page needed uptime history, so it stores checks in SQLite at /opt/atlas/status.db rather than keeping them in memory.\n\nAnd the Security Observatory is deliberately container-free: everything is native systemd, with a collector that stays around 23 MB of RAM against a target under 50 MB. Alerting deduplicates with a cooldown so the same event does not page twice.",
      },
      id: {
        status: "verified",
        value:
          "Dua keputusan membentuk pembangunannya. Halaman status membutuhkan riwayat uptime, jadi pengecekan disimpan di SQLite di /opt/atlas/status.db, bukan di memori.\n\nSecurity Observatory sengaja tanpa container: semuanya systemd native, dengan collector sekitar 23 MB RAM dari target di bawah 50 MB. Alerting memakai cooldown untuk deduplikasi supaya event yang sama tidak mengirim notifikasi dua kali.",
      },
    },
    // No "results" slot: the repository contains no benchmark, uptime figure, or outcome that
    // could be claimed without inventing one. The chapter is omitted rather than padded.
  },

  heavydesk: {
    problem: {
      en: {
        status: "verified",
        value:
          "Heavy equipment rental needs a service record per unit that works from the field: a QR code on the machine, a log of hour meter readings, costs, and a daily reminder when a service is due.\n\nIt is a B2B, multi-tenant tool, mobile-first.",
      },
      id: {
        status: "verified",
        value:
          "Rental alat berat membutuhkan catatan servis per unit yang bisa dipakai di lapangan: kode QR di mesin, log pembacaan hour meter, biaya, dan pengingat harian saat servis jatuh tempo.\n\nIni alat B2B multi-tenant, mobile-first.",
      },
    },
    architecture: {
      en: {
        status: "verified",
        value:
          "Next.js 16 with the App Router, TypeScript and Tailwind 4 on Vercel. Supabase provides Postgres with row-level security for per-organisation isolation, Auth, and Storage for photos.\n\nQR codes are generated with qrcode and scanned with html5-qrcode. A Vercel Cron job hits /api/cron/due daily, guarded by a bearer secret, and scans assets whose next due date falls inside a seven-day window. Each asset exports its maintenance history as CSV.",
      },
      id: {
        status: "verified",
        value:
          "Next.js 16 dengan App Router, TypeScript, dan Tailwind 4 di Vercel. Supabase menyediakan Postgres dengan row-level security untuk isolasi per organisasi, Auth, dan Storage untuk foto.\n\nKode QR dibuat dengan qrcode dan dipindai dengan html5-qrcode. Cron Vercel memanggil /api/cron/due setiap hari, dijaga bearer secret, dan memeriksa aset yang tanggal jatuh temponya masuk dalam jendela tujuh hari. Setiap aset mengekspor riwayat perawatannya sebagai CSV.",
      },
    },
    development: {
      en: {
        status: "verified",
        value:
          "Five milestones: setup with auth, schema and RLS; asset CRUD with QR generation and camera scan plus manual fallback; maintenance logs with photos, hour-meter validation and automatic next-due dates; dashboard tabs with cost totals and the cron-driven notifications; and finally CSV export, deployment, and a security pass.",
      },
      id: {
        status: "verified",
        value:
          "Lima milestone: setup dengan auth, schema, dan RLS; CRUD aset dengan pembuatan QR dan pemindaian kamera plus fallback manual; log perawatan dengan foto, validasi hour meter, dan tanggal jatuh tempo otomatis; tab dashboard dengan total biaya dan notifikasi lewat cron; terakhir ekspor CSV, deployment, dan putaran keamanan.",
      },
    },
    challenges: {
      en: {
        status: "verified",
        value:
          "Three things needed care. The cron has to be idempotent: no duplicate notification for the same organisation and message on the same day.\n\nThe CSV export neutralises any cell starting with =, +, - or @ so a spreadsheet cannot execute it. And an admin must not be able to demote themselves out of the last admin role, which is enforced in the database with a trigger.",
      },
      id: {
        status: "verified",
        value:
          "Tiga hal perlu perhatian. Cron harus idempotent: tidak ada notifikasi ganda untuk organisasi dan pesan yang sama di hari yang sama.\n\nEkspor CSV menetralkan sel yang diawali =, +, - atau @ supaya spreadsheet tidak mengeksekusinya. Dan admin tidak boleh menurunkan dirinya sendiri dari peran admin terakhir, yang ditegakkan di database lewat trigger.",
      },
    },
    results: {
      en: {
        status: "verified",
        value:
          "Running live at heavydesk.vercel.app with a demo account for review. The cron was verified against the live deployment — two notifications inserted on the first run, zero on the second — and the CSV export was downloaded and checked.\n\nThe repository also documents a security pass covering the CSV injection guard and the admin lockout trigger.",
      },
      id: {
        status: "verified",
        value:
          "Berjalan live di heavydesk.vercel.app dengan akun demo untuk peninjauan. Cron diverifikasi pada deployment live — dua notifikasi masuk di run pertama, nol di run kedua — dan ekspor CSV diunduh lalu diperiksa.\n\nRepositori juga mendokumentasikan putaran keamanan yang mencakup penjaga injeksi CSV dan trigger penguncian admin.",
      },
    },
  },

  "labkeu-pentest": {
    problem: {
      en: {
        status: "verified",
        value:
          "The goal was to document common vulnerability classes end to end, OWASP-aligned, with evidence that can be reproduced.\n\nTesting was authorised against a personal VirtualBox lab that is intentionally vulnerable. Nothing here is meant for targets outside that lab; the repository is a training and defence reference.",
      },
      id: {
        status: "verified",
        value:
          "Tujuannya mendokumentasikan kelas kerentanan umum dari awal sampai akhir, selaras OWASP, dengan bukti yang bisa direproduksi.\n\nPengujian dilakukan atas izin pada lab VirtualBox pribadi yang sengaja dibuat rentan. Tidak ada yang ditujukan untuk target di luar lab; repositori ini referensi latihan dan pertahanan.",
      },
    },
    architecture: {
      en: {
        status: "verified",
        value:
          "The same VM was tested on two networks: a host-only network and a bridged network.\n\nDiscovery used nmap for service fingerprinting, curl and Python for manual proof of concept, gobuster and ffuf for routing fuzzing, and paramiko for a slow SSH brute that respects sshd's throttle. Every step kept the raw response as evidence.",
      },
      id: {
        status: "verified",
        value:
          "VM yang sama diuji di dua jaringan: host-only dan bridge.\n\nDiscovery memakai nmap untuk fingerprint layanan, curl dan Python untuk proof of concept manual, gobuster dan ffuf untuk fuzzing routing, serta paramiko untuk brute SSH pelan yang menghormati throttle sshd. Setiap langkah menyimpan respons mentah sebagai bukti.",
      },
    },
    development: {
      en: {
        status: "verified",
        value:
          "The first test on 56.105 reached SSH root and found the web side dead behind a MySQL misconfiguration, which turned into source and credential intel.\n\nThe full test on 1.70 produced the live web chain: six or more findings with proof of concept, severity, and remediation priorities.",
      },
      id: {
        status: "verified",
        value:
          "Pengujian pertama di 56.105 mencapai SSH root dan menemukan sisi web mati di balik miskonfigurasi MySQL, yang berubah menjadi intel source dan kredensial.\n\nPengujian penuh di 1.70 menghasilkan rantai web yang hidup: enam atau lebih temuan dengan proof of concept, severity, dan prioritas remediasi.",
      },
    },
    challenges: {
      en: {
        status: "verified",
        value:
          "The findings are the challenge. SQL injection in the login bypassed authentication and extracted the users table, with plaintext passwords. An IDOR exposed financial data across companies. Search reflected input unescaped. An insecure upload allowed arbitrary files on the app origin, a stored-XSS vector.\n\nSessions could be fixated and were not destroyed on logout, with a hardcoded secret. SSH root kept weak credentials. Error pages leaked raw database errors, stack traces and missing security headers.",
      },
      id: {
        status: "verified",
        value:
          "Temuannya sendiri adalah tantangannya. SQL injection di login melewati autentikasi dan mengekstrak tabel users, dengan password plaintext. IDOR membuka data keuangan lintas perusahaan. Fitur pencarian memantulkan input tanpa escaping. Upload yang tidak aman memungkinkan file sembarang di origin aplikasi, vektor stored XSS.\n\nSesi bisa difiksasi dan tidak dihancurkan saat logout, dengan secret hardcoded. SSH root memakai kredensial lemah. Halaman error membocorkan error database mentah, stack trace, dan header keamanan yang hilang.",
      },
    },
    results: {
      en: {
        status: "verified",
        value:
          "Six or more findings, each with a severity and a remediation priority, and the raw proof kept in evidence-1.70/ — HTML responses, cookie jars and fuzz results — so any finding can be re-run rather than taken on trust.",
      },
      id: {
        status: "verified",
        value:
          "Enam atau lebih temuan, masing-masing dengan severity dan prioritas remediasi, dan bukti mentah disimpan di evidence-1.70/ — respons HTML, cookie jar, dan hasil fuzz — sehingga temuan bisa dijalankan ulang, bukan sekadar dipercaya.",
      },
    },
  },

  cybercode: {
    problem: {
      en: {
        status: "verified",
        value:
          "OpenCode is a general-purpose coding agent. Cybercode forks it toward a security specialisation: multi-agent coordination, sandboxed offensive tooling, and engagements with an explicit scope.\n\nUpstream features are never presented as own work.",
      },
      id: {
        status: "verified",
        value:
          "OpenCode adalah coding agent serbaguna. Cybercode memfork-nya ke arah spesialisasi keamanan: koordinasi multi-agent, tooling offensive yang di-sandbox, dan engagement dengan scope eksplisit.\n\nFitur upstream tidak pernah disajikan sebagai karya sendiri.",
      },
    },
    architecture: {
      en: {
        status: "verified",
        value:
          "A fork of anomalyco/opencode under MIT. The CLI is renamed to cybercode and state moves to ~/.config/cybercode; the upstream cloud and SST infrastructure is removed, so everything runs locally.\n\nOn top of the upstream runtime, my commits add an agent graph with lifecycle tools and cost accounting, an agent mailbox with a halt flag and per-node pause and resume, an exec command as a headless session surface, and a container sandbox for the bash tool.",
      },
      id: {
        status: "verified",
        value:
          "Fork dari anomalyco/opencode di bawah MIT. CLI diganti nama menjadi cybercode dan state pindah ke ~/.config/cybercode; infrastruktur cloud dan SST upstream dihapus, jadi semuanya berjalan lokal.\n\nDi atas runtime upstream, commit saya menambahkan agent graph dengan lifecycle tools dan cost accounting, agent mailbox dengan halt flag serta pause/resume per node, perintah exec sebagai permukaan sesi headless, dan container sandbox untuk tool bash.",
      },
    },
    development: {
      en: {
        status: "verified",
        value:
          "Eighteen commits authored between 30 September and 9 October 2026, grouped by theme: rename and cloud removal, agent graph and lifecycle, mailbox and halt, the exec command, the container sandbox, wall-clock deadlines, and provider and resolver fixes.",
      },
      id: {
        status: "verified",
        value:
          "Delapan belas commit yang saya tulis antara 30 September dan 9 Oktober 2026, dikelompokkan per tema: rename dan penghapusan cloud, agent graph dan lifecycle, mailbox dan halt, perintah exec, container sandbox, deadline wall-clock, serta perbaikan provider dan resolver.",
      },
    },
    challenges: {
      en: {
        status: "verified",
        value:
          "Most of the work was making failure honest. A dead run must never report as a clean finish. The exec command needs a wall-clock deadline. A run is not idle until the drain has started. V1 detection must not silently disable the sandbox.\n\nPlugin boundaries were reviewed before defining the plugin contract, and primary agent identity is reserved for built-in plugins.",
      },
      id: {
        status: "verified",
        value:
          "Sebagian besar pekerjaannya membuat kegagalan tetap jujur. Run yang mati tidak boleh dilaporkan sebagai selesai bersih. Perintah exec harus punya deadline wall-clock. Sebuah run belum idle sampai drain dimulai. Deteksi V1 tidak boleh diam-diam mematikan sandbox.\n\nBatas plugin ditinjau sebelum kontrak plugin didefinisikan, dan identitas agent utama direservasi untuk plugin bawaan.",
      },
    },
    results: {
      en: {
        status: "verified",
        value:
          "Status is Phase 0: fork and rebrand only. The agent graph, sandbox runtime and cyber tooling land in later phases.\n\nThe attribution record lists all eighteen authored commits so the boundary between upstream and own work stays checkable.",
      },
      id: {
        status: "verified",
        value:
          "Statusnya Phase 0: fork dan rebrand saja. Agent graph, sandbox runtime, dan cyber tooling menyusul di fase berikutnya.\n\nCatatan atribusi mencantumkan kedelapan belas commit yang saya tulis supaya batas antara upstream dan karya sendiri tetap bisa diperiksa.",
      },
    },
  },
};

export function narrativeFor(slug: ProjectSlug): Narrative {
  return narratives[slug] ?? {};
}
