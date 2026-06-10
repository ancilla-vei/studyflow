import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

// Define DB JSON path
const DATA_DIR = path.join(process.cwd(), 'backend', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Initialize database file if it doesn't exist
function initLocalDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({
      users: [],
      subjects: [],
      sessions: [],
      notes: []
    }, null, 2));
  }
}

// Low-level read/write operations for the JSON database
export const localDb = {
  read: () => {
    initLocalDb();
    try {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(data);
    } catch (e) {
      return { users: [], subjects: [], sessions: [], notes: [] };
    }
  },
  write: (data: any) => {
    initLocalDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  }
};

let mongoConnected = false;

// Connect to MongoDB
export async function connectDB() {
  let mongoUri = process.env.MONGO_URI;

  if (mongoUri) {
    const cleanedUri = mongoUri
      .replace(/mmongodbongodb\.net/gi, 'mongodb.net')
      .replace(/mongodbongodb\.net/gi, 'mongodb.net')
      .replace(/mmongodb\.net/gi, 'mongodb.net');
    
    if (cleanedUri !== mongoUri) {
      console.log('🔮 Auto-correcting typo in MONGO_URI from the environment config to use valid ".mongodb.net" domain.');
      mongoUri = cleanedUri;
    }
  }

  if (!mongoUri || mongoUri.trim() === '' || (mongoUri.includes('localhost') && !mongoConnected)) {
    console.log('⚠️  No external MONGO_URI provided or localhost detected without a running instance.');
    console.log('📂 Falling back to high-performance local file-based database for preview mode.');
    initLocalDb();
    return false;
  }

  try {
    mongoose.set('strictQuery', false);
    await mongoose.connect(mongoUri);
    mongoConnected = true;
    console.log('✅ Connected to MongoDB successfully!');
    return true;
  } catch (error: any) {
    console.error('❌ MongoDB database connection failed:', error.message);
    console.log('📂 Gracefully falling back to high-performance local file-based database.');
    initLocalDb();
    return false;
  }
}

export function isMongoConnected() {
  return mongoConnected && mongoose.connection.readyState === 1;
}
