const SimpleDB = require('../simple-db');
const bcrypt = require('bcryptjs');

const db = new SimpleDB('users.json');

class User {
  static async findOne(query) {
    return db.findOne(query);
  }

  static async findById(id) {
    return db.findById(id);
  }

  static async create(userData) {
    // Check if user already exists
    const existing = db.findOne({
      $or: [{ email: userData.email }, { username: userData.username }]
    });
    if (existing) {
      throw new Error('User already exists');
    }

    return db.create(userData);
  }

  static async findByIdAndUpdate(id, updates) {
    return db.update(id, updates);
  }

  async save() {
    if (this._id) {
      // Update existing
      return db.update(this._id, this);
    } else {
      // Create new
      const saved = db.create(this);
      this._id = saved._id;
      return saved;
    }
  }

  comparePassword(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
  }

  toJSON() {
    const userObject = { ...this };
    delete userObject.password;
    return userObject;
  }
}

// Constructor for creating new users
function createUser(userData) {
  const user = Object.assign(Object.create(User.prototype), userData);
  return user;
}

module.exports = createUser;