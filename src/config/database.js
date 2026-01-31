import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// PostgreSQL connection configuration
// Support Railway's DATABASE_URL or individual config variables
const poolConfig = process.env.DATABASE_URL 
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'sipedes',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    };

const pool = new Pool(poolConfig);

// Test connection
pool.on('connect', () => {
  console.log('📦 Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

// Initialize database - create tables
export async function initDatabase() {
  const client = await pool.connect();
  
  try {
    // Create enum types if not exists
    await client.query(`
      DO $$ BEGIN
        CREATE TYPE user_role AS ENUM ('user', 'admin');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await client.query(`
      DO $$ BEGIN
        CREATE TYPE user_status AS ENUM ('active', 'inactive');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await client.query(`
      DO $$ BEGIN
        CREATE TYPE permohonan_status AS ENUM ('diajukan', 'diverifikasi', 'diproses', 'selesai', 'ditolak');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await client.query(`
      DO $$ BEGIN
        CREATE TYPE berita_status AS ENUM ('draft', 'published');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Users table
    await client.query(`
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
      )
    `);

    // Layanan table
    await client.query(`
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
      )
    `);

    // Permohonan table
    await client.query(`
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
      )
    `);

    // Dokumen Permohonan table
    await client.query(`
      CREATE TABLE IF NOT EXISTS dokumen_permohonan (
        id VARCHAR(36) PRIMARY KEY,
        permohonan_id VARCHAR(36) NOT NULL REFERENCES permohonan(id) ON DELETE CASCADE,
        nama VARCHAR(255) NOT NULL,
        file_path TEXT NOT NULL,
        file_type VARCHAR(100),
        file_size INTEGER,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Timeline Permohonan table
    await client.query(`
      CREATE TABLE IF NOT EXISTS timeline_permohonan (
        id SERIAL PRIMARY KEY,
        permohonan_id VARCHAR(36) NOT NULL REFERENCES permohonan(id) ON DELETE CASCADE,
        status VARCHAR(50) NOT NULL,
        catatan TEXT,
        petugas VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Berita table
    await client.query(`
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
      )
    `);

    // Notifications table
    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT,
        type VARCHAR(50) DEFAULT 'info',
        link TEXT,
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create indexes for better performance
    await client.query(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_users_nik ON users(nik)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_permohonan_user_id ON permohonan(user_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_permohonan_status ON permohonan(status)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_permohonan_no_registrasi ON permohonan(no_registrasi)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_berita_slug ON berita(slug)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_berita_status ON berita(status)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id)`);

    console.log('✅ Database tables created');
  } catch (error) {
    console.error('Error creating tables:', error);
    throw error;
  } finally {
    client.release();
  }
  
  return pool;
}

// Get pool instance for queries
export function getPool() {
  return pool;
}

// Helper function to run a query
export async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.NODE_ENV === 'development') {
    console.log('Executed query', { text: text.substring(0, 50), duration, rows: res.rowCount });
  }
  return res;
}

// Helper function to get a single row
export async function queryOne(text, params) {
  const res = await query(text, params);
  return res.rows[0] || null;
}

// Helper function to get all rows
export async function queryAll(text, params) {
  const res = await query(text, params);
  return res.rows;
}

// Close pool (for graceful shutdown)
export async function closePool() {
  await pool.end();
  console.log('📦 Database pool closed');
}

export default { initDatabase, getPool, query, queryOne, queryAll, closePool };