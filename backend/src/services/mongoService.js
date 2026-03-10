const mongoose = require('mongoose');
const Shipment = require('../models/Shipment');

class MongoService {
  async connect() {
    try {
      await mongoose.connect('mongodb://localhost:27017/medchain');
      console.log('✅ MongoDB connected');
      return true;
    } catch (err) {
      console.error('❌ MongoDB error:', err.message);
      return false;
    }
  }

  async saveShipment(shipmentData) {
    try {
      const shipment = new Shipment(shipmentData);
      await shipment.save();
      return shipment;
    } catch (err) {
      throw err;
    }
  }

  async getShipment(shipmentId) {
    try {
      return await Shipment.findOne({ shipmentId });
    } catch (err) {
      throw err;
    }
  }

  async updateShipment(shipmentId, data) {
    try {
      return await Shipment.findOneAndUpdate({ shipmentId }, data, { new: true });
    } catch (err) {
      throw err;
    }
  }
}

module.exports = new MongoService();
