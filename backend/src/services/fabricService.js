const { Gateway, Wallets } = require('fabric-network');
const path = require('path');
const fs = require('fs');

class FabricService {
  constructor() {
    this.gateway = null;
    this.contract = null;
  }

  async connect() {
    try {
      const walletPath = path.join(process.env.HOME, 'medchain/fabric-samples/test-network/organizations/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp');
      
      const certPath = path.join(walletPath, 'signcerts/cert.pem');
      const keyDir = path.join(walletPath, 'keystore');
      const keyFiles = fs.readdirSync(keyDir);
      const keyPath = path.join(keyDir, keyFiles[0]);

      const cert = fs.readFileSync(certPath, 'utf8');
      const key = fs.readFileSync(keyPath, 'utf8');

      const identity = {
        credentials: { certificate: cert, privateKey: key },
        mspId: 'Org1MSP',
        type: 'X.509'
      };

      const wallet = await Wallets.newInMemoryWallet();
      await wallet.put('admin', identity);

      this.gateway = new Gateway();
      const connectionPath = path.join(__dirname, '../fabric-config/connection-org1.json');
      const connectionProfile = JSON.parse(fs.readFileSync(connectionPath, 'utf8'));

      await this.gateway.connect(connectionProfile, {
        wallet,
        identity: 'admin',
        discovery: { enabled: true, asLocalhost: true }
      });

      const network = await this.gateway.getNetwork('mychannel');
      this.contract = network.getContract('medchain');
      
      console.log('✅ Connected to Fabric');
      return true;
    } catch (err) {
      console.error('❌ Fabric connection failed:', err.message);
      return false;
    }
  }

  async createShipment(shipmentId, origin, destination, tempLimit) {
    try {
      const result = await this.contract.submitTransaction(
        'createShipment',
        shipmentId,
        origin,
        destination,
        tempLimit.toString()
      );
      return JSON.parse(result.toString());
    } catch (err) {
      throw new Error(`createShipment failed: ${err.message}`);
    }
  }

  async getShipment(shipmentId) {
    try {
      const result = await this.contract.evaluateTransaction('getShipment', shipmentId);
      return JSON.parse(result.toString());
    } catch (err) {
      throw new Error(`getShipment failed: ${err.message}`);
    }
  }

  async updateTracking(shipmentId, location, temperature) {
    try {
      const result = await this.contract.submitTransaction(
        'updateTracking',
        shipmentId,
        location,
        temperature.toString()
      );
      return JSON.parse(result.toString());
    } catch (err) {
      throw new Error(`updateTracking failed: ${err.message}`);
    }
  }

  async confirmDelivery(shipmentId, receiver) {
    try {
      const result = await this.contract.submitTransaction(
        'confirmDelivery',
        shipmentId,
        receiver
      );
      return JSON.parse(result.toString());
    } catch (err) {
      throw new Error(`confirmDelivery failed: ${err.message}`);
    }
  }

  disconnect() {
    if (this.gateway) {
      this.gateway.disconnect();
    }
  }
}

module.exports = new FabricService();
