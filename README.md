# SIPEDES Backend - PostgreSQL

Backend API untuk SIPEDES (Sistem Informasi Pelayanan Desa) menggunakan PostgreSQL.

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL 14+
- **Authentication**: JWT (JSON Web Token)
- **File Upload**: Multer

## Persyaratan

- Node.js 18+
- PostgreSQL 14+ (direkomendasikan)

## Instalasi PostgreSQL

### Ubuntu/Debian
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
```

### macOS (Homebrew)
```bash
brew install postgresql@14
brew services start postgresql@14
```

### Windows
Download installer dari: https://www.postgresql.org/download/windows/

## Setup Database

### 1. Buat Database PostgreSQL

```bash
# Masuk ke PostgreSQL
sudo -u postgres psql

# Buat database dan user (jika diperlukan)
CREATE DATABASE sipedes;
CREATE USER sipedes_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE sipedes TO sipedes_user;
\q
```

Atau jalankan script SQL yang sudah disediakan:
```bash
sudo -u postgres psql -f scripts/create-database.sql
```

### 2. Konfigurasi Environment

Copy `.env.example` ke `.env` dan edit sesuai konfigurasi database Anda:

```bash
cp .env.example .env
```

```env
# PostgreSQL Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sipedes
DB_USER=postgres
DB_PASSWORD=your_password
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Jalankan Server

```bash
# Development mode dengan hot-reload
npm run dev

# Production mode
npm start
```

Server akan:
1. Terkoneksi ke PostgreSQL
2. Membuat tabel-tabel yang diperlukan (jika belum ada)
3. Menjalankan seeder untuk data awal (jika database kosong)

## Struktur Database

### Tabel:
- `users` - Data pengguna (warga & admin)
- `layanan` - Daftar layanan desa
- `permohonan` - Permohonan layanan dari warga
- `dokumen_permohonan` - Dokumen yang diupload untuk permohonan
- `timeline_permohonan` - Histori status permohonan
- `berita` - Berita dan pengumuman desa
- `notifications` - Notifikasi untuk pengguna

### Enum Types:
- `user_role`: 'user', 'admin'
- `user_status`: 'active', 'inactive'
- `permohonan_status`: 'diajukan', 'diverifikasi', 'diproses', 'selesai', 'ditolak'
- `berita_status`: 'draft', 'published'

## Akun Default

Setelah seeding:
- **Admin**: admin@desa.id / admin123
- **User**: warga@desa.id / 123456

## API Endpoints

### Authentication
- `POST /api/auth/register` - Registrasi user baru
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get profile (auth required)
- `PUT /api/auth/profile` - Update profile (auth required)
- `PUT /api/auth/change-password` - Ganti password (auth required)

### Layanan
- `GET /api/layanan` - Daftar semua layanan
- `GET /api/layanan/:slug` - Detail layanan

### Permohonan
- `POST /api/permohonan` - Buat permohonan baru (auth required)
- `GET /api/permohonan` - Daftar permohonan user (auth required)
- `GET /api/permohonan/:id` - Detail permohonan (auth required)
- `GET /api/permohonan/check/:noRegistrasi` - Cek status permohonan (public)

### Berita
- `GET /api/berita` - Daftar berita published
- `GET /api/berita/:slug` - Detail berita

### Admin Endpoints
- `GET /api/users` - Daftar semua user (admin)
- `GET /api/permohonan/admin/all` - Semua permohonan (admin)
- `PUT /api/permohonan/:id/status` - Update status permohonan (admin)
- `GET /api/berita/admin/all` - Semua berita termasuk draft (admin)

### Notifications
- `GET /api/notifications` - Daftar notifikasi (auth required)
- `PATCH /api/notifications/:id/read` - Tandai sudah dibaca
- `PATCH /api/notifications/read-all` - Tandai semua sudah dibaca

## Troubleshooting

### Error: Connection refused
```
Pastikan PostgreSQL service berjalan:
sudo systemctl status postgresql
sudo systemctl start postgresql
```

### Error: Authentication failed
```
Periksa konfigurasi pg_hba.conf untuk izin koneksi lokal
File biasanya di: /etc/postgresql/14/main/pg_hba.conf
```

### Error: Database does not exist
```
Buat database terlebih dahulu:
sudo -u postgres createdb sipedes
```

## Backup Database

```bash
# Backup
pg_dump -U postgres sipedes > backup_sipedes.sql

# Restore
psql -U postgres sipedes < backup_sipedes.sql
```

## File Structure

```
backend-sidirok-main/
├── src/
│   ├── config/
│   │   └── database.js      # PostgreSQL connection & schema
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── permohonanController.js
│   │   ├── layananController.js
│   │   ├── beritaController.js
│   │   ├── userController.js
│   │   └── notificationController.js
│   ├── middleware/
│   │   ├── auth.js          # JWT authentication
│   │   └── upload.js        # File upload (Multer)
│   ├── routes/
│   │   ├── auth.js
│   │   ├── permohonan.js
│   │   ├── layanan.js
│   │   ├── berita.js
│   │   ├── users.js
│   │   └── Notifications.js
│   ├── seeders/
│   │   └── seed.js          # Database seeder
│   └── index.js             # App entry point
├── scripts/
│   └── create-database.sql  # SQL setup script
├── uploads/                 # Uploaded files
├── .env                     # Environment variables
├── .env.example
└── package.json
```

## License

ISC
