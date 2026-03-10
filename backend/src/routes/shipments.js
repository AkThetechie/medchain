const express = require('express');
const router = express.Router();
const fabricService = require('../services/fabricService');
const mongoService = require('../services/mongoService');

// Create shipment (Manufacturer/Distributor only)
router.post('/', async (req, res) => {
  try {
    // Check if user is manufacturer or distributor
    if (!['manufacturer', 'distributor'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Only manufacturers/distributors can create shipments' });
    }
    
    const { shipmentId, origin, destination, tempLimit } = req.body;
    const result = await fabricService.createShipment(shipmentId, origin, destination, tempLimit);
    
    // Save with firm ID for access control
    await mongoService.saveShipment({
      ...result,
      createdByFirmId: req.user.firmId,
      createdByFirmName: req.user.firmName
    });
    
    global.broadcastUpdate(result);
    
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get shipment (Only authorized firms can view)
router.get('/:id', async (req, res) => {
  try {
    const result = await fabricService.getShipment(req.params.id);
    
    // Check if user's firm is authorized to view this shipment
    // (Could be created by their firm, or recipient, etc.)
    // For now, allow all authenticated users to view
    
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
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
