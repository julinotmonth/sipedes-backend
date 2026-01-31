import { query, queryOne, queryAll } from '../config/database.js';

// Get all layanan
export async function getAllLayanan(req, res) {
  try {
    const rows = await queryAll('SELECT * FROM layanan ORDER BY id ASC');
    
    const layanan = rows.map(row => ({
      id: row.id,
      nama: row.nama,
      slug: row.slug,
      deskripsi: row.deskripsi,
      icon: row.icon,
      persyaratan: row.persyaratan ? JSON.parse(row.persyaratan) : [],
      estimasiHari: row.estimasi_hari,
      biaya: row.biaya,
      kategori: row.kategori
    }));

    res.json({
      success: true,
      data: layanan
    });
  } catch (error) {
    console.error('Get all layanan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Get layanan by slug
export async function getLayananBySlug(req, res) {
  try {
    const { slug } = req.params;

    const row = await queryOne('SELECT * FROM layanan WHERE slug = $1', [slug]);

    if (!row) {
      return res.status(404).json({
        success: false,
        message: 'Layanan tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: {
        id: row.id,
        nama: row.nama,
        slug: row.slug,
        deskripsi: row.deskripsi,
        icon: row.icon,
        persyaratan: row.persyaratan ? JSON.parse(row.persyaratan) : [],
        estimasiHari: row.estimasi_hari,
        biaya: row.biaya,
        kategori: row.kategori
      }
    });
  } catch (error) {
    console.error('Get layanan by slug error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Create layanan (admin)
export async function createLayanan(req, res) {
  try {
    const { nama, slug, deskripsi, icon, persyaratan, estimasiHari, biaya, kategori } = req.body;

    if (!nama || !slug) {
      return res.status(400).json({
        success: false,
        message: 'Nama dan slug wajib diisi'
      });
    }

    // Check if slug exists
    const existingSlug = await queryOne('SELECT id FROM layanan WHERE slug = $1', [slug]);
    if (existingSlug) {
      return res.status(400).json({
        success: false,
        message: 'Slug sudah digunakan'
      });
    }

    const result = await query(`
      INSERT INTO layanan (nama, slug, deskripsi, icon, persyaratan, estimasi_hari, biaya, kategori)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id
    `, [
      nama, slug, deskripsi || null, icon || null,
      persyaratan ? JSON.stringify(persyaratan) : null,
      estimasiHari || 3, biaya || 'Gratis', kategori || null
    ]);

    const id = result.rows[0].id;

    res.status(201).json({
      success: true,
      message: 'Layanan berhasil ditambahkan',
      data: { id, nama, slug }
    });
  } catch (error) {
    console.error('Create layanan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Update layanan (admin)
export async function updateLayanan(req, res) {
  try {
    const { id } = req.params;
    const { nama, deskripsi, icon, persyaratan, estimasiHari, biaya, kategori } = req.body;

    // Check if layanan exists
    const existing = await queryOne('SELECT id FROM layanan WHERE id = $1', [parseInt(id)]);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Layanan tidak ditemukan'
      });
    }

    await query(`
      UPDATE layanan SET
        nama = COALESCE($1, nama),
        deskripsi = COALESCE($2, deskripsi),
        icon = COALESCE($3, icon),
        persyaratan = COALESCE($4, persyaratan),
        estimasi_hari = COALESCE($5, estimasi_hari),
        biaya = COALESCE($6, biaya),
        kategori = COALESCE($7, kategori)
      WHERE id = $8
    `, [
      nama, deskripsi, icon,
      persyaratan ? JSON.stringify(persyaratan) : null,
      estimasiHari, biaya, kategori, parseInt(id)
    ]);

    res.json({
      success: true,
      message: 'Layanan berhasil diperbarui'
    });
  } catch (error) {
    console.error('Update layanan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Delete layanan (admin)
export async function deleteLayanan(req, res) {
  try {
    const { id } = req.params;

    // Check if layanan exists
    const existing = await queryOne('SELECT id FROM layanan WHERE id = $1', [parseInt(id)]);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Layanan tidak ditemukan'
      });
    }

    // Check if layanan is used in permohonan
    const usedResult = await queryOne(
      'SELECT COUNT(*) as count FROM permohonan WHERE layanan_id = $1', 
      [parseInt(id)]
    );

    if (parseInt(usedResult.count) > 0) {
      return res.status(400).json({
        success: false,
        message: 'Layanan tidak dapat dihapus karena sudah digunakan dalam permohonan'
      });
    }

    await query('DELETE FROM layanan WHERE id = $1', [parseInt(id)]);

    res.json({
      success: true,
      message: 'Layanan berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete layanan error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

export default { getAllLayanan, getLayananBySlug, createLayanan, updateLayanan, deleteLayanan };
