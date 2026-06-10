import { Router, Response } from 'express';
import StudySession from '../models/StudySession.ts';
import Subject from '../models/Subject.ts';
import { isMongoConnected, localDb } from '../config/db.ts';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.ts';

const router = Router();

router.use(authMiddleware);

// GET /api/sessions - Get all sessions
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (isMongoConnected()) {
      const sessions = await StudySession.find({ userId }).sort({ createdAt: -1 });
      res.json(sessions);
    } else {
      const data = localDb.read();
      const sessions = data.sessions
        .filter((s: any) => s.userId === userId)
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      res.json(sessions);
    }
  } catch (err: any) {
    console.error('Fetch sessions error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/sessions - Log a new Pomodoro session
router.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { subject, duration, type, notes } = req.body;

  if (!subject || !duration || !type) {
    res.status(400).json({ message: 'Subject, duration, and type are required' });
    return;
  }

  try {
    const userId = req.user?.id;
    const numericDuration = Number(duration); // duration in seconds
    const hoursAdded = numericDuration / 3600; // convert seconds to fractional hours

    if (isMongoConnected()) {
      // 1. Save focus/break session
      const newSession = new StudySession({
        subject,
        duration: numericDuration,
        type,
        userId,
        notes: notes || ''
      });
      const savedSession = await newSession.save();

      // 2. If focus session, increment completedHours on Subject (match by title or ID)
      if (type === 'focus') {
        // Try searching by ID first, then by title
        let matchingSubject = await Subject.findOne({ _id: subject, userId });
        if (!matchingSubject) {
          matchingSubject = await Subject.findOne({ title: subject, userId });
        }

        if (matchingSubject) {
          matchingSubject.completedHours = Number((matchingSubject.completedHours + hoursAdded).toFixed(2));
          await matchingSubject.save();
        }
      }

      res.status(201).json(savedSession);
    } else {
      // JSON DB fallback
      const data = localDb.read();
      const sessionId = 'ses_' + Math.random().toString(36).substring(2, 11);
      
      const newSession = {
        id: sessionId,
        _id: sessionId,
        subject,
        duration: numericDuration,
        type,
        userId,
        notes: notes || '',
        createdAt: new Date().toISOString()
      };

      data.sessions.push(newSession);

      // 2. If focus session, increment completedHours on Subject in JSON
      if (type === 'focus') {
        const subIndex = data.subjects.findIndex(
          (s: any) => (s.id === subject || s.title === subject) && s.userId === userId
        );
        if (subIndex !== -1) {
          const currentHours = data.subjects[subIndex].completedHours || 0;
          data.subjects[subIndex].completedHours = Number((currentHours + hoursAdded).toFixed(2));
        }
      }

      localDb.write(data);
      res.status(201).json(newSession);
    }
  } catch (err: any) {
    console.error('Create session error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
