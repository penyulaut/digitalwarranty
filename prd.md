# Product Requirements Document (PRD)

## Digital Warranty & Electronics Vault

| Atribut | Detail |
| :--- | :--- |
| **Nama Produk** | Digital Warranty & Electronics Vault *(nama sementara)* |
| **Versi Dokumen** | 1.4 (Enhanced MVP - MongoDB + Better Auth + Smart Features) |
| **Status** | Draft |
| **Platform** | Web App (Responsive Desktop & Mobile) |
| **Tech Stack Utama** | React.js (Vite), Express.js, TypeScript, Tailwind CSS, `shadcn/ui`, **MongoDB (Mongoose)**, **Better Auth** |

---

## 1. Latar Belakang & Tujuan

### Masalah

* Struk pembelian fisik (terutama kertas termal) mudah pudar, hilang, atau rusak sebelum masa garansi berakhir.
* Pengguna sering lupa kapan masa garansi suatu barang elektronik habis atau di mana kartu garansi disimpan.
* Sulit melacak total nilai aset elektronik, nomor seri, dan riwayat servis ketika terjadi kerusakan.
* Mencatat data pembelian secara manual dari struk terasa memakan waktu, dan saat ingin klaim garansi pengguna kesulitan menyiapkan seluruh dokumen serta mencari kontak resmi *service center*.

### Tujuan Produk

Menyediakan brankas digital terpusat dan cerdas bagi pengguna untuk mencatat data alat elektronik secara cepat (dengan bantuan OCR), menyimpan foto produk dan bukti pembelian/garansi secara aman, melabeli aset fisik dengan QR Code, mempermudah klaim garansi dalam satu paket PDF, serta mendapatkan peringatan otomatis sebelum masa garansi kedaluwarsa.

---

## 2. Target Pengguna

* **Individu / Rumah Tangga:** Ingin menyimpan arsip struk dan garansi untuk perangkat pribadi (laptop, smartphone, kulkas, AC, TV, dll.).
* **Freelancer / Pekerja Kreatif:** Ingin mencatat inventaris alat kerja beserta nomor seri, label QR Code, dan nilai asetnya.

---

## 3. Ruang Lingkup (Scope)

### Termasuk dalam Ruang Lingkup (In-Scope)

* Autentikasi pengguna berbasis **Better Auth** (Email & Password, sesi berbasis cookie aman, siap diperluas ke OAuth Google/GitHub).
* CRUD data aset elektronik.
* **Auto-Fill OCR Struk** untuk mengekstrak nama toko, tanggal beli, harga, dan item dari foto struk secara otomatis.
* Unggah multi-file (foto produk, struk pembelian, kartu garansi dalam format gambar/PDF).
* Kalkulasi otomatis tanggal berakhir dan status garansi.
* **QR Code Label Generator** untuk mencetak stiker label per barang yang terhubung langsung ke halaman detail.
* **Ekspor PDF "Warranty Claim Pack"** yang menggabungkan data barang, struk, dan kartu garansi ke dalam satu dokumen siap kirim.
* **Tombol Pintas ke Service Center Resmi** berdasarkan *brand* barang elektronik.
* Pencarian, filter, dan pengurutan data.
* Dashboard ringkasan aset dan status garansi.
* Riwayat servis/klaim garansi dasar.
* Notifikasi email pengingat otomatis H-30 dan H-7 sebelum garansi habis.

### Di Luar Ruang Lingkup (Out-of-Scope / Fase Berikutnya)

* Aplikasi mobile native (iOS/Android).
* Fitur berbagi aset antar anggota keluarga (*shared vault*).
* Notifikasi via WhatsApp atau Push Notification.
* Kalkulasi depresiasi nilai jual kembali otomatis.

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

### FR-09: Auto-Fill OCR Struk *(Fitur Unggulan)*

* Pada form Tambah Barang, pengguna dapat mengklik tombol **"Scan Struk (Auto-Fill)"** dan mengunggah/memotret foto struk pembelian.
* Backend mengirim gambar ke layanan OCR/AI Vision (misal: Gemini Vision API / Tesseract.js) untuk mengekstrak teks terstruktur: `name`, `storeName`, `purchaseDate`, `purchasePrice`, dan `brand` (jika terdeteksi).
* Hasil ekstraksi otomatis mengisi field pada form React Hook Form dalam format JSON. Pengguna tetap dapat meninjau dan mengedit data sebelum menyimpan.

### FR-10: QR Code Label Generator

* Di halaman detail barang, tersedia bagian **"Label QR Code"** yang menghasilkan QR Code unik berisi URL langsung ke halaman detail barang tersebut (`/electronics/:id`).
* Dibangun ringan di sisi frontend menggunakan library `qrcode.react`.
* Pengguna dapat mengunduh gambar QR Code (PNG/SVG) atau mencetaknya (*print-friendly label*) lengkap dengan nama barang dan nomor seri untuk ditempel pada unit fisik atau dus penyimpanan.

