const mongoose = require('mongoose');
const bcryptjs = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  name: String,
  firmId: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
  role: { 
    type: String, 
    enum: ['admin', 'manufacturer', 'distributor', 'hospital', 'lab', 'transport'],
    required: true 
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcryptjs.hash(this.password, 10);
  next();
});

module.exports = mongoose.model('User', userSchema);
