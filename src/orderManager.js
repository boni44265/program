// Evaara Order Manager (in-memory for demo; use DB in production)
const { v4: uuidv4 } = require('uuid');

const orders = new Map();

function generateOrderId() {
  const num = String(Math.floor(100000 + Math.random() * 900000));
  return `EVA-${num}`;
}

function createOrder({ product, customerName, customerPhone, customerAddress }) {
  const orderId = generateOrderId();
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
