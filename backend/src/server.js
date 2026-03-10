const express = require('express');
const cors = require('cors');
const http = require('http');
require('dotenv').config();

const fabricService = require('./services/fabricService');
const mongoService = require('./services/mongoService');
const websocketService = require('./services/websocketService');
const shipmentsRouter = require('./routes/shipments');
const authRouter = require('./routes/auth');
const adminRouter = require('./routes/admin');
const authMiddleware = require('./middleware/auth');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

(async () => {
  await fabricService.connect();
  await mongoService.connect();
})();

websocketService.init(server);

global.broadcastUpdate = (data) => {
  websocketService.broadcast({
    type: 'shipment_update',
    timestamp: new Date(),
    data
  });
};

app.get('/', (req, res) => {
  res.json({ message: 'MedChain - Firm-based Healthcare Logistics' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'running', realtime: 'websocket', auth: 'jwt', firms: 'enabled' });
});

app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/iot', require('./routes/iot'));
app.use('/api/bids', authMiddleware, require('./routes/bids'));
app.use('/api/payments', authMiddleware, require('./routes/payments'));
app.use('/api/shipments', authMiddleware, shipmentsRouter);

// Test broadcast endpoint
app.post('/api/test/broadcast', (req, res) => {
  const event = req.body || {};
  global.broadcastUpdate({ ...event, type: event.type || 'UPDATE' });
  res.json({ success: true, event });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
  console.log(`📡 WebSocket ready for real-time updates`);
  console.log(`🏢 Firm-based authentication enabled`);
});

module.exports = { app, websocketService };
