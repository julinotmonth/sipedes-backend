import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, queryAll } from '../config/database.js';

// Generate slug from title
function generateSlug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// Get all berita (admin)
export async function getAllBerita(req, res) {
  try {
    const { status, kategori, search, page = 1, limit = 10 } = req.query;

    let sql = 'SELECT * FROM berita WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (status) {
      sql += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (kategori) {
      sql += ` AND kategori = $${paramIndex}`;
      params.push(kategori);
      paramIndex++;
    }

    if (search) {
      sql += ` AND (judul ILIKE $${paramIndex} OR ringkasan ILIKE $${paramIndex + 1})`;
      params.push(`%${search}%`, `%${search}%`);
      paramIndex += 2;
    }

    sql += ' ORDER BY created_at DESC';

    const offset = (parseInt(page) - 1) * parseInt(limit);
    sql += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(parseInt(limit), offset);

    const rows = await queryAll(sql, params);

    const berita = rows.map(row => ({
      id: row.id,
      judul: row.judul,
      slug: row.slug,
      ringkasan: row.ringkasan,
      konten: row.konten,
      thumbnail: row.thumbnail,
      kategori: row.kategori,
      status: row.status,
      penulis: row.penulis,
      publishedAt: row.published_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));

    // Get total count
    let countSql = 'SELECT COUNT(*) as total FROM berita WHERE 1=1';
    const countParams = [];
    let countParamIndex = 1;

    if (status) {
      countSql += ` AND status = $${countParamIndex}`;
      countParams.push(status);
      countParamIndex++;
    }

    const countResult = await queryOne(countSql, countParams);
    const total = parseInt(countResult.total);

    res.json({
      success: true,
      data: berita,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get all berita error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Get published berita (public)
export async function getPublishedBerita(req, res) {
  try {
    const { kategori, search, page = 1, limit = 10 } = req.query;

    let sql = "SELECT * FROM berita WHERE status = 'published'";
    const params = [];
    let paramIndex = 1;

    if (kategori && kategori !== 'Semua') {
      sql += ` AND kategori = $${paramIndex}`;
      params.push(kategori);
      paramIndex++;
    }

    if (search) {
      sql += ` AND (judul ILIKE $${paramIndex} OR ringkasan ILIKE $${paramIndex + 1})`;
      params.push(`%${search}%`, `%${search}%`);
      paramIndex += 2;
    }

    sql += ' ORDER BY published_at DESC, created_at DESC';

    const offset = (parseInt(page) - 1) * parseInt(limit);
    sql += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(parseInt(limit), offset);

    const rows = await queryAll(sql, params);

    const berita = rows.map(row => ({
      id: row.id,
      judul: row.judul,
      slug: row.slug,
      ringkasan: row.ringkasan,
      thumbnail: row.thumbnail,
      kategori: row.kategori,
      penulis: row.penulis,
      createdAt: row.created_at
    }));

    res.json({
      success: true,
      data: berita
    });
  } catch (error) {
    console.error('Get published berita error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Get berita by slug (public)
export async function getBeritaBySlug(req, res) {
  try {
    const { slug } = req.params;

    const row = await queryOne('SELECT * FROM berita WHERE slug = $1', [slug]);

    if (!row) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan'
      });
    }

    // Get related berita
    const relatedRows = await queryAll(`
      SELECT id, judul, slug, thumbnail, created_at 
      FROM berita 
      WHERE kategori = $1 AND slug != $2 AND status = 'published'
      ORDER BY created_at DESC LIMIT 3
    `, [row.kategori, slug]);

    const related = relatedRows.map(r => ({
      id: r.id,
      judul: r.judul,
      slug: r.slug,
      thumbnail: r.thumbnail,
      createdAt: r.created_at
    }));

    res.json({
      success: true,
      data: {
        id: row.id,
        judul: row.judul,
        slug: row.slug,
        ringkasan: row.ringkasan,
        konten: row.konten,
        thumbnail: row.thumbnail,
        kategori: row.kategori,
        status: row.status,
        penulis: row.penulis,
        publishedAt: row.published_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        related
      }
    });
  } catch (error) {
    console.error('Get berita by slug error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Get berita by ID (admin)
export async function getBeritaById(req, res) {
  try {
    const { id } = req.params;

    const row = await queryOne('SELECT * FROM berita WHERE id = $1', [id]);

    if (!row) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: {
        id: row.id,
        judul: row.judul,
        slug: row.slug,
        ringkasan: row.ringkasan,
        konten: row.konten,
        thumbnail: row.thumbnail,
        kategori: row.kategori,
        status: row.status,
        penulis: row.penulis,
        publishedAt: row.published_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }
    });
  } catch (error) {
    console.error('Get berita by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Create berita (admin)
export async function createBerita(req, res) {
  try {
    const { judul, ringkasan, konten, thumbnail, kategori, status } = req.body;

    if (!judul || judul.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Judul minimal 10 karakter'
      });
    }

    if (!ringkasan || ringkasan.length < 20) {
      return res.status(400).json({
        success: false,
        message: 'Ringkasan minimal 20 karakter'
      });
    }

    if (!konten || konten.length < 50) {
      return res.status(400).json({
        success: false,
        message: 'Konten minimal 50 karakter'
      });
    }

    const id = uuidv4();
    let slug = generateSlug(judul);
    const now = new Date().toISOString();
    const publishedAt = status === 'published' ? now : null;

    // Ensure unique slug
    let slugSuffix = 0;
    let finalSlug = slug;
    while (true) {
      const existingSlug = await queryOne('SELECT id FROM berita WHERE slug = $1', [finalSlug]);
      if (!existingSlug) break;
      slugSuffix++;
      finalSlug = `${slug}-${slugSuffix}`;
    }

    await query(`
      INSERT INTO berita (id, judul, slug, ringkasan, konten, thumbnail, kategori, status, penulis, published_at, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    `, [id, judul, finalSlug, ringkasan, konten, thumbnail || null, kategori || null, status || 'draft', req.user.nama, publishedAt, now, now]);

    res.status(201).json({
      success: true,
      message: 'Berita berhasil ditambahkan',
      data: { id, judul, slug: finalSlug, status: status || 'draft' }
    });
  } catch (error) {
    console.error('Create berita error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Update berita (admin)
export async function updateBerita(req, res) {
  try {
    const { id } = req.params;
    const { judul, ringkasan, konten, thumbnail, kategori, status } = req.body;

    // Check if berita exists
    const existing = await queryOne('SELECT * FROM berita WHERE id = $1', [id]);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan'
      });
    }

    const now = new Date().toISOString();
    let publishedAt = existing.published_at;
    
    // Set published_at if status changes to published
    if (status === 'published' && existing.status !== 'published') {
      publishedAt = now;
    }

    // Update slug if judul changes
    let newSlug = existing.slug;
    if (judul && judul !== existing.judul) {
      newSlug = generateSlug(judul);
      // Check for unique slug
      let slugSuffix = 0;
      let finalSlug = newSlug;
      while (true) {
        const slugCheck = await queryOne(
          'SELECT id FROM berita WHERE slug = $1 AND id != $2', 
          [finalSlug, id]
        );
        if (!slugCheck) break;
        slugSuffix++;
        finalSlug = `${newSlug}-${slugSuffix}`;
      }
      newSlug = finalSlug;
    }

    await query(`
      UPDATE berita SET
        judul = COALESCE($1, judul),
        slug = $2,
        ringkasan = COALESCE($3, ringkasan),
        konten = COALESCE($4, konten),
        thumbnail = COALESCE($5, thumbnail),
        kategori = COALESCE($6, kategori),
        status = COALESCE($7, status),
        published_at = $8,
        updated_at = $9
      WHERE id = $10
    `, [judul, newSlug, ringkasan, konten, thumbnail, kategori, status, publishedAt, now, id]);

    res.json({
      success: true,
      message: 'Berita berhasil diperbarui'
    });
  } catch (error) {
    console.error('Update berita error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Delete berita (admin)
export async function deleteBerita(req, res) {
  try {
    const { id } = req.params;

    // Check if berita exists
    const existing = await queryOne('SELECT id FROM berita WHERE id = $1', [id]);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan'
      });
    }

    await query('DELETE FROM berita WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Berita berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete berita error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

export default { getAllBerita, getPublishedBerita, getBeritaBySlug, getBeritaById, createBerita, updateBerita, deleteBerita };
