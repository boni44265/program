// Evaara Order Manager (in-memory for demo; use DB in production)
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

const orders = new Map();

function generateOrderId() {
  const num = crypto.randomInt(100000, 999999);
  return `EVA-${num}`;
}

function createOrder({ product, customerName, customerPhone, customerAddress }) {
  if (!product || !customerName || !customerPhone || !customerAddress) {
    throw new Error('Missing required order fields');
  }
  let orderId = generateOrderId();
  // Ensure uniqueness
  while (orders.has(orderId)) {
    orderId = generateOrderId();
  }
  const order = {
    orderId,
    product,
    customerName,
    customerPhone,
    customerAddress,
    status: 'confirmed',
    statusHistory: [
      { status: 'confirmed', time: new Date() }
    ],
    createdAt: new Date()
  };
  orders.set(orderId, order);

  // Simulate status progression for demo
  simulateProgress(orderId);

  return order;
}

function getOrder(orderId) {
  return orders.get(orderId) || null;
}

function getAllOrders() {
  return Array.from(orders.values());
}

function simulateProgress(orderId) {
  const stages = ['processing', 'shipped', 'out_for_delivery', 'delivered'];
  stages.forEach((status, i) => {
    setTimeout(() => {
      const order = orders.get(orderId);
      if (order) {
        order.status = status;
        order.statusHistory.push({ status, time: new Date() });
      }
    }, (i + 1) * 15000); // Every 15 seconds for demo
  });
}

module.exports = { createOrder, getOrder, getAllOrders };
