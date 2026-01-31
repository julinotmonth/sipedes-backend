-- ============================================
-- SIPEDES PostgreSQL Database Setup Script
-- ============================================
-- Run this script as postgres superuser to create the database
-- psql -U postgres -f scripts/create-database.sql
-- ============================================

-- Create database
CREATE DATABASE sipedes;

-- Connect to the database
\c sipedes

-- Create enum types
CREATE TYPE user_role AS ENUM ('user', 'admin');
CREATE TYPE user_status AS ENUM ('active', 'inactive');
CREATE TYPE permohonan_status AS ENUM ('diajukan', 'diverifikasi', 'diproses', 'selesai', 'ditolak');
CREATE TYPE berita_status AS ENUM ('draft', 'published');

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  nik VARCHAR(16) UNIQUE,
  nama VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  no_hp VARCHAR(20),
  alamat TEXT,
  role user_role DEFAULT 'user',
  status user_status DEFAULT 'active',
  avatar TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Layanan table
CREATE TABLE IF NOT EXISTS layanan (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  deskripsi TEXT,
  icon VARCHAR(50),
  persyaratan TEXT,
  estimasi_hari INTEGER DEFAULT 3,
  biaya VARCHAR(100) DEFAULT 'Gratis',
  kategori VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Permohonan table
CREATE TABLE IF NOT EXISTS permohonan (
  id VARCHAR(36) PRIMARY KEY,
  no_registrasi VARCHAR(50) UNIQUE NOT NULL,
  user_id VARCHAR(36) NOT NULL REFERENCES users(id),
  layanan_id INTEGER NOT NULL REFERENCES layanan(id),
  nama_pemohon VARCHAR(255) NOT NULL,
  nik_pemohon VARCHAR(16) NOT NULL,
  email_pemohon VARCHAR(255),
  no_hp_pemohon VARCHAR(20),
  alamat_pemohon TEXT,
  keperluan TEXT,
  status permohonan_status DEFAULT 'diajukan',
  catatan TEXT,
  dokumen_hasil TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Dokumen Permohonan table
CREATE TABLE IF NOT EXISTS dokumen_permohonan (
  id VARCHAR(36) PRIMARY KEY,
  permohonan_id VARCHAR(36) NOT NULL REFERENCES permohonan(id) ON DELETE CASCADE,
  nama VARCHAR(255) NOT NULL,
  file_path TEXT NOT NULL,
  file_type VARCHAR(100),
  file_size INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Timeline Permohonan table
CREATE TABLE IF NOT EXISTS timeline_permohonan (
  id SERIAL PRIMARY KEY,
  permohonan_id VARCHAR(36) NOT NULL REFERENCES permohonan(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL,
  catatan TEXT,
  petugas VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Berita table
CREATE TABLE IF NOT EXISTS berita (
  id VARCHAR(36) PRIMARY KEY,
  judul VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  ringkasan TEXT,
  konten TEXT,
  thumbnail TEXT,
  kategori VARCHAR(100),
  status berita_status DEFAULT 'draft',
  penulis VARCHAR(255),
  published_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT,
  type VARCHAR(50) DEFAULT 'info',
  link TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_nik ON users(nik);
CREATE INDEX IF NOT EXISTS idx_permohonan_user_id ON permohonan(user_id);
CREATE INDEX IF NOT EXISTS idx_permohonan_status ON permohonan(status);
CREATE INDEX IF NOT EXISTS idx_permohonan_no_registrasi ON permohonan(no_registrasi);
CREATE INDEX IF NOT EXISTS idx_berita_slug ON berita(slug);
CREATE INDEX IF NOT EXISTS idx_berita_status ON berita(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);

-- Grant privileges (adjust username if needed)
-- GRANT ALL PRIVILEGES ON DATABASE sipedes TO your_username;
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_username;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO your_username;

COMMENT ON DATABASE sipedes IS 'SIPEDES - Sistem Informasi Pelayanan Desa';