### FR-11: Ekspor PDF "Warranty Claim Pack"

* Di halaman detail barang, tersedia tombol **"Ekspor PDF Claim Pack"**.
* Sistem otomatis menyusun satu dokumen PDF rapi berisi:
  1. Ringkasan data barang (nama, merek, model, nomor seri, tanggal beli, tanggal kedaluwarsa garansi, tempat beli).
  2. Lampiran gambar struk pembelian, kartu garansi, dan foto produk.
  3. Ringkasan riwayat servis (jika ada).
* Dapat di-generate di frontend (menggunakan `jspdf` / `@react-pdf/renderer`) atau di backend (menggunakan `pdfkit`) agar siap langsung dikirim ke *service center* via email/WhatsApp.

### FR-12: Tombol Pintas ke Service Center Resmi

* Sistem menyediakan direktori URL resmi (cek garansi & lokasi *service center*) untuk *brand* elektronik populer (misal: ASUS, Apple, Samsung, Sony, LG, Xiaomi, Lenovo, Acer, Sharp, Polytron).
* Di halaman detail barang, jika `brand` cocok dengan direktori, akan tampil tombol pintas **"Cek Garansi / Service Center Resmi \[Brand\]"** yang membuka tab baru menuju halaman resmi merek terkait.
* Jika `brand` tidak ada di direktori, tombol otomatis mengarahkan ke pencarian cepat Google Maps (`"[Brand] official service center"`).

---

## 5. Kebutuhan Non-Fungsional (Non-Functional Requirements)

| Kategori | Spesifikasi |
| :--- | :--- |
| **Performa** | Waktu muat halaman utama kurang dari 2 detik; gambar dikompresi di sisi klien agar ukuran ideal di bawah 1 MB; proses OCR memberikan indikator *loading state* yang jelas. |
| **Keamanan** | Autentikasi & sesi dikelola oleh Better Auth (HTTP-Only cookies, proteksi CSRF bawaan, password hashing aman), `cors` dengan `credentials: true` dibatasi ke origin frontend, validasi MIME type di Multer, serta isolasi data per `userId`. |
| **Responsivitas** | Antarmuka nyaman digunakan di layar desktop maupun mobile (penting untuk langsung memotret struk dan memindai QR Code dari ponsel). |
| **Validasi** | Menggunakan **Zod** secara konsisten di frontend (React Hook Form) dan backend (Express middleware), diperkuat skema Mongoose. |

---

## 6. Arsitektur Teknis

| Lapisan | Teknologi | Peran |
| :--- | :--- | :--- |
| **Frontend** | React.js (Vite) + TypeScript | Single Page Application (SPA) |
| **Styling & UI** | Tailwind CSS + `shadcn/ui` | Komponen modern (Dialog, Table, Card, Form, Badge) |
| **State & Fetching** | TanStack Query + Axios (`withCredentials: true`) | Caching data, loading state, dan request ke API |
| **Routing & Form** | React Router DOM + React Hook Form + Zod | Navigasi halaman & validasi form |
| **QR & PDF (Client)** | `qrcode.react`, `jspdf` / `@react-pdf/renderer` | Pembuatan stiker QR Code & ekspor PDF Claim Pack |
| **Auth Client** | **`better-auth/react` (`createAuthClient`)** | Login, register, logout, dan hook `useSession()` |
| **Backend** | Express.js + TypeScript | REST API server |
| **Auth Server** | **Better Auth (`better-auth` + MongoDB adapter)** | Handler `/api/auth/*`, manajemen sesi, user, & account |
| **Database & ODM** | **MongoDB (Atlas / Lokal) + Mongoose** | Penyimpanan data NoSQL berbasis dokumen |
| **File Upload** | Multer -> Cloud Storage (Cloudinary / S3 / Supabase Storage / Lokal) | Menangani upload foto produk, struk, dan PDF |
| **OCR Engine** | Gemini Vision API / Tesseract.js | Ekstraksi teks otomatis dari foto struk |
| **Scheduler & Email** | `node-cron` + Resend / Nodemailer | Pengecekan otomatis garansi H-30 & H-7 |

---

## 7. Struktur Database (NoSQL / MongoDB)

### Collection yang Dikelola Otomatis oleh Better Auth

Better Auth menggunakan adapter MongoDB untuk membuat dan mengelola collection autentikasi secara otomatis:

* **`user`**: `id`, `name`, `email`, `emailVerified`, `image`, `createdAt`, `updatedAt`
* **`session`**: `id`, `userId`, `token`, `expiresAt`, `ipAddress`, `userAgent`, `createdAt`, `updatedAt`
* **`account`**: `id`, `userId`, `accountId`, `providerId`, `password` (ter-hash), token OAuth (jika nanti diaktifkan)
* **`verification`**: `id`, `identifier`, `value`, `expiresAt`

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

