# Product Requirements Document (PRD)

## Digital Warranty & Electronics Vault

| Atribut | Detail |
| :--- | :--- |
| **Nama Produk** | Digital Warranty & Electronics Vault *(nama sementara)* |
| **Versi Dokumen** | 1.3 (MVP - Decoupled Architecture, MongoDB + Better Auth) |
| **Status** | Draft |
| **Platform** | Web App (Responsive Desktop & Mobile) |
| **Tech Stack Utama** | React.js (Vite), Express.js, TypeScript, Tailwind CSS, `shadcn/ui`, **MongoDB (Mongoose)**, **Better Auth** |

---

## 1. Latar Belakang & Tujuan

### Masalah

* Struk pembelian fisik (terutama kertas termal) mudah pudar, hilang, atau rusak sebelum masa garansi berakhir.
* Pengguna sering lupa kapan masa garansi suatu barang elektronik habis atau di mana kartu garansi disimpan.
* Sulit melacak total nilai aset elektronik, nomor seri, dan riwayat servis ketika terjadi kerusakan.

### Tujuan Produk

Menyediakan brankas digital terpusat bagi pengguna untuk mencatat data alat elektronik, menyimpan foto produk dan bukti pembelian/garansi secara aman, serta mendapatkan peringatan otomatis sebelum masa garansi kedaluwarsa.

---

## 2. Target Pengguna

* **Individu / Rumah Tangga:** Ingin menyimpan arsip struk dan garansi untuk perangkat pribadi (laptop, smartphone, kulkas, AC, TV, dll.).
* **Freelancer / Pekerja Kreatif:** Ingin mencatat inventaris alat kerja beserta nomor seri dan nilai asetnya.

---

## 3. Ruang Lingkup (Scope)

### Termasuk dalam MVP (In-Scope)

* Autentikasi pengguna berbasis **Better Auth** (Email & Password, sesi berbasis cookie aman, siap diperluas ke OAuth Google/GitHub).
* CRUD data aset elektronik.
* Unggah multi-file (foto produk, struk pembelian, kartu garansi dalam format gambar/PDF).
* Kalkulasi otomatis tanggal berakhir dan status garansi.
* Pencarian, filter, dan pengurutan data.
* Dashboard ringkasan aset dan status garansi.
* Riwayat servis/klaim garansi dasar.
* Notifikasi email pengingat otomatis H-30 dan H-7 sebelum garansi habis.

### Di Luar MVP (Out-of-Scope / Fase Berikutnya)

* Ekstraksi teks otomatis dari foto struk (*OCR*).
* Aplikasi mobile native (iOS/Android).
* Fitur berbagi aset antar anggota keluarga (*shared vault*).
* Notifikasi via WhatsApp atau Push Notification.

---

## 4. Kebutuhan Fungsional (Functional Requirements)

### FR-01: Autentikasi & Manajemen Akun (Better Auth)

* Pengguna dapat mendaftar (`signUp.email`), masuk (`signIn.email`), dan keluar (`signOut`) menggunakan email dan password melalui **Better Auth**.
* Manajemen sesi, *hashing* password, dan keamanan *HTTP-Only cookie* ditangani otomatis oleh Better Auth dengan adapter MongoDB.
* Setiap request ke endpoint API terproteksi divalidasi menggunakan `auth.api.getSession()`.
* Setiap pengguna hanya dapat melihat, menambah, mengubah, dan menghapus data miliknya sendiri (`userId` diambil dari sesi Better Auth).

### FR-02: Manajemen Aset Elektronik (CRUD)

* Pengguna dapat menambahkan barang baru dengan atribut:
  * **Wajib:** Nama barang, kategori, tanggal beli, durasi garansi (dalam bulan).
  * **Opsional:** Merek, nomor model, nomor seri (SN), harga beli, nama toko/e-commerce, lokasi penyimpanan, catatan tambahan.
* Sistem menghitung `warrantyExpiryDate` secara otomatis dari `purchaseDate + warrantyDurationMonths` (melalui *Mongoose pre-save hook* atau di service layer).
* Pengguna dapat mengedit dan menghapus data barang (penghapusan barang otomatis menghapus file lampiran terkait di storage).

### FR-03: Manajemen Lampiran (Foto & Dokumen)

* Satu barang dapat memiliki lebih dari satu lampiran yang dikategorikan sebagai:
  * Foto Produk (`product_photo`)
  * Struk/Nota Pembelian (`receipt`)
  * Kartu Garansi (`warranty_card`)
  * Lainnya (`other`)
