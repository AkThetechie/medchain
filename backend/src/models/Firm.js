const mongoose = require('mongoose');

const firmSchema = new mongoose.Schema({
  firmId: { type: String, unique: true },
  firmName: String,
  firmType: { 
    type: String, 
    enum: ['manufacturer', 'distributor', 'hospital', 'lab', 'transport', 'admin']
  },
  address: String,
  city: String,
  country: String,
  contactPerson: String,
  contactEmail: String,
  contactPhone: String,
  licenseNumber: String,
  registrationDate: { type: Date, default: Date.now },
  isApproved: { type: Boolean, default: false },
  reputation: { type: Number, default: 5.0 },
  totalDeliveries: { type: Number, default: 0 },
  successfulDeliveries: { type: Number, default: 0 }
});

module.exports = mongoose.model('Firm', firmSchema);
