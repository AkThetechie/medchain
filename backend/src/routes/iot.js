const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const mongoose = require('mongoose');

// IoT Reading Schema
const iotSchema = new mongoose.Schema({
  shipmentId: { type: String, required: true, index: true },
  deviceId: { type: String, default: 'ESP32-001' },
  temperature: { type: Number, required: true },
  humidity: { type: Number },
  latitude: { type: Number },
  longitude: { type: Number },
  altitude: { type: Number },
  batteryLevel: { type: Number },
  signalStrength: { type: Number },
  status: { type: String, enum: ['normal', 'violation'], default: 'normal' },
  recordedAt: { type: Date, default: Date.now }
});

const IoTReading = mongoose.models.IoTReading || mongoose.model('IoTReading', iotSchema);

// POST /api/iot/update — ESP32 sends sensor data
router.post('/update', auth, async (req, res) => {
  try {
    const {
      shipmentId, temperature, humidity,
      latitude, longitude, altitude,
      batteryLevel, signalStrength, deviceId, timestamp
    } = req.body;

    if (!shipmentId || temperature === undefined) {
      return res.status(400).json({ error: 'shipmentId and temperature are required' });
    }

    // Check temperature violation against shipment limit
    let status = 'normal';
    let tempLimit = null;

    try {
      const Shipment = mongoose.model('Shipment');
      const shipment = await Shipment.findOne({ shipmentId });
      if (shipment && shipment.tempLimit !== undefined) {
        tempLimit = shipment.tempLimit;
        if (temperature > tempLimit) {
          status = 'violation';
          // Update shipment status
          await Shipment.updateOne(
            { shipmentId },
            { $set: { status: 'TEMP_VIOLATION', temperature, location: `${latitude},${longitude}` } }
          );
        } else {
          await Shipment.updateOne(
            { shipmentId },
            { $set: { temperature, location: `${latitude},${longitude}` } }
          );
        }
      }
    } catch (e) {
      console.log('Shipment model not found, continuing...');
    }

    // Save IoT reading
    const reading = await IoTReading.create({
      shipmentId, deviceId: deviceId || 'ESP32-001',
      temperature, humidity, latitude, longitude, altitude,
      batteryLevel, signalStrength, status,
      recordedAt: timestamp ? new Date(timestamp) : new Date()
    });

    // Broadcast via WebSocket if available
    try {
      const wss = req.app.get('wss');
      if (wss) {
        const event = {
          type: status === 'violation' ? 'TEMP_VIOLATION' : 'IOT_UPDATE',
          shipmentId, temperature, humidity,
          latitude, longitude, batteryLevel,
          status, timestamp: reading.recordedAt
        };
        wss.clients.forEach(client => {
          if (client.readyState === 1) {
            client.send(JSON.stringify({ event: 'shipment_update', data: event }));
          }
        });
      }
    } catch (e) { /* websocket optional */ }

    res.json({
      success: true,
      recorded: true,
      status,
      tempLimit,
      violation: status === 'violation',
      message: status === 'violation'
        ? `⚠️ TEMP VIOLATION: ${temperature}°C exceeds limit of ${tempLimit}°C`
        : `✅ Reading recorded: ${temperature}°C (normal)`,
      nextReadingIn: 300
    });

  } catch (err) {
    console.error('IoT update error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/iot/shipment/:shipmentId — all readings for a shipment
router.get('/shipment/:shipmentId', auth, async (req, res) => {
  try {
    const readings = await IoTReading.find({ shipmentId: req.params.shipmentId })
      .sort({ recordedAt: -1 }).limit(100);
    res.json({ success: true, count: readings.length, readings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/iot/latest/:shipmentId — latest reading
router.get('/latest/:shipmentId', auth, async (req, res) => {
  try {
    const reading = await IoTReading.findOne({ shipmentId: req.params.shipmentId })
      .sort({ recordedAt: -1 });
    if (!reading) return res.status(404).json({ error: 'No readings found' });
    res.json({ success: true, reading });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
