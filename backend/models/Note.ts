import mongoose, { Schema, Document } from 'mongoose';

export interface INote extends Document {
  title: string;
  content: string;
  link?: string;
  linkTitle?: string;
  pdfFile?: string; // Stored filename
  subject?: string; // Subject associated with the note
  tags: string[];
  userId: mongoose.Types.ObjectId | string;
  createdAt: Date;
}

const NoteSchema: Schema = new Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  link: { type: String, default: '' },
  linkTitle: { type: String, default: '' },
  pdfFile: { type: String, default: '' },
  subject: { type: String, default: 'General' },
  tags: { type: [String], default: [] },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

export default (mongoose.models.Note || mongoose.model<INote>('Note', NoteSchema)) as any;
