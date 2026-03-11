// Evaara WhatsApp Demo — Express Server (Enhanced)
const express = require('express');
const path = require('path');
const chatbot = require('./chatbot');
const orderManager = require('./orderManager');
const crm = require('./crm');
const broadcast = require('./broadcast');
const sheetsSync = require('./sheetsSync');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// ========== Chat API ==========

// Send a message and get bot reply
app.post('/api/chat', (req, res) => {
  const { userId, message } = req.body;
  if (!userId || !message) {
    return res.status(400).json({ error: 'userId and message are required' });
  }
  // Limit message length to prevent abuse
  const sanitized = String(message).slice(0, 500);
  const result = chatbot.handleMessage(userId, sanitized);
  res.json({
    reply: result.reply,
    quickReplies: result.quickReplies,
    replyType: result.replyType,
    timestamp: new Date()
  });
});

// Reset a chat session
app.post('/api/chat/reset', (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  chatbot.resetSession(userId);
  res.json({ success: true });
});

// ========== Orders API ==========

app.get('/api/orders', (req, res) => {
  res.json(orderManager.getAllOrders());
});

app.get('/api/orders/:id', (req, res) => {
  const order = orderManager.getOrder(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// ========== WhatsApp Webhook (production-ready stub) ==========

// Verification endpoint for Meta webhook setup
app.get('/webhook', (req, res) => {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'evaara-demo-token';
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('[Webhook] Verified');
    return res.status(200).send(challenge);
  }
  res.sendStatus(403);
});

// Incoming message webhook
app.post('/webhook', (req, res) => {
  const body = req.body;
  if (body.object === 'whatsapp_business_account') {
    const entries = body.entry || [];
    for (const entry of entries) {
      const changes = entry.changes || [];
      for (const change of changes) {
        const messages = change.value?.messages || [];
        for (const msg of messages) {
          if (msg.type === 'text') {
            const from = msg.from;
            const text = msg.text?.body || '';
            console.log(`[Webhook] Message from ${from}: ${text}`);
            const result = chatbot.handleMessage(from, text);
            console.log(`[Webhook] Reply: ${result.reply}`);
            // In production: send reply via WhatsApp Cloud API
          }
        }
      }
    }
  }
  res.sendStatus(200);
});

// ========== CRM API ==========

app.get('/api/crm/customers', (req, res) => {
  res.json(crm.getAllCustomers());
});

app.get('/api/crm/analytics', (req, res) => {
  res.json(crm.getAnalytics());
});

app.get('/api/crm/segments', (req, res) => {
  res.json(crm.getSegmentCounts());
});

// ========== Broadcast API ==========

app.get('/api/broadcast/templates', (req, res) => {
  res.json(broadcast.getTemplates());
});

app.get('/api/broadcast/campaigns', (req, res) => {
  res.json(broadcast.getCampaigns());
});

app.post('/api/broadcast/send', (req, res) => {
  const { name, templateName, targetSegment, targetTag, message } = req.body;
  if (!name || !message) {
    return res.status(400).json({ error: 'name and message are required' });
  }
  const campaign = broadcast.createCampaign({ name, templateName, targetSegment, targetTag, message });
  res.json(campaign);
});

// ========== Sheets Sync API ==========

app.get('/api/sheets/status', (req, res) => {
  res.json(sheetsSync.getStatus());
});

app.get('/api/sheets/log', (req, res) => {
  res.json(sheetsSync.getSyncLog());
});

// ========== Combined Analytics ==========

app.get('/api/analytics', (req, res) => {
  const crmData = crm.getAnalytics();
  const orders = orderManager.getAllOrders();
  const campaignData = broadcast.getCampaigns();
  const sheetsData = sheetsSync.getStatus();

  res.json({
    overview: {
      totalCustomers: crmData.totalCustomers,
      totalOrders: orders.length,
      totalRevenue: crmData.totalRevenue,
      avgLeadScore: crmData.avgLeadScore,
      activeCampaigns: campaignData.filter(c => c.status !== 'completed').length,
      sheetsSynced: sheetsData.totalRowsSynced
    },
    segments: crmData.segments,
    topInterests: crmData.topInterests,
    recentOrders: orders.slice(-5).reverse(),
    campaigns: campaignData.slice(-5).reverse()
  });
});

// ========== Start Server ==========

app.listen(PORT, () => {
  console.log(`\n🚀 Evaara WhatsApp Demo running at http://localhost:${PORT}`);
  console.log(`📱 Open in browser to see the chat simulator\n`);
});
