const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class SimpleDB {
  constructor(filename) {
    this.filepath = path.join(__dirname, '..', 'data', filename);
    this.ensureDataDir();
    this.loadData();
  }

  ensureDataDir() {
    const dataDir = path.dirname(this.filepath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  loadData() {
    try {
      if (fs.existsSync(this.filepath)) {
        this.data = JSON.parse(fs.readFileSync(this.filepath, 'utf8'));
      } else {
        this.data = [];
        this.saveData();
      }
    } catch (error) {
      console.error('Error loading data:', error);
      this.data = [];
    }
  }

  saveData() {
    try {
      fs.writeFileSync(this.filepath, JSON.stringify(this.data, null, 2));
    } catch (error) {
      console.error('Error saving data:', error);
    }
  }

  find(query = {}) {
    return this.data.filter(item => {
      return Object.keys(query).every(key => item[key] === query[key]);
    });
  }

  findOne(query = {}) {
    return this.data.find(item => {
      return Object.keys(query).every(key => item[key] === query[key]);
    });
  }

  findById(id) {
    return this.data.find(item => item._id === id);
  }

  create(item) {
    const newItem = {
      _id: crypto.randomUUID(),
      ...item,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.data.push(newItem);
    this.saveData();
    return newItem;
  }

  update(id, updates) {
    const index = this.data.findIndex(item => item._id === id);
    if (index !== -1) {
      this.data[index] = {
        ...this.data[index],
        ...updates,
        updatedAt: new Date().toISOString()
      };
      this.saveData();
      return this.data[index];
    }
    return null;
  }

  delete(id) {
    const index = this.data.findIndex(item => item._id === id);
    if (index !== -1) {
      const deleted = this.data.splice(index, 1)[0];
      this.saveData();
      return deleted;
    }
    return null;
  }

  count(query = {}) {
    return this.find(query).length;
  }
}

module.exports = SimpleDB;