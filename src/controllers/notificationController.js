import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, queryAll } from '../config/database.js';

// Get notifications for current user (admin gets all, user gets their own)
export async function getNotifications(req, res) {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';
    const { limit = 20, unreadOnly } = req.query;

    let sql = `
      SELECT n.*, u.nama as user_nama
      FROM notifications n
      LEFT JOIN users u ON n.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    // Admin sees notifications for admin role, user sees their own
    if (isAdmin) {
      sql += ` AND (n.user_id = $${paramIndex} OR n.user_id = 'admin')`;
      params.push(userId);
      paramIndex++;
    } else {
      sql += ` AND n.user_id = $${paramIndex}`;
      params.push(userId);
      paramIndex++;
    }

    if (unreadOnly === 'true') {
      sql += ` AND n.is_read = FALSE`;
    }

    sql += ` ORDER BY n.created_at DESC LIMIT $${paramIndex}`;
    params.push(parseInt(limit));

    const rows = await queryAll(sql, params);

    const notifications = rows.map(row => ({
      id: row.id,
      userId: row.user_id,
      title: row.title,
      message: row.message,
      type: row.type,
      read: row.is_read,
      link: row.link || null,
      createdAt: row.created_at,
    }));

    // Get unread count
    let countSql = `SELECT COUNT(*) as count FROM notifications WHERE is_read = FALSE`;
    const countParams = [];
    
    if (isAdmin) {
      countSql += ` AND (user_id = $1 OR user_id = 'admin')`;
      countParams.push(userId);
    } else {
      countSql += ` AND user_id = $1`;
      countParams.push(userId);
    }
    
    const countResult = await queryOne(countSql, countParams);
    const unreadCount = parseInt(countResult.count);

    res.json({
      success: true,
      data: notifications,
      unreadCount,
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Mark notification as read
export async function markAsRead(req, res) {
  try {
    const { id } = req.params;

    await query('UPDATE notifications SET is_read = TRUE WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Notifikasi ditandai sudah dibaca'
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Mark all notifications as read
export async function markAllAsRead(req, res) {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (isAdmin) {
      await query(
        `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 OR user_id = 'admin'`, 
        [userId]
      );
    } else {
      await query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1', [userId]);
    }

    res.json({
      success: true,
      message: 'Semua notifikasi ditandai sudah dibaca'
    });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Create notification (internal use)
export async function createNotification(userId, title, message, type = 'info', link = null) {
  try {
    const id = uuidv4();
    const now = new Date().toISOString();

    await query(`
      INSERT INTO notifications (id, user_id, title, message, type, link, is_read, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, FALSE, $7)
    `, [id, userId, title, message, type, link, now]);

    return id;
  } catch (error) {
    console.error('Create notification error:', error);
    return null;
  }
}

// Create notification for admin (when user submits permohonan)
export function notifyAdmin(title, message, type = 'info', link = null) {
  return createNotification('admin', title, message, type, link);
}

// Delete notification
export async function deleteNotification(req, res) {
  try {
    const { id } = req.params;

    await query('DELETE FROM notifications WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Notifikasi dihapus'
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

// Clear all notifications
export async function clearAll(req, res) {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (isAdmin) {
      await query(`DELETE FROM notifications WHERE user_id = $1 OR user_id = 'admin'`, [userId]);
    } else {
      await query('DELETE FROM notifications WHERE user_id = $1', [userId]);
    }

    res.json({
      success: true,
      message: 'Semua notifikasi dihapus'
    });
  } catch (error) {
    console.error('Clear all notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server'
    });
  }
}

export default { 
  getNotifications, 
  markAsRead, 
  markAllAsRead, 
  createNotification, 
  notifyAdmin,
  deleteNotification,
  clearAll
};
