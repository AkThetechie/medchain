const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// Bid Schema
const bidSchema = new mongoose.Schema({
  bidId: { type: String, unique: true },
  shipmentId: { type: String, required: true, index: true },
  transportFirmId: { type: String, required: true },
  transportFirmName: { type: String },
  price: { type: Number, required: true },
  estimatedDays: { type: Number, required: true },
  vehicleType: { type: String },
  notes: { type: String },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

const Bid = mongoose.models.Bid || mongoose.model('Bid', bidSchema);

// GET /api/bids/shipment/:shipmentId — all bids for a shipment (any authenticated user)
router.get('/shipment/:shipmentId', async (req, res) => {
  try {
    const bids = await Bid.find({ shipmentId: req.params.shipmentId }).sort({ price: 1 });
    console.log('Bids found for', req.params.shipmentId, ':', bids.length);
    res.json({ success: true, bids });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/bids/my — transport provider sees their own bids
router.get('/my', async (req, res) => {
  try {
    if (req.user.role !== 'transport') return res.status(403).json({ error: 'Transport providers only' });
    const bids = await Bid.find({ transportFirmId: req.user.firmId }).sort({ createdAt: -1 });
    res.json({ success: true, bids });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/bids/open — all open shipments available for bidding
router.get('/open', async (req, res) => {
  try {
    if (req.user.role !== 'transport') return res.status(403).json({ error: 'Transport providers only' });
    const mongoose = require('mongoose');
    // Get CREATED shipments directly from collection
    const shipments = await mongoose.connection.collection('shipments')
      .find({ status: 'CREATED' }).sort({ createdAt: -1 }).toArray();
    // Attach bid count to each
    const withBids = await Promise.all(shipments.map(async s => {
      const bidCount = await Bid.countDocuments({ shipmentId: s.shipmentId });
      const myBid = await Bid.findOne({ shipmentId: s.shipmentId, transportFirmId: req.user.firmId });
      return { ...s, bidCount, myBid: myBid || null };
    }));
    res.json({ success: true, shipments: withBids });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/bids — submit a bid
router.post('/', async (req, res) => {
  try {
    if (req.user.role !== 'transport') { console.log('Role check failed, user role:', req.user.role); return res.status(403).json({ error: 'Only transport providers can bid' }); }
    const { shipmentId, price, estimatedDays, vehicleType, notes } = req.body;
    if (!shipmentId || !price || !estimatedDays) return res.status(400).json({ error: 'shipmentId, price, estimatedDays required' });

    // Check if already bid
    const existing = await Bid.findOne({ shipmentId, transportFirmId: req.user.firmId });
    if (existing) return res.status(400).json({ error: 'You have already placed a bid on this shipment' });

    const bid = await Bid.create({
      bidId: `BID-${Date.now()}`,
      shipmentId, price, estimatedDays, vehicleType, notes,
      transportFirmId: req.user.firmId,
      transportFirmName: req.user.firmName || req.user.role
    });

    // Broadcast
    try {
      const wss = req.app.get('wss');
      if (wss) wss.clients.forEach(c => c.readyState === 1 && c.send(JSON.stringify({ event: 'new_bid', data: bid })));
    } catch (e) {}

    res.json({ success: true, bid });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/bids/:bidId/accept — manufacturer accepts a bid
router.put('/:bidId/accept', async (req, res) => {
  try {
    if (!['manufacturer', 'distributor'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Only manufacturers/distributors can accept bids' });
    }
    const bid = await Bid.findOne({ bidId: req.params.bidId });
    if (!bid) return res.status(404).json({ error: 'Bid not found' });

    // Accept this bid
    await Bid.updateOne({ bidId: req.params.bidId }, { status: 'accepted' });
    // Reject all other bids for same shipment
    await Bid.updateMany(
      { shipmentId: bid.shipmentId, bidId: { $ne: req.params.bidId } },
      { status: 'rejected' }
    );
    // Update shipment status to IN_TRANSIT
    try {
      const Shipment = mongoose.model('Shipment');
      await Shipment.updateOne({ shipmentId: bid.shipmentId }, { status: 'IN_TRANSIT', assignedTransport: bid.transportFirmId });
    } catch (e) {}

    // Broadcast
    try {
      global.broadcastUpdate && global.broadcastUpdate({ type: 'BID_ACCEPTED', shipmentId: bid.shipmentId, transportFirm: bid.transportFirmName });
    } catch (e) {}

    res.json({ success: true, message: `Bid accepted — ${bid.transportFirmName} assigned` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/bids/:bidId/reject — reject a specific bid
router.put('/:bidId/reject', async (req, res) => {
  try {
    if (!['manufacturer', 'distributor'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Only manufacturers/distributors can reject bids' });
    }
    await Bid.updateOne({ bidId: req.params.bidId }, { status: 'rejected' });
    res.json({ success: true, message: 'Bid rejected' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
