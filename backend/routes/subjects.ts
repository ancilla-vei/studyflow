import { Router, Response } from 'express';
import Subject from '../models/Subject.ts';
import { isMongoConnected, localDb } from '../config/db.ts';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.ts';

const router = Router();

// Apply authMiddleware to all routes below
router.use(authMiddleware);

// GET /api/subjects - Get all subjects
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (isMongoConnected()) {
      const subjects = await Subject.find({ userId });
      res.json(subjects);
    } else {
      const data = localDb.read();
      const subjects = data.subjects.filter((s: any) => s.userId === userId);
      res.json(subjects);
    }
  } catch (err: any) {
    console.error('Fetch subjects error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/subjects - Create a new subject
router.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { title, color, targetHours, completedHours } = req.body;

  if (!title) {
    res.status(400).json({ message: 'Title is required' });
    return;
  }

  try {
    const userId = req.user?.id;
    if (isMongoConnected()) {
      const newSubject = new Subject({
        title,
        color: color || '#3B82F6',
        targetHours: targetHours !== undefined ? Number(targetHours) : 10,
        completedHours: completedHours !== undefined ? Number(completedHours) : 0,
        userId
      });
      const savedSubject = await newSubject.save();
      res.status(201).json(savedSubject);
    } else {
      const data = localDb.read();
      const subjectId = 's_' + Math.random().toString(36).substring(2, 11);
      const newSubject = {
        id: subjectId,
        _id: subjectId, // duplicate for schema compatibility
        title,
        color: color || '#3B82F6',
        targetHours: targetHours !== undefined ? Number(targetHours) : 10,
        completedHours: completedHours !== undefined ? Number(completedHours) : 0,
        userId,
        createdAt: new Date().toISOString()
      };
      data.subjects.push(newSubject);
      localDb.write(data);
      res.status(201).json(newSubject);
    }
  } catch (err: any) {
    console.error('Create subject error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/subjects/:id - Update progress or details
router.put('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { title, color, targetHours, completedHours } = req.body;
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    if (isMongoConnected()) {
      const subject = await Subject.findOne({ _id: id, userId });
      if (!subject) {
        res.status(404).json({ message: 'Subject not found or unauthorized' });
        return;
      }

      if (title !== undefined) subject.title = title;
      if (color !== undefined) subject.color = color;
      if (targetHours !== undefined) subject.targetHours = Number(targetHours);
      if (completedHours !== undefined) subject.completedHours = Number(completedHours);

      const updated = await subject.save();
      res.json(updated);
    } else {
      const data = localDb.read();
      const index = data.subjects.findIndex((s: any) => s.id === id && s.userId === userId);
      if (index === -1) {
        res.status(404).json({ message: 'Subject not found or unauthorized' });
        return;
      }

      const subject = data.subjects[index];
      if (title !== undefined) subject.title = title;
      if (color !== undefined) subject.color = color;
      if (targetHours !== undefined) subject.targetHours = Number(targetHours);
      if (completedHours !== undefined) subject.completedHours = Number(completedHours);

      data.subjects[index] = subject;
      localDb.write(data);
      res.json(subject);
    }
  } catch (err: any) {
    console.error('Update subject error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/subjects/:id - Delete a subject
router.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const userId = req.user?.id;

  try {
    if (isMongoConnected()) {
      const subject = await Subject.findOneAndDelete({ _id: id, userId });
      if (!subject) {
        res.status(404).json({ message: 'Subject not found or unauthorized' });
        return;
      }
      res.json({ message: 'Subject deleted successfully' });
    } else {
      const data = localDb.read();
      const index = data.subjects.findIndex((s: any) => s.id === id && s.userId === userId);
      if (index === -1) {
        res.status(404).json({ message: 'Subject not found or unauthorized' });
        return;
      }
      data.subjects.splice(index, 1);
      localDb.write(data);
      res.json({ message: 'Subject deleted successfully' });
    }
  } catch (err: any) {
    console.error('Delete subject error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
