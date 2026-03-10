const express = require('express');
const router = express.Router();
const Firm = require('../models/Firm');
const authMiddleware = require('../middleware/auth');

const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Get all pending firms
router.get('/firms/pending', authMiddleware, adminOnly, async (req, res) => {
  try {
    const firms = await Firm.find({ isApproved: false });
    res.json({ success: true, data: firms });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all firms
router.get('/firms', authMiddleware, adminOnly, async (req, res) => {
  try {
    const firms = await Firm.find({});
    res.json({ success: true, data: firms });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Approve firm - search by firmId string OR _id
router.put('/firms/:firmId/approve', authMiddleware, adminOnly, async (req, res) => {
  try {
    const firm = await Firm.findOneAndUpdate(
      { $or: [{ firmId: req.params.firmId }, { _id: req.params.firmId.match(/^[0-9a-fA-F]{24}$/) ? req.params.firmId : null }] },
      { isApproved: true, approvedBy: req.user.userId, approvalDate: new Date() },
      { new: true }
    );
    if (!firm) return res.status(404).json({ error: 'Firm not found' });
    res.json({ success: true, message: `Firm ${firm.firmName} approved`, data: firm });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reject firm - search by firmId string OR _id
router.put('/firms/:firmId/reject', authMiddleware, adminOnly, async (req, res) => {
  try {
    const firm = await Firm.findOneAndDelete(
      { $or: [{ firmId: req.params.firmId }, { _id: req.params.firmId.match(/^[0-9a-fA-F]{24}$/) ? req.params.firmId : null }] }
    );
    if (!firm) return res.status(404).json({ error: 'Firm not found' });
    res.json({ success: true, message: `Firm ${firm.firmName} rejected`, data: firm });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
