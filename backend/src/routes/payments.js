const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// Payment Schema
const paymentSchema = new mongoose.Schema({
  paymentId: { type: String, unique: true },
  shipmentId: { type: String, required: true, index: true },
  bidId: { type: String },
  manufacturerFirmId: { type: String },
  manufacturerFirmName: { type: String },
  transportFirmId: { type: String },
  transportFirmName: { type: String },
  amount: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['escrowed', 'pending_release', 'released', 'refunded'], 
    default: 'escrowed' 
  },
  transportConfirmed: { type: Boolean, default: false },
  hospitalConfirmed: { type: Boolean, default: false },
  transportConfirmedAt: { type: Date },
  hospitalConfirmedAt: { type: Date },
  releasedAt: { type: Date },
  escrowedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);

// POST /api/payments/escrow — lock payment when bid is accepted
router.post('/escrow', async (req, res) => {
  try {
    if (!['manufacturer', 'distributor'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Only manufacturers can escrow payments' });
    }
    const { shipmentId, bidId, amount, transportFirmId, transportFirmName } = req.body;
    if (!shipmentId || !amount) return res.status(400).json({ error: 'shipmentId and amount required' });

    // Check if payment already escrowed
    const existing = await Payment.findOne({ shipmentId });
    if (existing) return res.status(400).json({ error: 'Payment already escrowed for this shipment' });

    const payment = await Payment.create({
      paymentId: `PAY-${Date.now()}`,
      shipmentId, bidId, amount,
      manufacturerFirmId: req.user.firmId,
      manufacturerFirmName: req.user.firmName,
      transportFirmId, transportFirmName,
      status: 'escrowed',
      escrowedAt: new Date()
    });

    // Broadcast
    try { global.broadcastUpdate && global.broadcastUpdate({ type: 'PAYMENT_ESCROWED', shipmentId, amount }); } catch(e){}

    res.json({ success: true, payment, message: `₹${amount} locked in escrow for ${transportFirmName}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/payments/:shipmentId/confirm-transport — transport confirms delivery
router.put('/:shipmentId/confirm-transport', async (req, res) => {
  try {
    if (req.user.role !== 'transport') return res.status(403).json({ error: 'Transport only' });

    const payment = await Payment.findOne({ shipmentId: req.params.shipmentId });
    if (!payment) return res.status(404).json({ error: 'No payment found for this shipment' });
    if (payment.status === 'released') return res.status(400).json({ error: 'Payment already released' });

    payment.transportConfirmed = true;
    payment.transportConfirmedAt = new Date();

    // Check if both confirmed
    if (payment.transportConfirmed && payment.hospitalConfirmed) {
      payment.status = 'released';
      payment.releasedAt = new Date();
      try { global.broadcastUpdate && global.broadcastUpdate({ type: 'PAYMENT_RELEASED', shipmentId: req.params.shipmentId, amount: payment.amount, transportFirm: payment.transportFirmName }); } catch(e){}
    } else {
      payment.status = 'pending_release';
    }

    await payment.save();
    res.json({ 
      success: true, payment,
      message: payment.status === 'released' 
        ? `✅ Payment of ₹${payment.amount} released to ${payment.transportFirmName}!`
        : '⏳ Transport confirmed — waiting for hospital confirmation'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/payments/:shipmentId/confirm-hospital — hospital confirms delivery
router.put('/:shipmentId/confirm-hospital', async (req, res) => {
  try {
    if (!['hospital', 'laboratory'].includes(req.user.role)) return res.status(403).json({ error: 'Hospital/Lab only' });

    const payment = await Payment.findOne({ shipmentId: req.params.shipmentId });
    if (!payment) return res.status(404).json({ error: 'No payment found for this shipment' });
    if (payment.status === 'released') return res.status(400).json({ error: 'Payment already released' });

    payment.hospitalConfirmed = true;
    payment.hospitalConfirmedAt = new Date();

    // Check if both confirmed
    if (payment.transportConfirmed && payment.hospitalConfirmed) {
      payment.status = 'released';
      payment.releasedAt = new Date();
      try { global.broadcastUpdate && global.broadcastUpdate({ type: 'PAYMENT_RELEASED', shipmentId: req.params.shipmentId, amount: payment.amount, transportFirm: payment.transportFirmName }); } catch(e){}
    } else {
      payment.status = 'pending_release';
    }

    await payment.save();
    res.json({ 
      success: true, payment,
      message: payment.status === 'released'
        ? `✅ Payment of ₹${payment.amount} released to ${payment.transportFirmName}!`
        : '⏳ Hospital confirmed — waiting for transport confirmation'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/payments/:shipmentId — get payment status
router.get('/:shipmentId', async (req, res) => {
  try {
    const payment = await Payment.findOne({ shipmentId: req.params.shipmentId });
    if (!payment) return res.status(404).json({ error: 'No payment found' });
    res.json({ success: true, payment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/payments/firm/all — get all payments for logged in firm
router.get('/firm/all', async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'transport') query.transportFirmId = req.user.firmId?.toString();
    else if (['manufacturer','distributor'].includes(req.user.role)) query.manufacturerFirmId = req.user.firmId?.toString();
    const payments = await Payment.find(query).sort({ createdAt: -1 });
    res.json({ success: true, payments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
