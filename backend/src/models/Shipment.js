const mongoose = require('mongoose');

const shipmentSchema = new mongoose.Schema({
  shipmentId: { type: String, unique: true },
  origin: String,
  destination: String,
  tempLimit: Number,
  status: String,
  location: String,
  temperature: Number,
  receiver: String,
  timestamp: Date,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Shipment', shipmentSchema);
