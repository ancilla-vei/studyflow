import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User, { IUser } from '../models/User.ts';
import { isMongoConnected, localDb } from '../config/db.ts';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.ts';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'studyflow_secret_key_12345';

// Helper to generate token
function generateToken(id: string, email: string): string {
  return jwt.sign({ id, email }, JWT_SECRET, { expiresIn: '7d' });
}

// POST /register
router.post('/register', async (req: any, res: Response): Promise<void> => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    res.status(400).json({ message: 'Please enter all fields' });
    return;
  }

  try {
    const normalizedEmail = email.toLowerCase().trim();
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    if (isMongoConnected()) {
      // MongoDB Flow
      const userExists = await User.findOne({ email: normalizedEmail });
      if (userExists) {
        res.status(400).json({ message: 'User already exists with this email' });
        return;
      }

      const newUser = new User({
        name,
        email: normalizedEmail,
        passwordHash
      });

      const savedUser = await newUser.save();
      const token = generateToken(savedUser._id.toString(), savedUser.email);

      res.status(201).json({
        token,
        user: {
          id: savedUser._id.toString(),
          name: savedUser.name,
          email: savedUser.email
        }
      });
    } else {
      // Local JSON DB Flow
      const data = localDb.read();
      const userExists = data.users.find((u: any) => u.email === normalizedEmail);
      if (userExists) {
        res.status(400).json({ message: 'User already exists with this email' });
        return;
      }

      const userId = 'u_' + Math.random().toString(36).substring(2, 11);
      const newUser = {
        id: userId,
        name,
        email: normalizedEmail,
        passwordHash,
        createdAt: new Date().toISOString()
      };

      data.users.push(newUser);
      localDb.write(data);

      const token = generateToken(userId, normalizedEmail);

      res.status(201).json({
        token,
        user: {
          id: userId,
          name,
          email: normalizedEmail
        }
      });
    }
  } catch (err: any) {
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// POST /login
router.post('/login', async (req: any, res: Response): Promise<void> => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ message: 'Please enter all fields' });
    return;
  }

  try {
    const normalizedEmail = email.toLowerCase().trim();

    if (isMongoConnected()) {
      // MongoDB Auth
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        res.status(400).json({ message: 'Invalid credentials' });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        res.status(400).json({ message: 'Invalid credentials' });
        return;
      }

      const token = generateToken(user._id.toString(), user.email);
      res.json({
        token,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email
        }
      });
    } else {
      // Local JSON DB Auth
      const data = localDb.read();
      const user = data.users.find((u: any) => u.email === normalizedEmail);
      if (!user) {
        res.status(400).json({ message: 'Invalid email or password' });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        res.status(400).json({ message: 'Invalid credentials' });
        return;
      }

      const token = generateToken(user.id, user.email);
      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email
        }
      });
    }
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during authentication' });
  }
});

// GET /me
router.get('/me', authMiddleware, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthenticated' });
      return;
    }

    if (isMongoConnected()) {
      // MongoDB
      const user = await User.findById(req.user.id).select('-passwordHash');
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }
      res.json({
        id: user._id.toString(),
        name: user.name,
        email: user.email
      });
    } else {
      // Local JSON DB
      const data = localDb.read();
      const user = data.users.find((u: any) => u.id === req.user?.id);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }
      res.json({
        id: user.id,
        name: user.name,
        email: user.email
      });
    }
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /profile - Update user name, email, or password
router.put('/profile', authMiddleware, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { name, email, password } = req.body;
  const userId = req.user?.id;

  try {
    const normalizedEmail = email ? email.toLowerCase().trim() : undefined;
    let passwordHash: string | undefined;

    if (password && password.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      passwordHash = await bcrypt.hash(password, salt);
    }

    if (isMongoConnected()) {
      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      if (normalizedEmail && normalizedEmail !== user.email) {
        const emailExists = await User.findOne({ email: normalizedEmail });
        if (emailExists) {
          res.status(400).json({ message: 'Email address is already taken' });
          return;
        }
        user.email = normalizedEmail;
      }

      if (name) user.name = name;
      if (passwordHash) user.passwordHash = passwordHash;

      const updatedUser = await user.save();
      res.json({
        id: updatedUser._id.toString(),
        name: updatedUser.name,
        email: updatedUser.email
      });
    } else {
      const data = localDb.read();
      const index = data.users.findIndex((u: any) => u.id === userId);
      if (index === -1) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      const user = data.users[index];

      if (normalizedEmail && normalizedEmail !== user.email) {
        const emailExists = data.users.find((u: any) => u.email === normalizedEmail);
        if (emailExists) {
          res.status(400).json({ message: 'Email address is already taken' });
          return;
        }
        user.email = normalizedEmail;
      }

      if (name) user.name = name;
      if (passwordHash) user.passwordHash = passwordHash;

      data.users[index] = user;
      localDb.write(data);

      res.json({
        id: user.id,
        name: user.name,
        email: user.email
      });
    }
  } catch (err: any) {
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
