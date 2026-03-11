// Evaara WhatsApp Demo — Express Server V3 Ultimate
const express = require('express');
const path = require('path');
const chatbot = require('./chatbot');
const orderManager = require('./orderManager');
const crm = require('./crm');
const broadcast = require('./broadcast');
const sheetsSync = require('./sheetsSync');
const agentManager = require('./agentManager');
const shipping = require('./shipping');
const leadFunnel = require('./leadFunnel');
const webhooks = require('./webhooks');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// ========== Chat API ==========

app.post('/api/chat', (req, res) => {
  const { userId, message } = req.body;
  if (!userId || !message) {
    return res.status(400).json({ error: 'userId and message are required' });
  }
  const sanitized = String(message).slice(0, 500);
  const result = chatbot.handleMessage(userId, sanitized);
  res.json({ reply: result.reply, quickReplies: result.quickReplies, replyType: result.replyType, timestamp: new Date() });
});

app.post('/api/chat/reset', (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  chatbot.resetSession(userId);
  res.json({ success: true });
});

// ========== Orders API ==========

app.get('/api/orders', (req, res) => res.json(orderManager.getAllOrders()));
app.get('/api/orders/:id', (req, res) => {
  const order = orderManager.getOrder(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// ========== WhatsApp Webhook ==========

app.get('/webhook', (req, res) => {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'evaara-demo-token';
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === VERIFY_TOKEN) return res.status(200).send(challenge);
  res.sendStatus(403);
});

app.post('/webhook', (req, res) => {
  const body = req.body;
  if (body.object === 'whatsapp_business_account') {
    const entries = body.entry || [];
    for (const entry of entries) {
      for (const change of (entry.changes || [])) {
        for (const msg of (change.value?.messages || [])) {
          if (msg.type === 'text') {
            const result = chatbot.handleMessage(msg.from, msg.text?.body || '');
            console.log(`[Webhook] ${msg.from}: ${result.reply.substring(0, 80)}...`);
          }
        }
      }
    }
  }
  res.sendStatus(200);
});

// ========== CRM API ==========

app.get('/api/crm/customers', (req, res) => res.json(crm.getAllCustomers()));
app.get('/api/crm/analytics', (req, res) => res.json(crm.getAnalytics()));
app.get('/api/crm/segments', (req, res) => res.json(crm.getSegmentCounts()));

// ========== Broadcast API ==========

app.get('/api/broadcast/templates', (req, res) => res.json(broadcast.getTemplates()));
app.get('/api/broadcast/campaigns', (req, res) => res.json(broadcast.getCampaigns()));
app.post('/api/broadcast/send', (req, res) => {
  const { name, templateName, targetSegment, targetTag, message } = req.body;
  if (!name || !message) return res.status(400).json({ error: 'name and message are required' });
  const campaign = broadcast.createCampaign({ name, templateName, targetSegment, targetTag, message });
  webhooks.triggerEvent('CAMPAIGN_SENT', { campaignId: campaign.id, name: campaign.name, recipients: campaign.totalRecipients });
  res.json(campaign);
});

// ========== Sheets Sync API ==========

app.get('/api/sheets/status', (req, res) => res.json(sheetsSync.getStatus()));
app.get('/api/sheets/log', (req, res) => res.json(sheetsSync.getSyncLog()));

// ========== Agent / Team Inbox API ==========

app.get('/api/agents', (req, res) => res.json(agentManager.getAllAgents()));
app.get('/api/agents/online', (req, res) => res.json(agentManager.getOnlineAgents()));
app.get('/api/agents/inbox', (req, res) => res.json(agentManager.getInboxStats()));

app.post('/api/agents/status', (req, res) => {
  const { agentId, status } = req.body;
  if (!agentId || !status) return res.status(400).json({ error: 'agentId and status required' });
  const agent = agentManager.setAgentStatus(agentId, status);
  if (!agent) return res.status(404).json({ error: 'Agent not found' });
  res.json(agent);
});

app.get('/api/agents/conversations', (req, res) => res.json(agentManager.getAllConversations()));
app.get('/api/agents/conversations/active', (req, res) => res.json(agentManager.getActiveConversations()));
app.get('/api/agents/queue', (req, res) => res.json(agentManager.getQueue()));

app.post('/api/agents/resolve', (req, res) => {
  const { conversationId, resolution } = req.body;
  const conv = agentManager.resolveConversation(conversationId, resolution);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });
  res.json(conv);
});

