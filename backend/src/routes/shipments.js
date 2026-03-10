const express = require('express');
const router = express.Router();
const fabricService = require('../services/fabricService');
const mongoService = require('../services/mongoService');

// Create shipment (Manufacturer/Distributor only)
router.post('/', async (req, res) => {
  try {
    if (!['manufacturer', 'distributor'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Only manufacturers/distributors can create shipments' });
    }
    const { shipmentId, origin, destination, tempLimit, description } = req.body;

    // Step 1: Register on blockchain
    let blockchainResult;
    try {
      blockchainResult = await fabricService.createShipment(shipmentId, origin, destination, tempLimit.toString());
      console.log('✅ Shipment registered on blockchain:', shipmentId);
    } catch(blockchainErr) {
      console.error('❌ Blockchain registration failed:', blockchainErr.message);
      return res.status(500).json({ success: false, error: 'Blockchain registration failed: ' + blockchainErr.message });
    }

    // Step 2: Save to MongoDB
    const mongoose = require('mongoose');
    await mongoose.connection.collection('shipments').insertOne({
      shipmentId, origin, destination,
      tempLimit: parseFloat(tempLimit),
      status: 'CREATED',
      description: description || '',
      createdByFirmId: req.user.firmId?.toString(),
      createdByFirmName: req.user.firmName,
      location: '',
      temperature: null,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    const result = { shipmentId, origin, destination, tempLimit, status: 'CREATED', description };
    global.broadcastUpdate({ ...result, type: 'CREATED' });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get shipment - try blockchain first, fallback to MongoDB
router.get('/:id', async (req, res) => {
  try {
    const result = await fabricService.getShipment(req.params.id);
    res.json({ success: true, data: result });
  } catch (err) {
    // Fallback to MongoDB
    try {
      const mongoose = require('mongoose');
      const s = await mongoose.connection.collection('shipments').findOne({ shipmentId: req.params.id });
      if (!s) return res.status(404).json({ success: false, error: 'Shipment not found' });
      res.json({ success: true, data: s });
    } catch (e) {
      res.status(500).json({ success: false, error: e.message });
    }
  }
});

// Update tracking (Transport Provider only)
router.put('/:id/tracking', async (req, res) => {
  try {
    if (req.user.role !== 'transport') {
      return res.status(403).json({ error: 'Only transport providers can update tracking' });
    }
    
    const { location, temperature } = req.body;
    const result = await fabricService.updateTracking(req.params.id, location, temperature);
    
    await mongoService.updateShipment(req.params.id, result);
    global.broadcastUpdate(result);
    
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Confirm delivery (Hospital/Lab only)
router.put('/:id/confirm', async (req, res) => {
  try {
    if (!['hospital', 'lab'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Only hospitals/labs can confirm delivery' });
    }
    
    const { receiver } = req.body;
    const result = await fabricService.confirmDelivery(req.params.id, receiver);
    
    await mongoService.updateShipment(req.params.id, result);
    global.broadcastUpdate(result);
    
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;

// Get all shipments
router.get('/', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const shipments = await mongoose.connection.collection('shipments')
      .find({}).sort({ createdAt: -1 }).toArray();
    res.json({ success: true, shipments });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
