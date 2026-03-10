# 🏥 MedChain — Decentralized Healthcare Logistics Network

> **GLITCHCON 2.0 — GBS_1 Hackathon Project**

A blockchain-based healthcare supply chain platform built on **Hyperledger Fabric** with real-time IoT temperature monitoring, multi-stakeholder coordination, and automated transport bidding.

---

## 🎯 Problem Statement
Healthcare supply chains lack transparency, real-time tracking, and immutable audit trails — leading to drug spoilage, counterfeiting, and delivery failures.

## ✅ Solution
MedChain provides end-to-end blockchain tracking of medical shipments with:
- Immutable transaction records on Hyperledger Fabric
- Real-time temperature monitoring via ESP32 IoT sensors
- Multi-stakeholder role-based access (6 firm types)
- Automated transport provider bidding system
- Live WebSocket dashboard updates

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Blockchain | Hyperledger Fabric 2.x |
| Smart Contracts | Node.js Chaincode |
| Backend | Express.js + MongoDB |
| Frontend | Next.js + React |
| Real-time | WebSocket |
| IoT | ESP32 + DHT22 + GPS |
| Auth | JWT + Role-based |

---

## 👥 Stakeholder Roles

| Role | Permissions |
|------|------------|
| 🏭 Manufacturer | Create shipments |
| 📦 Distributor | Create & forward shipments |
| 🏥 Hospital | Receive & confirm delivery |
| 🧪 Laboratory | Receive & confirm delivery |
| 🚚 Transport | Bid on shipments, update tracking |
| 👨‍💼 Admin | Approve firms, monitor system |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- MongoDB
- Docker & Docker Compose
- Hyperledger Fabric binaries

### 1. Start Blockchain Network
```bash
cd fabric-samples/test-network
./network.sh up createChannel -c mychannel -ca
```

### 2. Start Backend
```bash
cd backend
cp .env.example .env
npm install
node src/server.js
```

### 3. Start Frontend
```bash
cd frontend
npm install
npm run dev
```

### 4. Open Browser
```
http://localhost:3000
```

---

## 🔐 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@healthcare.gov | AdminPass123! |
| Transport | transport@medlogix.com | Transport123! |

---

## 📡 IoT Integration

ESP32 microcontroller sends temperature + GPS data every 5 minutes:
```
POST /api/iot/update
{ shipmentId, temperature, humidity, latitude, longitude, batteryLevel }
```

---

## 🔌 API Endpoints
```
POST   /api/auth/login                    Login
POST   /api/auth/register-firm            Register firm
POST   /api/shipments                     Create shipment (blockchain)
GET    /api/shipments/:id                 Get shipment
PUT    /api/shipments/:id/tracking        Update tracking
PUT    /api/shipments/:id/confirm         Confirm delivery
POST   /api/bids                          Submit transport bid
PUT    /api/bids/:id/accept               Accept bid
GET    /api/admin/firms/pending           Pending approvals
PUT    /api/admin/firms/:id/approve       Approve firm
POST   /api/iot/update                    IoT sensor data
```

---

## 📁 Project Structure
```
medchain/
├── chaincode/          # Hyperledger Fabric smart contracts
├── backend/            # Express.js REST API
│   ├── src/
│   │   ├── routes/     # API endpoints
│   │   ├── services/   # Fabric, MongoDB, WebSocket
│   │   └── models/     # MongoDB schemas
├── frontend/           # Next.js dashboard
│   └── pages/
│       ├── auth/       # Login, Signup
│       ├── shipments/  # Tracking pages
│       ├── dashboard   # Main dashboard
│       ├── admin       # Firm approvals
│       ├── bids        # Transport bidding
│       └── monitoring  # Live blockchain events
└── iot/                # ESP32 firmware (coming soon)
```

---

## 🏆 Hackathon
**Event**: GLITCHCON 2.0  
**Challenge**: GBS_1 — Decentralized Autonomous Healthcare Logistics Network  
**Team**: VIT Chennai
