// Evaara Shipping & Courier Integration
// Simulates Shiprocket / Delhivery / BlueDart integration

const shipments = new Map();

const couriers = {
  shiprocket: { name: 'Shiprocket', logo: '🚚', avgDays: 3, trackingUrl: 'https://shiprocket.co/tracking/' },
  delhivery: { name: 'Delhivery', logo: '📦', avgDays: 4, trackingUrl: 'https://www.delhivery.com/track/package/' },
  bluedart: { name: 'BlueDart', logo: '✈️', avgDays: 2, trackingUrl: 'https://www.bluedart.com/tracking/' },
  dtdc: { name: 'DTDC', logo: '📮', avgDays: 5, trackingUrl: 'https://www.dtdc.in/tracking/' }
};

// Serviceable pincodes (demo set)
const serviceablePincodes = {
  metro: { range: [110001, 110099, 400001, 400099, 560001, 560099, 600001, 600099, 700001, 700099], days: 2 },
  tier1: { range: [201001, 226001, 302001, 380001, 411001, 500001], days: 3 },
  tier2: { days: 5 },
  remote: { days: 7 }
};

function generateAWB() {
  return 'AWB' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();
}

function checkServiceability(pincode) {
  const pinStr = String(pincode).trim();
  if (!/^\d{6}$/.test(pinStr)) {
    return { serviceable: false, message: 'Invalid pincode' };
  }

  const pin = parseInt(pinStr, 10);

  // Check metro cities
  const metroPrefixes = [110, 400, 560, 600, 700, 500, 411, 380, 302, 226];
  const prefix = Math.floor(pin / 1000);

  let zone = 'tier2';
  if (metroPrefixes.includes(prefix)) zone = 'metro';
  else if (pin >= 200000 && pin <= 600000) zone = 'tier1';

  const days = zone === 'metro' ? 2 : zone === 'tier1' ? 3 : 5;
  const availableCouriers = zone === 'metro'
    ? ['shiprocket', 'delhivery', 'bluedart']
    : zone === 'tier1'
      ? ['shiprocket', 'delhivery', 'dtdc'] 
      : ['shiprocket', 'dtdc'];

  return {
    serviceable: true,
    pincode,
    zone,
    estimatedDays: days,
    codAvailable: true,
    openBoxAvailable: zone !== 'remote',
    availableCouriers: availableCouriers.map(c => couriers[c])
  };
}

function createShipment(orderId, order) {
  const pincode = extractPincode(order.customerAddress);
  const serviceability = checkServiceability(pincode || '110001');

  // Auto-select best courier
  const selectedCourier = serviceability.serviceable
    ? (serviceability.availableCouriers[0] || couriers.shiprocket)
    : couriers.shiprocket;

  const shipment = {
    id: 'SHP-' + String(shipments.size + 1).padStart(4, '0'),
    orderId,
    awb: generateAWB(),
    courier: selectedCourier,
    status: 'label_created',
    weight: '0.5 kg',
    dimensions: '20x12x8 cm',
    pickupDate: new Date(Date.now() + 86400000),
    estimatedDelivery: new Date(Date.now() + (serviceability.estimatedDays || 5) * 86400000),
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerAddress: order.customerAddress,
    pincode: pincode || 'N/A',
    codAmount: order.product.price,
    timeline: [
      { status: 'label_created', description: 'Shipping label created', time: new Date() }
    ],
    createdAt: new Date()
  };

  shipments.set(shipment.id, shipment);

  // Simulate shipping progression
  simulateShipping(shipment.id, serviceability.estimatedDays || 5);

  return shipment;
}

function simulateShipping(shipmentId, totalDays) {
  const stages = [
    { status: 'pickup_scheduled', description: 'Pickup scheduled with courier', delay: 5000 },
    { status: 'picked_up', description: 'Package picked up from warehouse', delay: 10000 },
    { status: 'in_transit', description: 'In transit to destination city', delay: 20000 },
    { status: 'at_hub', description: 'Arrived at local delivery hub', delay: 30000 },
    { status: 'out_for_delivery', description: 'Out for delivery — Open Box', delay: 40000 },
    { status: 'delivered', description: 'Delivered — COD collected', delay: 50000 }
  ];

  stages.forEach(stage => {
    setTimeout(() => {
      const shipment = shipments.get(shipmentId);
      if (shipment) {
        shipment.status = stage.status;
        shipment.timeline.push({
          status: stage.status,
          description: stage.description,
          time: new Date()
        });
      }
    }, stage.delay);
  });
}

function getShipment(shipmentId) {
  return shipments.get(shipmentId) || null;
}

function getShipmentByOrder(orderId) {
  return Array.from(shipments.values()).find(s => s.orderId === orderId) || null;
}

function getAllShipments() {
  return Array.from(shipments.values());
}

function extractPincode(address) {
  if (!address) return null;
  const match = String(address).match(/(\d{6})/);
  return match ? match[1] : null;
}

function getShippingStats() {
  const all = getAllShipments();
  return {
    total: all.length,
    labelCreated: all.filter(s => s.status === 'label_created').length,
    inTransit: all.filter(s => ['pickup_scheduled', 'picked_up', 'in_transit', 'at_hub'].includes(s.status)).length,
    outForDelivery: all.filter(s => s.status === 'out_for_delivery').length,
    delivered: all.filter(s => s.status === 'delivered').length,
    couriers: Object.values(couriers)
  };
}

// Format shipping status for WhatsApp message
function formatTrackingMessage(shipment) {
  if (!shipment) return null;

  const statusEmoji = {
    label_created: '📋', pickup_scheduled: '📅', picked_up: '📤',
    in_transit: '🚚', at_hub: '🏢', out_for_delivery: '🛵', delivered: '✅'
  };

  let msg = `📦 *Shipment Tracking*\n\n`;
  msg += `📋 Order: *${shipment.orderId}*\n`;
  msg += `🔖 AWB: *${shipment.awb}*\n`;
  msg += `${shipment.courier.logo} Courier: *${shipment.courier.name}*\n`;
  msg += `${statusEmoji[shipment.status] || '📋'} Status: *${shipment.status.replace(/_/g, ' ').toUpperCase()}*\n\n`;
  msg += `📍 *Tracking Timeline:*\n`;

  shipment.timeline.forEach(t => {
    const time = new Date(t.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    msg += `${statusEmoji[t.status] || '•'} ${t.description} (${time})\n`;
  });

  msg += `\n📅 Est. Delivery: *${new Date(shipment.estimatedDelivery).toLocaleDateString('en-IN')}*`;
  return msg;
}

module.exports = {
  checkServiceability, createShipment, getShipment, getShipmentByOrder,
  getAllShipments, getShippingStats, formatTrackingMessage, couriers
};
