import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Note from '../models/Note.ts';
import { isMongoConnected, localDb } from '../config/db.ts';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.ts';

const router = Router();

// Ensure upload folder exists
const UPLOADS_DIR = path.join(process.cwd(), 'backend', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Multer filter: only PDFs
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF documents are allowed!') as any, false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB Limit
});

// 1. GET /file/:filename — serve uploaded PDF (Public endpoint, but can be locked. We serve it statically)
router.get('/file/:filename', (req: any, res: Response) => {
  const { filename } = req.params;
  const filePath = path.join(UPLOADS_DIR, filename);

  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ message: 'File not found' });
  }
});

// Protect all subsequent endpoints
router.use(authMiddleware);

// 2. GET /api/notes — Get all user notes
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (isMongoConnected()) {
      const notes = await Note.find({ userId }).sort({ createdAt: -1 });
      res.json(notes);
    } else {
      const data = localDb.read();
      const notes = data.notes
        .filter((n: any) => n.userId === userId)
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      res.json(notes);
    }
  } catch (err: any) {
    console.error('Fetch notes error:', err);
    res.status(500).json({ message: 'Server error fetching notes' });
  }
});

// 3. POST /api/notes — Create a note with optional PDF upload
// We wrap in upload.single('pdfFile')
router.post('/', upload.single('pdfFile'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { title, content, link, linkTitle, subject, tags } = req.body;

    if (!title || !content) {
      res.status(400).json({ message: 'Title and content are required' });
      return;
    }

    // Process tags since they might be sent as string array or JSON string or comma-separated string
    let parsedTags: string[] = [];
    if (tags) {
      if (typeof tags === 'string') {
        try {
          parsedTags = JSON.parse(tags);
        } catch {
          parsedTags = tags.split(',').map(t => t.trim()).filter(Boolean);
        }
      } else if (Array.isArray(tags)) {
        parsedTags = tags;
      }
    }

    const pdfFile = req.file ? req.file.filename : '';

    if (isMongoConnected()) {
      const newNote = new Note({
        title,
        content,
        link: link || '',
        linkTitle: linkTitle || '',
        pdfFile,
        subject: subject || 'General',
        tags: parsedTags,
        userId
      });

      const savedNote = await newNote.save();
      res.status(201).json(savedNote);
    } else {
      const data = localDb.read();
      const noteId = 'n_' + Math.random().toString(36).substring(2, 11);
      
      const newNote = {
        id: noteId,
        _id: noteId,
        title,
        content,
        link: link || '',
        linkTitle: linkTitle || '',
        pdfFile,
        subject: subject || 'General',
        tags: parsedTags,
        userId,
        createdAt: new Date().toISOString()
      };

      data.notes.push(newNote);
      localDb.write(data);
      res.status(201).json(newNote);
    }
  } catch (err: any) {
    console.error('Create note error:', err);
    res.status(500).json({ message: err.message || 'Server error creating note' });
  }
});

// 4. PUT /api/notes/:id — Update progress or details (with optional PDF update)
router.put('/:id', upload.single('pdfFile'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const { title, content, link, linkTitle, subject, tags } = req.body;

    // Process tags
    let parsedTags: string[] = [];
    if (tags) {
      if (typeof tags === 'string') {
        try {
          parsedTags = JSON.parse(tags);
        } catch {
          parsedTags = tags.split(',').map(t => t.trim()).filter(Boolean);
        }
      } else if (Array.isArray(tags)) {
        parsedTags = tags;
      }
    }

    const pdfFile = req.file ? req.file.filename : undefined;

    if (isMongoConnected()) {
      const note = await Note.findOne({ _id: id, userId });
      if (!note) {
        res.status(404).json({ message: 'Note not found or unauthorized' });
        return;
      }

      if (title !== undefined) note.title = title;
      if (content !== undefined) note.content = content;
      if (link !== undefined) note.link = link;
      if (linkTitle !== undefined) note.linkTitle = linkTitle;
      if (subject !== undefined) note.subject = subject;
      if (tags !== undefined) note.tags = parsedTags;
      
      // Delete old file if dynamic override occurs
      if (pdfFile !== undefined) {
        if (note.pdfFile && note.pdfFile !== pdfFile) {
          const oldFilePath = path.join(UPLOADS_DIR, note.pdfFile);
          if (fs.existsSync(oldFilePath)) {
            try { fs.unlinkSync(oldFilePath); } catch (e) {}
          }
        }
        note.pdfFile = pdfFile;
      }

      const updated = await note.save();
      res.json(updated);
    } else {
      const data = localDb.read();
      const index = data.notes.findIndex((n: any) => n.id === id && n.userId === userId);
      if (index === -1) {
        res.status(404).json({ message: 'Note not found or unauthorized' });
        return;
      }

      const note = data.notes[index];
      if (title !== undefined) note.title = title;
      if (content !== undefined) note.content = content;
      if (link !== undefined) note.link = link;
      if (linkTitle !== undefined) note.linkTitle = linkTitle;
      if (subject !== undefined) note.subject = subject;
      if (tags !== undefined) note.tags = parsedTags;
      
      if (pdfFile !== undefined) {
        if (note.pdfFile && note.pdfFile !== pdfFile) {
          const oldFilePath = path.join(UPLOADS_DIR, note.pdfFile);
          if (fs.existsSync(oldFilePath)) {
            try { fs.unlinkSync(oldFilePath); } catch (e) {}
          }
        }
        note.pdfFile = pdfFile;
      }

      data.notes[index] = note;
      localDb.write(data);
      res.json(note);
    }
  } catch (err: any) {
    console.error('Update note error:', err);
    res.status(500).json({ message: 'Server error updating note' });
  }
});

// 5. DELETE /api/notes/:id — Delete a note
router.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    if (isMongoConnected()) {
      const note = await Note.findOne({ _id: id, userId });
      if (!note) {
        res.status(404).json({ message: 'Note not found or unauthorized' });
        return;
      }

      // Delete associated PDF file from disk
      if (note.pdfFile) {
        const docPath = path.join(UPLOADS_DIR, note.pdfFile);
        if (fs.existsSync(docPath)) {
          try { fs.unlinkSync(docPath); } catch (e) {}
        }
      }

      await Note.deleteOne({ _id: id });
      res.json({ message: 'Note deleted successfully' });
    } else {
      const data = localDb.read();
      const index = data.notes.findIndex((n: any) => n.id === id && n.userId === userId);
      if (index === -1) {
        res.status(404).json({ message: 'Note not found or unauthorized' });
        return;
      }

      const note = data.notes[index];
      if (note.pdfFile) {
        const docPath = path.join(UPLOADS_DIR, note.pdfFile);
        if (fs.existsSync(docPath)) {
          try { fs.unlinkSync(docPath); } catch (e) {}
        }
      }

      data.notes.splice(index, 1);
      localDb.write(data);
      res.json({ message: 'Note deleted successfully' });
    }
  } catch (err: any) {
    console.error('Delete note error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