### OCR Auto-Fill (`/api/ocr`)

* `POST /api/ocr/scan-receipt` — Menerima foto struk (`multipart/form-data`) dan mengembalikan JSON hasil ekstraksi (`name`, `brand`, `storeName`, `purchaseDate`, `purchasePrice`).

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
│   │   │   ├── electronics/         # Card barang, Form tambah/edit, Lightbox struk,
│   │   │   │                        # QRCodeLabel.tsx, ClaimPackButton.tsx, ServiceCenterButton.tsx
│   │   │   └── layout/              # Sidebar, Navbar, ProtectedRoute
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Dashboard.tsx        # Ringkasan aset & garansi hampir habis
│   │   │   ├── ElectronicsList.tsx  # Tabel/Grid + pencarian & filter
│   │   │   └── ElectronicDetail.tsx # Detail, galeri foto, QR, PDF, Service Center, log servis
│   │   ├── hooks/                   # Custom hooks (useElectronics, useOcrScan)
│   │   ├── lib/
│   │   │   ├── auth-client.ts       # Konfigurasi createAuthClient() Better Auth
│   │   │   ├── api.ts               # Konfigurasi Axios (withCredentials: true)
│   │   │   ├── serviceCenters.ts    # Direktori URL resmi service center per brand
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
    │   │   ├── services/            # riwayat servis/klaim
    │   │   └── ocr/                 # routes, controller, service (scan struk)
    │   ├── jobs/
    │   │   └── warrantyCron.ts      # Cron job cek H-30 & H-7 setiap pagi
    │   ├── utils/                   # Helper hitung tanggal kedaluwarsa & email
    │   └── server.ts                # Entry point Express
    ├── .env                         # MONGODB_URI, BETTER_AUTH_SECRET, BETTER_AUTH_URL, OCR_API_KEY, dll.
    ├── .env.example
    ├── tsconfig.json
    └── package.json
```

---

## 10. Environment Variables Tambahan (`server/.env`)

```env
# Better Auth
BETTER_AUTH_SECRET=ganti_dengan_string_acak_minimal_32_karakter
BETTER_AUTH_URL=http://localhost:5000
CLIENT_URL=http://localhost:5173

# OCR / AI Vision (opsional jika menggunakan API eksternal)
GEMINI_API_KEY=your_gemini_api_key
```

---

## 11. User Stories Utama

1. *Sebagai pengguna*, saya ingin memotret struk dan membiarkan sistem mengisi otomatis detail pembelian, sehingga saya tidak perlu mengetik manual.
2. *Sebagai pengguna*, saya ingin mengunggah foto struk dan kartu garansi saat mencatat pembelian baru, sehingga saya tidak perlu menyimpan kertas fisiknya lagi.
3. *Sebagai pengguna*, saya ingin mencetak stiker QR Code untuk ditempel di barang atau dusnya, sehingga saya bisa langsung membuka detail garansi hanya dengan memindai QR Code.
4. *Sebagai pengguna*, saya ingin mengekspor seluruh bukti pembelian dan garansi ke dalam 1 file PDF serta langsung membuka tautan *service center* resmi saat barang rusak.
5. *Sebagai pengguna*, saya ingin melihat barang mana saja yang garansinya akan habis dalam 30 hari ke depan, sehingga saya bisa segera mengajukan klaim jika ada kendala.

---

## 12. Metrik Keberhasilan (Success Metrics)

* Pengguna dapat menyelesaikan pencatatan 1 barang baru beserta unggah foto struk dalam waktu kurang dari 1 menit (dengan bantuan Auto-Fill OCR).
* 100% file lampiran berhasil diunggah, ditampilkan dengan jelas saat di-zoom, dan terhapus bersih ketika aset dihapus.
* PDF *Warranty Claim Pack* ter-generate dengan rapi dan QR Code dapat dipindai dengan akurat menuju halaman detail barang terkait.
* Notifikasi email H-30 dan H-7 terkirim tepat waktu tanpa duplikasi.

---

## 13. Roadmap Pengembangan

1. **Fase 1 (Pondasi):** Setup monorepo (`client` & `server`), konfigurasi koneksi **MongoDB + Mongoose**, serta integrasi **Better Auth** (server & client).
2. **Fase 2 (Fitur Inti):** CRUD `electronics`, integrasi Multer & upload multi-file ke storage, serta kompresi gambar di frontend.
3. **Fase 3 (UI/UX & Pelacakan):** Dashboard ringkasan dengan `shadcn/ui`, pencarian/filter, galeri *lightbox*, log riwayat servis, **QR Code Label Generator**, dan **Tombol Pintas Service Center Resmi**.
4. **Fase 4 (Fitur Unggulan & Otomatisasi):** Implementasi **Ekspor PDF Warranty Claim Pack**, **Auto-Fill OCR Struk**, serta `node-cron` + email pengingat garansi H-30 dan H-7.