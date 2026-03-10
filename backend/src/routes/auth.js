const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcryptjs = require('bcryptjs');
const User = require('../models/User');
const Firm = require('../models/Firm');

// Register Firm
router.post('/register-firm', async (req, res) => {
  try {
    const { firmName, firmType, address, city, contactPerson, contactEmail, contactPhone, licenseNumber } = req.body;
    
    let firm = await Firm.findOne({ licenseNumber });
    if (firm) return res.status(400).json({ error: 'Firm already registered' });
    
    firm = new Firm({
      firmId: `FIRM-${Date.now()}`,
      firmName,
      firmType,
      address,
      city,
      contactPerson,
      contactEmail,
      contactPhone,
      licenseNumber,
      isApproved: false
    });
    await firm.save();
    
    res.json({ 
      success: true, 
      message: 'Firm registered. Awaiting admin approval.',
      firmId: firm._id 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Register User (with Firm)
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, firmId, role } = req.body;
    
    // Verify firm exists
    const firm = await Firm.findById(firmId);
    if (!firm) return res.status(400).json({ error: 'Firm not found' });
    if (!firm.isApproved) return res.status(400).json({ error: 'Firm not approved yet' });
    
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ error: 'User exists' });
    
    user = new User({ email, password, name, firmId, role });
    await user.save();
    
    const token = jwt.sign({ 
      id: user._id, 
      role: user.role,
      firmId: user.firmId,
      firmName: firm.firmName 
    }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
    
    res.json({ 
      success: true, 
      token, 
      user: { 
        id: user._id, 
        email, 
        name, 
        role,
        firmId: firm._id,
        firmName: firm.firmName 
      } 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email }).populate('firmId');
    if (!user) return res.status(400).json({ error: 'User not found' });
    
    const isMatch = await bcryptjs.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: 'Invalid password' });
    
    const token = jwt.sign({ 
      id: user._id, 
      role: user.role,
      firmId: user.firmId._id,
      firmName: user.firmId.firmName 
    }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
    
    res.json({ 
      success: true, 
      token, 
      user: { 
        id: user._id, 
        email, 
        name: user.name, 
        role: user.role,
        firmId: user.firmId._id,
        firmName: user.firmId.firmName 
      } 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get firm details
router.get('/firm/:firmId', async (req, res) => {
  try {
    const firm = await Firm.findById(req.params.firmId);
    if (!firm) return res.status(404).json({ error: 'Firm not found' });
    res.json({ success: true, data: firm });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