app.post('/api/agents/transfer', (req, res) => {
  const { conversationId, newAgentId } = req.body;
  const conv = agentManager.transferConversation(conversationId, newAgentId);
  if (!conv) return res.status(400).json({ error: 'Transfer failed' });
  res.json(conv);
});

// ========== Shipping API ==========

app.get('/api/shipping', (req, res) => res.json(shipping.getAllShipments()));
app.get('/api/shipping/stats', (req, res) => res.json(shipping.getShippingStats()));
app.get('/api/shipping/:id', (req, res) => {
  const s = shipping.getShipment(req.params.id) || shipping.getShipmentByOrder(req.params.id);
  if (!s) return res.status(404).json({ error: 'Shipment not found' });
  res.json(s);
});

app.post('/api/shipping/serviceability', (req, res) => {
  const { pincode } = req.body;
  if (!pincode) return res.status(400).json({ error: 'pincode required' });
  res.json(shipping.checkServiceability(pincode));
});

// ========== Lead Funnel API ==========

app.get('/api/funnel/metrics', (req, res) => res.json(leadFunnel.getFunnelMetrics()));
app.get('/api/funnel/report', (req, res) => res.json(leadFunnel.getConversionReport()));
app.get('/api/funnel/triggers', (req, res) => res.json(leadFunnel.getFollowUpTriggers()));
app.get('/api/funnel/journey/:userId', (req, res) => res.json(leadFunnel.getUserJourney(req.params.userId)));

// ========== Webhooks API ==========

app.get('/api/webhooks', (req, res) => res.json(webhooks.getWebhooks()));
app.get('/api/webhooks/stats', (req, res) => res.json(webhooks.getWebhookStats()));
app.get('/api/webhooks/events', (req, res) => res.json(webhooks.getEventLog()));
app.get('/api/webhooks/types', (req, res) => res.json(webhooks.getEventTypes()));

app.post('/api/webhooks/register', (req, res) => {
  const { url, events, name } = req.body;
  if (!url || !events) return res.status(400).json({ error: 'url and events required' });
  res.json(webhooks.registerWebhook(url, events, name));
});

app.post('/api/webhooks/toggle', (req, res) => {
  const { webhookId } = req.body;
  const wh = webhooks.toggleWebhook(webhookId);
  if (!wh) return res.status(404).json({ error: 'Webhook not found' });
  res.json(wh);
});

// ========== Combined Analytics ==========

app.get('/api/analytics', (req, res) => {
  const crmData = crm.getAnalytics();
  const orders = orderManager.getAllOrders();
  const campaignData = broadcast.getCampaigns();
  const sheetsData = sheetsSync.getStatus();
  const inboxData = agentManager.getInboxStats();
  const shippingData = shipping.getShippingStats();
  const funnelData = leadFunnel.getFunnelMetrics();
  const webhookData = webhooks.getWebhookStats();

  res.json({
    crm: crmData,
    orders: { total: orders.length, recent: orders.slice(-10).reverse(), byStatus: countByStatus(orders) },
    campaigns: { total: campaignData.length, recent: campaignData.slice(-5) },
    sheets: sheetsData,
    inbox: inboxData,
    shipping: shippingData,
    funnel: funnelData,
    webhooks: webhookData
  });
});

function countByStatus(orders) {
  const counts = {};
  for (const o of orders) {
    counts[o.status] = (counts[o.status] || 0) + 1;
  }
  return counts;
}

// ========== Start ==========

app.listen(PORT, () => {
  console.log(`\n🚀 Evaara WhatsApp Demo V3 running at http://localhost:${PORT}`);
  console.log(`📱 Chat simulator + Dashboard ready`);
  console.log(`\n📊 Features: Chatbot | CRM | Orders | Shipping | Agent Inbox | Broadcast | Lead Funnel | Webhooks | EMI | Hindi\n`);
});
