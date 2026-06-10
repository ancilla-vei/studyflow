import mongoose, { Schema, Document } from 'mongoose';

export interface IStudySession extends Document {
  subject: string; // Title or ID of Subject
  duration: number; // Duration in seconds
  type: 'focus' | 'break';
  userId: mongoose.Types.ObjectId | string;
  notes?: string;
  createdAt: Date;
}

const StudySessionSchema: Schema = new Schema({
  subject: { type: String, required: true },
  duration: { type: Number, required: true }, // duration of pomodoro session in seconds
  type: { type: String, enum: ['focus', 'break'], required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

export default (mongoose.models.StudySession || mongoose.model<IStudySession>('StudySession', StudySessionSchema)) as any;
