import dotenv from 'dotenv';
// Load environment variables immediately on startup
dotenv.config();

import express from 'express';
import path from 'path';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';

// Routes imports
import authRoutes from './backend/routes/auth.ts';
import subjectRoutes from './backend/routes/subjects.ts';
import sessionRoutes from './backend/routes/sessions.ts';
import noteRoutes from './backend/routes/notes.ts';

// DB config
import { connectDB } from './backend/config/db.ts';

async function startServer() {
  const app = express();
  
  // Configure CORS
  app.use(cors());

  // Configure body processing
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Connect to database (Mongoose with JSON local fallback)
  await connectDB();

  // Root Server Healthcheck
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date() });
  });

  // Serve PDFs statically or route via controller-level routes
  // File route is bound under /api/notes/file/:filename
  // Let's also expose direct lookup for /uploads
  const uploadsPath = path.join(process.cwd(), 'backend', 'uploads');
  app.use('/uploads', express.static(uploadsPath));

  // Mount API Controllers
  app.use('/api/auth', authRoutes);
  app.use('/api/subjects', subjectRoutes);
  app.use('/api/sessions', sessionRoutes);
  app.use('/api/notes', noteRoutes);

  // Vite integration
  const isProd = process.env.NODE_ENV === 'production';
  const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

  if (!isProd) {
    console.log('🚧 Running in DEVELOPMENT mode. Spinning up Vite middleware...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log('🚀 Running in PRODUCTION mode. Serving client bundle...');
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`===============================================`);
    console.log(`📊 StudyFlow server listening at host 0.0.0.0:${PORT}`);
    console.log(`===============================================`);
  });
}

// Start execution
startServer().catch((err) => {
  console.error('Fatal crash on StudyFlow startup:', err);
});
