// Evaara Webhook Automation System
// Zapier/Make compatible webhook triggers and event system

const registeredWebhooks = [];
const eventLog = [];

const EVENT_TYPES = {
  NEW_ORDER: { label: 'New Order', description: 'Triggered when a new order is placed' },
  ORDER_STATUS_CHANGE: { label: 'Order Status Change', description: 'Triggered when order status updates' },
  NEW_CUSTOMER: { label: 'New Customer', description: 'Triggered when a new customer is captured' },
  CUSTOMER_SEGMENT_CHANGE: { label: 'Segment Change', description: 'Triggered when customer segment changes' },
  AGENT_HANDOFF: { label: 'Agent Handoff', description: 'Triggered when chat is handed off to agent' },
  CAMPAIGN_SENT: { label: 'Campaign Sent', description: 'Triggered when a broadcast campaign is sent' },
  HIGH_VALUE_LEAD: { label: 'High Value Lead', description: 'Triggered when lead score exceeds threshold' },
  PRODUCT_ENQUIRY: { label: 'Product Enquiry', description: 'Triggered on product-specific enquiry' },
  SHIPPING_UPDATE: { label: 'Shipping Update', description: 'Triggered on shipment status change' },
  REVIEW_RECEIVED: { label: 'Review Received', description: 'Triggered when customer submits review' }
};

function registerWebhook(url, events, name = 'Unnamed') {
  const webhook = {
    id: 'WH-' + String(registeredWebhooks.length + 1).padStart(3, '0'),
    name,
    url,
    events: Array.isArray(events) ? events : [events],
    active: true,
    createdAt: new Date(),
    lastTriggered: null,
    totalTriggers: 0,
    failCount: 0
  };
  registeredWebhooks.push(webhook);
  return webhook;
}

function triggerEvent(eventType, payload) {
  const event = {
    id: eventLog.length + 1,
    type: eventType,
    typeInfo: EVENT_TYPES[eventType] || { label: eventType, description: '' },
    payload,
    timestamp: new Date(),
    deliveries: []
  };

  // Find matching webhooks
  const matching = registeredWebhooks.filter(wh => wh.active && wh.events.includes(eventType));

  for (const webhook of matching) {
    // In production: actual HTTP POST to webhook.url
    // For demo: simulate delivery
    const delivery = {
      webhookId: webhook.id,
      webhookName: webhook.name,
      status: 'delivered',
      responseTime: Math.floor(Math.random() * 200) + 50,
      timestamp: new Date()
    };
    event.deliveries.push(delivery);
    webhook.lastTriggered = new Date();
    webhook.totalTriggers++;

    console.log(`[Webhook] Event ${eventType} → ${webhook.name} (${webhook.url})`);
  }

  eventLog.push(event);
  return event;
}

function getWebhooks() {
  return registeredWebhooks;
}

function getEventLog(limit = 50) {
  return eventLog.slice(-limit);
}

function getEventTypes() {
  return Object.entries(EVENT_TYPES).map(([key, val]) => ({ id: key, ...val }));
}

function toggleWebhook(webhookId) {
  const wh = registeredWebhooks.find(w => w.id === webhookId);
  if (wh) {
    wh.active = !wh.active;
    return wh;
  }
  return null;
}

function deleteWebhook(webhookId) {
  const idx = registeredWebhooks.findIndex(w => w.id === webhookId);
  if (idx >= 0) {
    return registeredWebhooks.splice(idx, 1)[0];
  }
  return null;
}

function getWebhookStats() {
  return {
    totalWebhooks: registeredWebhooks.length,
    activeWebhooks: registeredWebhooks.filter(w => w.active).length,
    totalEvents: eventLog.length,
    recentEvents: eventLog.slice(-10),
    eventTypes: Object.keys(EVENT_TYPES).length,
    topEvents: getTopEvents()
  };
}

function getTopEvents() {
  const counts = {};
  for (const event of eventLog) {
    counts[event.type] = (counts[event.type] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([type, count]) => ({ type, label: EVENT_TYPES[type]?.label || type, count }))
    .sort((a, b) => b.count - a.count);
}

// Pre-register demo webhooks
registerWebhook('https://hooks.zapier.com/hooks/catch/demo123', ['NEW_ORDER', 'ORDER_STATUS_CHANGE'], 'Zapier — Order Alerts');
registerWebhook('https://hook.eu1.make.com/demo456', ['NEW_CUSTOMER', 'HIGH_VALUE_LEAD'], 'Make — Lead Nurture');
registerWebhook('https://sheets.googleapis.com/trigger/demo789', ['NEW_ORDER', 'NEW_CUSTOMER', 'CAMPAIGN_SENT'], 'Google Sheets Sync');

module.exports = {
  EVENT_TYPES, registerWebhook, triggerEvent,
  getWebhooks, getEventLog, getEventTypes,
  toggleWebhook, deleteWebhook, getWebhookStats
};
