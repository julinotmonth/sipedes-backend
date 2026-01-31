import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Import database
import { initDatabase } from './config/database.js';

// Import routes
import authRoutes from './routes/auth.js';
import permohonanRoutes from './routes/permohonan.js';
import layananRoutes from './routes/layanan.js';
import beritaRoutes from './routes/berita.js';
import userRoutes from './routes/users.js';
import notificationRoutes from './routes/Notifications.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
// CORS Configuration - allow frontend URLs
const allowedOrigins = [
  'http://localhost:5173', 
  'http://localhost:3000', 
  'https://sipedes-frontend.vercel.app',
  process.env.FRONTEND_URL, // Add your frontend URL in Railway variables
].filter(Boolean);

app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/permohonan', permohonanRoutes);
app.use('/api/layanan', layananRoutes);
app.use('/api/berita', beritaRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'SIPEDES API is running',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint tidak ditemukan'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan server',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Initialize database and start server
async function startServer() {
  try {
    await initDatabase();
    console.log('📦 Database initialized');

    // Run seeder if database is empty
    const { seedDatabase } = await import('./seeders/seed.js');
    await seedDatabase();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 SIPEDES API running on port ${PORT}`);
      console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export default app;