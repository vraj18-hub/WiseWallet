import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const USE_MONGODB = !!process.env.MONGODB_URI;
const DATA_DIR = path.resolve('.data');

if (!USE_MONGODB && !fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Simple JSON File Database Implementation
class JsonModel {
  constructor(name) {
    this.name = name;
    this.filePath = path.join(DATA_DIR, `${name}.json`);
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify([], null, 2));
    }
  }

  async read() {
    try {
      const data = await fs.promises.readFile(this.filePath, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      return [];
    }
  }

  async write(data) {
    await fs.promises.writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  async find(query = {}) {
    const items = await this.read();
    return items.filter(item => {
      for (const key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
  }

  async findOne(query = {}) {
    const items = await this.read();
    return items.find(item => {
      for (const key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    }) || null;
  }

  async findById(id) {
    const items = await this.read();
    return items.find(item => item._id === id) || null;
  }

  async create(data) {
    const items = await this.read();
    const newItem = {
      _id: Math.random().toString(36).substring(2, 11) + Date.now().toString(36),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...data
    };
    items.push(newItem);
    await this.write(items);
    return newItem;
  }

  async findByIdAndUpdate(id, update, options = {}) {
    const items = await this.read();
    const index = items.findIndex(item => item._id === id);
    if (index === -1) return null;
    
    const fieldsToUpdate = update.$set ? update.$set : update;
    
    items[index] = {
      ...items[index],
      ...fieldsToUpdate,
      updatedAt: new Date().toISOString()
    };
    await this.write(items);
    return items[index];
  }

  async updateOne(query, update) {
    const items = await this.read();
    const index = items.findIndex(item => {
      for (const key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
    if (index === -1) return { nModified: 0 };
    
    const fieldsToUpdate = update.$set ? update.$set : update;
    items[index] = {
      ...items[index],
      ...fieldsToUpdate,
      updatedAt: new Date().toISOString()
    };
    await this.write(items);
    return { nModified: 1 };
  }

  async findByIdAndDelete(id) {
    const items = await this.read();
    const index = items.findIndex(item => item._id === id);
    if (index === -1) return null;
    const deleted = items.splice(index, 1)[0];
    await this.write(items);
    return deleted;
  }

  async deleteMany(query = {}) {
    const items = await this.read();
    const originalLength = items.length;
    const remaining = items.filter(item => {
      for (const key in query) {
        if (item[key] === query[key]) return false;
      }
      return true;
    });
    await this.write(remaining);
    return { deletedCount: originalLength - remaining.length };
  }
}

// Database Connection Manager
export const connectDB = async () => {
  if (USE_MONGODB) {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('MongoDB connected successfully.');
    } catch (err) {
      console.error('MongoDB connection failed. Falling back to local JSONDB mode.', err);
      process.env.MONGODB_URI = ''; // Clear it to force fallback
    }
  } else {
    console.log('Running in JSON Database mode. Data stored locally in backend/.data/');
  }
};

// Create Model factory
export const createModel = (name, schemaDefinition) => {
  if (process.env.MONGODB_URI) {
    const schema = new mongoose.Schema(schemaDefinition, { timestamps: true });
    return mongoose.model(name, schema);
  } else {
    return new JsonModel(name);
  }
};
