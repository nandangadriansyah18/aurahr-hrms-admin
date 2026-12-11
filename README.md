# AuraHR — Multi-Role Enterprise HRMS (Light Glassmorphism UI)

Proyek **Pemrograman Web 2** — Aplikasi *Human Resource Management System* (**HRMS**) bergaya **Modern Enterprise Light Glassmorphism** dengan arsitektur **3 Role Terintegrasi** (*Super Admin*, *HR Management*, dan *Portal Mandiri Karyawan / ESS*) serta penyimpanan **Hybrid Dual-Mode** (*MySQL + PHP REST API* di XAMPP lokal & *`localStorage` Persistence* otomatis di GitHub Pages).

## Tautan Proyek & Dokumentasi
- **Live Website Fullstack — PHP & MySQL (InfinityFree):** https://aurahr-hrms.wuaze.com
- **Live Website (GitHub Pages):** https://nandangadriansyah18.github.io/aurahr-hrms-admin/
- **Repository GitHub:** https://github.com/nandangadriansyah18/aurahr-hrms-admin
- **Dokumentasi Perancangan (ERD 9 Tabel, User Flow, & UI Architecture):** [`docs/perancangan.md`](./docs/perancangan.md)
- **Skema Database Relasional (MySQL / MariaDB):** [`database/aurahr_db.sql`](./database/aurahr_db.sql)
- **Figma Design System & Hi-Fi UI (Publik):** [Buka Project Figma AuraHR](https://www.figma.com/design/ngTkoDdRVBud5g1gNqT7WU/AuraHR---Multi-Role-HRMS-Admin-Panel?node-id=1-2)
- **Google Stitch Exploration:** [Buka Project Stitch](https://stitch.google.com/projects/9802515967131939644)

---

## Fitur Utama Lintas Role

### 1. Portal Login Multi-Role & Reset Sandi OTP WhatsApp (`index.html`)
- **Autentikasi RBAC Ketat:** Login menggunakan Email Kantor atau NIP dengan tab pemilih *Role* (*Super Admin*, *HR Management*, *Portal Karyawan*) dan pengalihan rute otomatis sesuai hak akses.
- **Lupa Kata Sandi 3 Tahap via WhatsApp (`wa.me`):** Pengguna mengajukan permintaan OTP 6 digit ke **Super Admin** → Super Admin menyetujui & mengirim kode resmi ke WhatsApp pemohon (atau menyalin langsung) → pengguna memverifikasi OTP dan menyimpan sandi baru yang tersinkron ke MySQL.
- **Edit Profil Mandiri & Foto Profil Lintas Role:** Setiap aktor (*Super Admin*, *HR Management*, & *Karyawan*) dapat mengklik *User Profile Pill* di kanan atas halaman mana pun untuk memperbarui nama, email login, nomor HP/WhatsApp, kata sandi pribadi, serta mengunggah/memotret **Foto Profil** (disimpan ke `uploads/profil/`) sesuai kewenangan masing-masing *role*.

### 2. HR Management Workspace (`dashboard.html`, `data-master.html`, `form.html`, `laporan.html`)
- **Dashboard Analitik SDM:**
  - 4 kartu KPI *real-time* (*Total Karyawan Aktif*, *Kehadiran Hari Ini*, *Pengajuan Cuti Pending*, & *Estimasi Payroll THP* dengan status *Cutoff*).
  - 2 grafik interaktif **Chart.js** (*Tren Kehadiran Aktual 7 Hari / 6 Bulan vs Target SLA 90%* langsung dari tabel `attendances` & *Distribusi Departemen*).
  - Tabel *Approval* Cuti & Log Presensi Harian dengan **Filter Periode & Tanggal** (*Hari Ini, Kemarin, 7 Hari, 30 Hari, Tanggal Pilihan*) serta pratinjau foto bukti *selfie* masuk/pulang.
  - Widget **Batas Cutoff Gaji** dinamis di sidebar dengan hitung mundur otomatis setiap tanggal 25.
- **Data Master Karyawan:** *Live search* instan (`Ctrl+K`), filter departemen & status kontrak, *pagination*, *Glass Detail Modal*, konfirmasi hapus, dan **Export CSV**.
- **Form Tambah / Edit Pegawai:** Validasi JavaScript *real-time*, generator NIP otomatis, kalkulasi langsung *Take Home Pay* (THP), serta pembuatan & sinkronisasi akun login ESS otomatis ke tabel `user_accounts`.
- **Laporan Kehadiran & Payroll:** Rekapitulasi konsolidasi per departemen & rincian slip per pegawai, filter periode/bulan/tanggal, **Export CSV**, blok pengesahan tanda tangan digital, dan cetak **A4 Landscape (`window.print()`)**.

### 3. Portal Mandiri Karyawan / ESS (`portal-karyawan.html`)
- **Presensi Pintar Enterprise:** Jam digital WIB *live*, *Shift Work Stopwatch*, validasi koordinat **GPS Geofencing** radius kantor pusat, serta verifikasi **Live Webcam Selfie** (dengan opsi unggah foto cadangan) yang disimpan sebagai file `.jpg` ke `uploads/presensi/`.
- **Pengumuman & Kalender Libur Resmi:** Banner jadwal libur nasional, cuti bersama, dan pengumuman perusahaan yang dapat disembunyikan/ditampilkan di bagian atas portal.
- **Manajemen Cuti & E-Slip Gaji Digital:** KPI sisa kuota cuti tahunan & kehadiran bulan berjalan, pengajuan cuti yang langsung masuk ke antrean HR, serta cetak *E-Slip Gaji Resmi*.

### 4. Super Admin Governance (`manajemen-role.html` & `dashboard.html`)
- **Pusat Persetujuan & Riwayat OTP WhatsApp:** Pemantauan permintaan reset kata sandi *real-time* dengan filter *dropdown* (`🔔 Terbaru` & `✅ Sudah Selesai`), tombol **Kirim ke WA** satu klik, dan **Kasih / Salin OTP**.
- **Manajemen Akun & Role (RBAC):** Daftar lengkap seluruh personel perusahaan beserta jabatan/divisi, filter *dropdown* per **Role** & **Status (`Aktif` / `Nonaktif`)** yang tersinkron dua arah dengan Data Master Karyawan, ubah *role* akses langsung, dan hapus akun.
- **Master Departemen & Kalender Hari Libur:** Tambah, edit (nama divisi, kepala divisi, kuota formasi, jabatan dasar, serta standar gaji & tunjangan), dan hapus aman divisi yang kosong, serta terbitkan pengumuman/hari libur resmi perusahaan ke seluruh portal.

---

## Struktur Direktori Proyek
```text
├── api/
│   ├── config.php              # Konfigurasi koneksi PDO MySQL (XAMPP: database aurahr_hrms)
│   └── sync.php                # REST API Endpoint (GET state penuh & POST mutasi CRUD + simpan foto .jpg)
├── database/
│   └── aurahr_db.sql           # Skema MySQL/MariaDB + Seed Data Relasional (9 Tabel ternormalisasi)
├── docs/
│   └── perancangan.md          # Dokumentasi Perancangan UI/UX, ERD 9 Tabel, User Flow, & Arsitektur Sistem
├── uploads/
│   └── presensi/               # Penyimpanan fisik foto bukti selfie Check-In & Check-Out (.jpg)
├── assets/
│   ├── css/
│   │   └── style.css           # Design Tokens (:root), Light Glassmorphism UI, Grid/Flexbox, @media print
│   ├── js/
│   │   ├── store.js            # Hybrid Data Store (Auto-sync PHP/MySQL + Fallback localStorage)
│   │   └── app.js              # Shared Shell (RBAC Guard, Cutoff Countdown, Notifikasi OTP/Cuti, Ctrl+K)
│   └── img/                    # Aset dokumentasi visual eksplorasi Google Stitch & Figma Hi-Fi
├── pages/
│   ├── dashboard.html          # Dashboard SDM (KPI, Kalender Libur, Chart.js, Approval Cuti, Log Presensi)
│   ├── data-master.html        # Direktori Karyawan (Search, Filter, Pagination, Detail Modal, Export CSV)
│   ├── form.html               # Form Tambah / Edit Karyawan + Validasi JS Real-Time + Sinkron Akun
│   ├── laporan.html            # Laporan Kehadiran & Payroll + Filter Periode + Export CSV + Cetak A4
│   ├── portal-karyawan.html    # Portal Mandiri Karyawan / ESS (GPS, Webcam Selfie, Cuti, E-Slip Gaji)
│   └── manajemen-role.html     # Governance Super Admin (Antrean OTP WA, RBACSeluruh Akun, Master Divisi)
├── layout.html                 # Kerangka Dasar Master Layout Responsif & Spesimen Komponen UI
└── index.html                  # Halaman Utama: Portal Login Multi-Role & Reset Sandi OTP WhatsApp
```

---

## Akun Demo Multi-Role
| Role | Nama Pengguna | Email Login | NIP | Password |
| :--- | :--- | :--- | :--- | :--- |
| **Super Admin** | Arya Pratama, S.Kom | `arya.pratama@aurahr.id` | `AUR-0001` | `password123` |
| **HR Management** | Siti Rahmawati, S.Psi | `siti.rahma@aurahr.id` | `AUR-0021` | `password123` |
| **Karyawan (ESS)** | Budi Santoso, S.T. | `budi.santoso@aurahr.id` | `AUR-0108` | `password123` |

*(Seluruh 11 karyawan aktif terdaftar lainnya juga dapat login ke Portal Karyawan menggunakan email/NIP masing-masing dengan kata sandi default `password123`).*

---

## Panduan Cara Menjalankan

### Opsi A — Mode Full-Stack Lokal dengan XAMPP (Direkomendasikan untuk Demo Kelas)
1. Pastikan folder proyek berada di `C:\xampp\htdocs\aurahr` dan jalankan modul **Apache** serta **MySQL** pada XAMPP Control Panel.
2. Buka **phpMyAdmin** (`http://localhost/phpmyadmin`), lalu **Import** file [`database/aurahr_db.sql`](./database/aurahr_db.sql) *(otomatis membuat database `aurahr_hrms` beserta 9 tabel dan seed data bersih)*.
3. Akses aplikasi melalui browser di **`http://localhost/aurahr/`**. Seluruh transaksi CRUD pegawai, presensi foto webcam, pengajuan cuti, hari libur, akun RBAC, dan OTP WhatsApp langsung tersimpan ke database MySQL secara *real-time*.

### Opsi B — Mode Statis / GitHub Pages (Tanpa Server Back-End)
- Buka langsung tautan GitHub Pages atau jalankan server statis lokal. Modul `AuraStore` (`assets/js/store.js`) otomatis mendeteksi ketiadaan endpoint PHP dan beralih menggunakan penyimpanan **`localStorage`** browser tanpa error.
