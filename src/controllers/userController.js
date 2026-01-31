import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, queryAll } from '../config/database.js';

// Get all users (admin)
export async function getAllUsers(req, res) {
  try {
    const { role, status, search, page = 1, limit = 100 } = req.query;

    let sql = 'SELECT * FROM users WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (role) {
      sql += ` AND role = $${paramIndex}`;
      params.push(role);
      paramIndex++;
    }

    if (status) {
      sql += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (search) {
      sql += ` AND (nama ILIKE $${paramIndex} OR email ILIKE $${paramIndex + 1} OR nik ILIKE $${paramIndex + 2})`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      paramIndex += 3;
    }

    sql += ' ORDER BY created_at DESC';

    const offset = (parseInt(page) - 1) * parseInt(limit);
    sql += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(parseInt(limit), offset);

    const rows = await queryAll(sql, params);

    const users = [];
    for (const row of rows) {
      // Get user's permohonan count
      const permohonanResult = await queryOne(
        'SELECT COUNT(*) as count FROM permohonan WHERE user_id = $1', 
        [row.id]
      );
      const permohonanCount = parseInt(permohonanResult.count);
      
      users.push({
        id: row.id,
        nik: row.nik,
        nama: row.nama,
        email: row.email,
        noHp: row.no_hp,
        alamat: row.alamat,
        role: row.role,
        status: row.status || 'active',
        avatar: row.avatar,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        totalPermohonan: permohonanCount
      });
    }

    // Get total count
    let countSql = 'SELECT COUNT(*) as total FROM users WHERE 1=1';
    const countParams = [];
    let countParamIndex = 1;

    if (role) {
      countSql += ` AND role = $${countParamIndex}`;
      countParams.push(role);
      countParamIndex++;
    }
    if (status) {
      countSql += ` AND status = $${countParamIndex}`;
      countParams.push(status);
      countParamIndex++;
    }

    const countResult = await queryOne(countSql, countParams);
    const total = parseInt(countResult.total);

    res.json({
      success: true,
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Get user by ID (admin)
export async function getUserById(req, res) {
  try {
    const { id } = req.params;

    const row = await queryOne('SELECT * FROM users WHERE id = $1', [id]);

    if (!row) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      });
    }

    // Get user's permohonan count
    const permohonanResult = await queryOne(
      'SELECT COUNT(*) as count FROM permohonan WHERE user_id = $1', 
      [id]
    );
    const permohonanCount = parseInt(permohonanResult.count);

    res.json({
      success: true,
      data: {
        id: row.id,
        nik: row.nik,
        nama: row.nama,
        email: row.email,
        noHp: row.no_hp,
        alamat: row.alamat,
        role: row.role,
        avatar: row.avatar,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        totalPermohonan: permohonanCount
      }
    });
  } catch (error) {
    console.error('Get user by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Create user (admin)
export async function createUser(req, res) {
  try {
    const { nik, nama, email, password, noHp, alamat, role } = req.body;

    if (!nik || !nama || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'NIK, nama, email, dan password wajib diisi'
      });
    }

    if (nik.length !== 16) {
      return res.status(400).json({
        success: false,
        message: 'NIK harus 16 digit'
      });
    }

    // Check if NIK exists
    const existingNik = await queryOne('SELECT id FROM users WHERE nik = $1', [nik]);
    if (existingNik) {
      return res.status(400).json({
        success: false,
        message: 'NIK sudah terdaftar'
      });
    }

    // Check if email exists
    const existingEmail = await queryOne('SELECT id FROM users WHERE email = $1', [email]);
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'Email sudah terdaftar'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    const now = new Date().toISOString();

    await query(`
      INSERT INTO users (id, nik, nama, email, password, no_hp, alamat, role, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `, [userId, nik, nama, email, hashedPassword, noHp || null, alamat || null, role || 'user', now, now]);

    res.status(201).json({
      success: true,
      message: 'User berhasil ditambahkan',
      data: { id: userId, nik, nama, email, role: role || 'user' }
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Update user (admin)
export async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { nama, email, noHp, alamat, role, password } = req.body;

    // Check if user exists
    const existing = await queryOne('SELECT * FROM users WHERE id = $1', [id]);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      });
    }

    // Check email uniqueness
    if (email && email !== existing.email) {
      const emailCheck = await queryOne(
        'SELECT id FROM users WHERE email = $1 AND id != $2', 
        [email, id]
      );
      if (emailCheck) {
        return res.status(400).json({
          success: false,
          message: 'Email sudah digunakan'
        });
      }
    }

    const now = new Date().toISOString();

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await query(`
        UPDATE users SET
          nama = COALESCE($1, nama),
          email = COALESCE($2, email),
          password = $3,
          no_hp = COALESCE($4, no_hp),
          alamat = COALESCE($5, alamat),
          role = COALESCE($6, role),
          updated_at = $7
        WHERE id = $8
      `, [nama, email, hashedPassword, noHp, alamat, role, now, id]);
    } else {
      await query(`
        UPDATE users SET
          nama = COALESCE($1, nama),
          email = COALESCE($2, email),
          no_hp = COALESCE($3, no_hp),
          alamat = COALESCE($4, alamat),
          role = COALESCE($5, role),
          updated_at = $6
        WHERE id = $7
      `, [nama, email, noHp, alamat, role, now, id]);
    }

    res.json({
      success: true,
      message: 'User berhasil diperbarui'
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Delete user (admin)
export async function deleteUser(req, res) {
  try {
    const { id } = req.params;

    // Check if user exists
    const existing = await queryOne('SELECT id, role FROM users WHERE id = $1', [id]);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      });
    }

    // Prevent deleting yourself
    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat menghapus akun sendiri'
      });
    }

    // Delete user's permohonan first (cascade)
    await query('DELETE FROM permohonan WHERE user_id = $1', [id]);
    await query('DELETE FROM notifications WHERE user_id = $1', [id]);
    await query('DELETE FROM users WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'User berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Get user statistics
export async function getUserStats(req, res) {
  try {
    const stats = {
      totalUsers: 0,
      totalAdmin: 0,
      totalWarga: 0,
      totalActive: 0,
      totalInactive: 0,
      newThisMonth: 0
    };

    // Total users
    let result = await queryOne('SELECT COUNT(*) as count FROM users');
    stats.totalUsers = parseInt(result.count);

    // Total admin
    result = await queryOne("SELECT COUNT(*) as count FROM users WHERE role = 'admin'");
    stats.totalAdmin = parseInt(result.count);

    // Total warga
    result = await queryOne("SELECT COUNT(*) as count FROM users WHERE role = 'user'");
    stats.totalWarga = parseInt(result.count);

    // Total active (including null which means active by default)
    result = await queryOne("SELECT COUNT(*) as count FROM users WHERE status = 'active' OR status IS NULL");
    stats.totalActive = parseInt(result.count);

    // Total inactive
    result = await queryOne("SELECT COUNT(*) as count FROM users WHERE status = 'inactive'");
    stats.totalInactive = parseInt(result.count);

    // New this month
    const firstOfMonth = new Date();
    firstOfMonth.setDate(1);
    firstOfMonth.setHours(0, 0, 0, 0);
    result = await queryOne(
      'SELECT COUNT(*) as count FROM users WHERE created_at >= $1', 
      [firstOfMonth.toISOString()]
    );
    stats.newThisMonth = parseInt(result.count);

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Toggle user status (active/inactive)
export async function toggleUserStatus(req, res) {
  try {
    const { id } = req.params;

    // Check if user exists
    const user = await queryOne('SELECT id, status, role FROM users WHERE id = $1', [id]);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      });
    }

    // Prevent deactivating yourself
    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat mengubah status akun sendiri'
      });
    }

    const currentStatus = user.status || 'active';
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    const now = new Date().toISOString();

    await query('UPDATE users SET status = $1, updated_at = $2 WHERE id = $3', [newStatus, now, id]);

    res.json({
      success: true,
      message: `Status pengguna berhasil diubah menjadi ${newStatus === 'active' ? 'aktif' : 'nonaktif'}`,
      data: { status: newStatus }
    });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

export default { getAllUsers, getUserById, createUser, updateUser, deleteUser, getUserStats, toggleUserStatus };