* Format yang didukung: JPG, PNG, WebP, dan PDF (batas ukuran maksimal 5 MB per file).
* Gambar dikompresi di sisi klien (*client-side*) menggunakan `browser-image-compression` sebelum diunggah ke Express API.
* Halaman detail barang menyediakan *lightbox/zoom* untuk membaca teks kecil pada struk serta tombol unduh file.

### FR-04: Pelacakan Status Garansi

Sistem menampilkan badge status secara dinamis berdasarkan sisa hari garansi:

* **Aktif:** Sisa masa garansi lebih dari 30 hari.
* **Hampir Habis:** Sisa masa garansi 1 hingga 30 hari.
* **Kedaluwarsa:** Tanggal berakhir sudah lewat.

### FR-05: Dashboard Ringkasan

* Menampilkan kartu metrik: **Total Aset**, **Total Nilai Pembelian**, **Garansi Aktif**, dan **Hampir Habis** (menggunakan *MongoDB Aggregation Pipeline*).
* Menampilkan daftar barang yang masa garansinya akan segera berakhir dan barang yang baru ditambahkan.

### FR-06: Pencarian & Filter

* Pencarian *real-time* berdasarkan nama barang, merek, model, atau nomor seri (memanfaatkan *Regex* atau *Text Index* MongoDB).
* Filter berdasarkan kategori barang dan status garansi.

### FR-07: Riwayat Servis & Klaim

* Di halaman detail barang, pengguna dapat mencatat log perbaikan berisi: tanggal servis, deskripsi masalah/perbaikan, biaya, dan nama tempat servis.

### FR-08: Pengingat Otomatis (Notifikasi)

* *Cron job* di backend (`node-cron`) berjalan setiap pagi untuk mengecek `warrantyExpiryDate` dan mengirim email pengingat pada **H-30** dan **H-7** sebelum masa garansi berakhir.

---

## 5. Kebutuhan Non-Fungsional (Non-Functional Requirements)

| Kategori | Spesifikasi |
| :--- | :--- |
| **Performa** | Waktu muat halaman utama kurang dari 2 detik; gambar dikompresi di sisi klien agar ukuran ideal di bawah 1 MB. |
| **Keamanan** | Autentikasi & sesi dikelola oleh Better Auth (HTTP-Only cookies, proteksi CSRF bawaan, password hashing aman), `cors` dengan `credentials: true` dibatasi ke origin frontend, validasi MIME type di Multer, serta isolasi data per `userId`. |
| **Responsivitas** | Antarmuka nyaman digunakan di layar desktop maupun mobile (penting untuk langsung memotret struk dari ponsel). |
| **Validasi** | Menggunakan **Zod** secara konsisten di frontend (React Hook Form) dan backend (Express middleware), diperkuat skema Mongoose. |

---

## 6. Arsitektur Teknis

| Lapisan | Teknologi | Peran |
| :--- | :--- | :--- |
| **Frontend** | React.js (Vite) + TypeScript | Single Page Application (SPA) |
| **Styling & UI** | Tailwind CSS + `shadcn/ui` | Komponen modern (Dialog, Table, Card, Form, Badge) |
| **State & Fetching** | TanStack Query + Axios (`withCredentials: true`) | Caching data, loading state, dan request ke API |
| **Routing & Form** | React Router DOM + React Hook Form + Zod | Navigasi halaman & validasi form |
| **Auth Client** | **`better-auth/react` (`createAuthClient`)** | Login, register, logout, dan hook `useSession()` |
| **Backend** | Express.js + TypeScript | REST API server |
| **Auth Server** | **Better Auth (`better-auth` + MongoDB adapter)** | Handler `/api/auth/*`, manajemen sesi, user, & account |
| **Database & ODM** | **MongoDB (Atlas / Lokal) + Mongoose** | Penyimpanan data NoSQL berbasis dokumen |
| **File Upload** | Multer -> Cloud Storage (Cloudinary / S3 / Supabase Storage / Lokal) | Menangani upload foto produk, struk, dan PDF |
| **Scheduler & Email** | `node-cron` + Resend / Nodemailer | Pengecekan otomatis garansi H-30 & H-7 |

---

## 7. Struktur Database (NoSQL / MongoDB)

### Collection yang Dikelola Otomatis oleh Better Auth

Better Auth menggunakan adapter MongoDB untuk membuat dan mengelola collection autentikasi secara otomatis:

