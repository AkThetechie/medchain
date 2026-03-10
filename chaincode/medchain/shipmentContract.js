'use strict';
const { Contract } = require('fabric-contract-api');

class ShipmentContract extends Contract {
  async createShipment(ctx, shipmentId, origin, destination, tempLimit) {
    // Get deterministic timestamp from Fabric
    const txTimestamp = ctx.stub.getTxTimestamp();
    const timestamp = new Date(txTimestamp.seconds.low * 1000).toISOString();

    const shipment = {
      shipmentId,
      origin,
      destination,
      tempLimit,
      status: "CREATED",
      location: "",
      temperature: "",
      timestamp: timestamp
    };

    await ctx.stub.putState(
      shipmentId,
      Buffer.from(JSON.stringify(shipment))
    );

    return JSON.stringify(shipment);
  }

  async updateTracking(ctx, shipmentId, location, temperature) {
    const shipmentJSON = await ctx.stub.getState(shipmentId);
    if (!shipmentJSON || shipmentJSON.length === 0) {
      throw new Error(`Shipment ${shipmentId} does not exist`);
    }

    const shipment = JSON.parse(shipmentJSON.toString());
    
    // Get deterministic timestamp from Fabric
    const txTimestamp = ctx.stub.getTxTimestamp();
    const timestamp = new Date(txTimestamp.seconds.low * 1000).toISOString();

    shipment.location = location;
    shipment.temperature = temperature;
    shipment.timestamp = timestamp;

    if (temperature > shipment.tempLimit) {
      shipment.status = "TEMP_VIOLATION";
    }

    await ctx.stub.putState(
      shipmentId,
      Buffer.from(JSON.stringify(shipment))
    );

    return JSON.stringify(shipment);
  }

  async confirmDelivery(ctx, shipmentId, receiver) {
    const shipmentJSON = await ctx.stub.getState(shipmentId);
    if (!shipmentJSON || shipmentJSON.length === 0) {
      throw new Error(`Shipment ${shipmentId} does not exist`);
    }

    const shipment = JSON.parse(shipmentJSON.toString());
    
    // Get deterministic timestamp from Fabric
    const txTimestamp = ctx.stub.getTxTimestamp();
    const timestamp = new Date(txTimestamp.seconds.low * 1000).toISOString();

    shipment.receiver = receiver;
    shipment.status = "DELIVERED";
    shipment.timestamp = timestamp;

    await ctx.stub.putState(
      shipmentId,
      Buffer.from(JSON.stringify(shipment))
    );

    return JSON.stringify(shipment);
  }

  async getShipment(ctx, shipmentId) {
    const shipmentJSON = await ctx.stub.getState(shipmentId);
    if (!shipmentJSON || shipmentJSON.length === 0) {
      throw new Error(`Shipment ${shipmentId} does not exist`);
    }
    return shipmentJSON.toString();
  }
}

module.exports = ShipmentContract;