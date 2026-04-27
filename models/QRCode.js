const SimpleDB = require('../simple-db');

const db = new SimpleDB('qrcodes.json');

class QRCode {
  static async find(query = {}) {
    let results = db.data;

    // Handle $or queries
    if (query.$or) {
      results = results.filter(item => {
        return query.$or.some(orQuery => {
          return Object.keys(orQuery).every(key => item[key] === orQuery[key]);
        });
      });
      delete query.$or;
    }

    // Handle regex queries
    if (query.content && query.content.$regex) {
      const regex = new RegExp(query.content.$regex, query.content.$options || '');
      results = results.filter(item => regex.test(item.content));
      delete query.content;
    }

    // Apply remaining filters
    results = results.filter(item => {
      return Object.keys(query).every(key => item[key] === query[key]);
    });

    return results;
  }

  static async findOne(query) {
    return db.findOne(query);
  }

  static async findById(id) {
    return db.findById(id);
  }

  static async create(qrData) {
    return db.create(qrData);
  }

  static async findOneAndDelete(query) {
    const item = db.findOne(query);
    if (item) {
      return db.delete(item._id);
    }
    return null;
  }

  static async countDocuments(query = {}) {
    return db.count(query);
  }

  async save() {
    if (this._id) {
      return db.update(this._id, this);
    } else {
      const saved = db.create(this);
      this._id = saved._id;
      return saved;
    }
  }

  toObject() {
    return { ...this };
  }
}

// Constructor for creating new QR codes
function createQRCode(qrData) {
  const qr = Object.assign(Object.create(QRCode.prototype), qrData);
  return qr;
}

module.exports = createQRCode;