* **`user`**: `id`, `name`, `email`, `emailVerified`, `image`, `createdAt`, `updatedAt`
* **`session`**: `id`, `userId`, `token`, `expiresAt`, `ipAddress`, `userAgent`, `createdAt`, `updatedAt`
* **`account`**: `id`, `userId`, `accountId`, `providerId`, `password` (ter-hash), token OAuth (jika nanti diaktifkan)
* **`verification`**: `id`, `identifier`, `value`, `expiresAt`

> *Catatan:* Kamu tidak perlu lagi membuat `user.model.ts` manual kecuali ingin melakukan query tambahan ke collection `user` milik Better Auth.

### Collection Aplikasi: `electronics`

* `_id` (`ObjectId`, Primary Key)
* `userId` (`String` atau `ObjectId`, mengacu ke `user.id` dari Better Auth, required, indexed)
* `name` (`String`, required)
* `category` (`String`, required, indexed)
* `brand` (`String`, optional)
* `modelNumber` (`String`, optional)
* `serialNumber` (`String`, optional)
* `purchaseDate` (`Date`, required)
* `purchasePrice` (`Number`, optional)
* `warrantyDurationMonths` (`Number`, required)
* `warrantyExpiryDate` (`Date`, required, indexed)
* `storeName` (`String`, optional)
* `location` (`String`, optional)
* `notes` (`String`, optional)
* `attachments` (`Array of Sub-documents`):
  * `_id` (`ObjectId`)
  * `fileType` (`String`, enum: `'product_photo'`, `'receipt'`, `'warranty_card'`, `'other'`)
  * `fileUrl` (`String`, required)
  * `uploadedAt` (`Date`, default: `Date.now`)
* `serviceLogs` (`Array of Sub-documents`):
  * `_id` (`ObjectId`)
  * `serviceDate` (`Date`, required)
  * `description` (`String`, required)
  * `cost` (`Number`, optional)
  * `serviceCenter` (`String`, optional)
* `createdAt` (`Date`, timestamps)
* `updatedAt` (`Date`, timestamps)

---

## 8. Rancangan Endpoint REST API (Express.js)

### Auth (`/api/auth/*` — Ditangani oleh Better Auth `toNodeHandler(auth)`)

Seluruh endpoint autentikasi otomatis tersedia tanpa perlu menulis controller manual:

* `POST /api/auth/sign-up/email` — Daftar akun baru
* `POST /api/auth/sign-in/email` — Login & buat sesi cookie
* `POST /api/auth/sign-out` — Logout & hapus sesi
* `GET /api/auth/get-session` — Ambil sesi dan profil user yang sedang login

> *Catatan Express:* Pasang `app.all('/api/auth/*splat', toNodeHandler(auth))` (Express 5) atau `app.all('/api/auth/*', toNodeHandler(auth))` (Express 4) **sebelum** `express.json()` agar body request Better Auth tidak rusak.

### Electronics (`/api/electronics` — Dilindungi `auth.middleware.ts`)

* `GET /api/electronics` — Ambil daftar barang (query `?search=&category=&status=active|expiring|expired`)
* `GET /api/electronics/summary` — Statistik dashboard
* `GET /api/electronics/:id` — Detail 1 barang beserta lampiran & riwayat servis
* `POST /api/electronics` — Tambah barang baru (otomatis menghitung `warrantyExpiryDate`)
* `PATCH /api/electronics/:id` — Edit data barang
* `DELETE /api/electronics/:id` — Hapus barang beserta file lampiran di storage

### Attachments (`/api/electronics/:id/attachments`)

* `POST /api/electronics/:id/attachments` — Upload multi-file (`multipart/form-data`) dengan field `fileType`
* `DELETE /api/electronics/:id/attachments/:attachmentId` — Hapus 1 lampiran tertentu

### Service Logs (`/api/electronics/:id/services`)

* `POST /api/electronics/:id/services` — Tambah catatan riwayat servis/klaim
* `DELETE /api/electronics/:id/services/:serviceId` — Hapus catatan servis

---

## 9. Struktur Folder Proyek

