import mongoose, { Schema, Document } from 'mongoose';

export interface ISubject extends Document {
  title: string;
  color: string;
  targetHours: number;
  completedHours: number;
  userId: mongoose.Types.ObjectId | string;
  createdAt: Date;
}

const SubjectSchema: Schema = new Schema({
  title: { type: String, required: true },
  color: { type: String, required: true, default: '#3B82F6' }, // Hex or Tailwind class
  targetHours: { type: Number, required: true, default: 10 },
  completedHours: { type: Number, required: true, default: 0 },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

export default (mongoose.models.Subject || mongoose.model<ISubject>('Subject', SubjectSchema)) as any;