```text
electronics-vault/
├── client/                          # Frontend (React + Vite + TS)
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/                  # Komponen dari shadcn/ui
│   │   │   ├── electronics/         # Card barang, Form tambah/edit, Lightbox struk
│   │   │   └── layout/              # Sidebar, Navbar, ProtectedRoute
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Dashboard.tsx        # Ringkasan aset & garansi hampir habis
│   │   │   ├── ElectronicsList.tsx  # Tabel/Grid + pencarian & filter
│   │   │   └── ElectronicDetail.tsx # Detail, galeri foto, log servis
│   │   ├── hooks/                   # Custom hooks (useElectronics)
│   │   ├── lib/
│   │   │   ├── auth-client.ts       # Konfigurasi createAuthClient() Better Auth
│   │   │   ├── api.ts               # Konfigurasi Axios (withCredentials: true)
│   │   │   └── utils.ts             # Helper format tanggal/rupiah & cn()
│   │   ├── types/                   # Interface TypeScript
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env                         # VITE_API_URL
│   ├── .env.example
│   ├── tailwind.config.js
│   └── package.json
│
└── server/                          # Backend (Express + TS)
    ├── src/
    │   ├── config/
    │   │   ├── db.ts                # Koneksi MongoDB (Mongoose & MongoClient)
    │   │   ├── auth.ts              # Konfigurasi Better Auth (mongodbAdapter)
    │   │   └── storage.ts           # Konfigurasi Cloudinary / S3 / Lokal
    │   ├── models/
    │   │   └── electronic.model.ts  # Mongoose Schema (attachments & serviceLogs)
    │   ├── middlewares/
    │   │   ├── auth.middleware.ts   # Validasi sesi via auth.api.getSession()
    │   │   ├── upload.middleware.ts # Validasi tipe & ukuran file (max 5MB)
    │   │   └── error.middleware.ts
    │   ├── modules/
    │   │   ├── electronics/         # routes, controller, service
    │   │   ├── attachments/         # routes, controller, service
    │   │   └── services/            # riwayat servis/klaim
    │   ├── jobs/
    │   │   └── warrantyCron.ts      # Cron job cek H-30 & H-7 setiap pagi
    │   ├── utils/                   # Helper hitung tanggal kedaluwarsa & email
    │   └── server.ts                # Entry point Express
    ├── .env                         # MONGODB_URI, BETTER_AUTH_SECRET, BETTER_AUTH_URL, dll.
    ├── .env.example
    ├── tsconfig.json
    └── package.json
```

---

## 10. Environment Variables (`server/.env` & `client/.env`)

### Backend (`server/.env`)

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Database
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/electronics_vault?retryWrites=true&w=majority

# Better Auth
BETTER_AUTH_SECRET=ganti_dengan_string_acak_minimal_32_karakter
BETTER_AUTH_URL=http://localhost:5000

# Cloud Storage (contoh jika pakai Cloudinary)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email Notifikasi (contoh jika pakai Resend)
RESEND_API_KEY=re_xxxxxxxxx
EMAIL_FROM=noreply@yourdomain.com
```

### Frontend (`client/.env`)

```env
VITE_API_URL=http://localhost:5000
```

---

## 11. User Stories Utama

1. *Sebagai pengguna*, saya ingin mengunggah foto struk dan kartu garansi saat mencatat pembelian baru, sehingga saya tidak perlu menyimpan kertas fisiknya lagi.
2. *Sebagai pengguna*, saya ingin melihat barang mana saja yang garansinya akan habis dalam 30 hari ke depan, sehingga saya bisa segera mengajukan klaim jika ada kendala.
3. *Sebagai pengguna*, saya ingin mencari barang berdasarkan nomor seri atau merek, sehingga saya bisa cepat menemukan bukti pembelian saat diperlukan di pusat servis.
4. *Sebagai pengguna*, saya ingin mencatat riwayat perbaikan suatu alat, sehingga saya tahu berapa total biaya yang sudah dikeluarkan dan kapan terakhir diperbaiki.

---

## 12. Metrik Keberhasilan (Success Metrics)

* Pengguna dapat menyelesaikan pencatatan 1 barang baru beserta unggah foto struk dalam waktu kurang dari 2 menit.
* 100% file lampiran berhasil diunggah, ditampilkan dengan jelas saat di-zoom, dan terhapus bersih ketika aset dihapus.
* Notifikasi email H-30 dan H-7 terkirim tepat waktu tanpa duplikasi.

---

## 13. Roadmap Pengembangan

1. **Fase 1 (Pondasi):** Setup monorepo (`client` & `server`), konfigurasi koneksi **MongoDB + Mongoose**, serta integrasi **Better Auth** (server & client).
2. **Fase 2 (Fitur Inti):** CRUD `electronics`, integrasi Multer & upload multi-file ke storage, serta kompresi gambar di frontend.
3. **Fase 3 (UI/UX & Pelacakan):** Dashboard ringkasan dengan `shadcn/ui`, pencarian/filter, galeri *lightbox*, dan log riwayat servis.
4. **Fase 4 (Otomatisasi & Ekstra):** Implementasi `node-cron` + email pengingat, aktivasi Google OAuth di Better Auth, serta potensi fitur *OCR* scan struk otomatis di versi berikutnya.