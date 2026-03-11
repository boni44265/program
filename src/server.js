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

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Rate limiting (simple in-memory)
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 100; // max requests per window

function rateLimit(req, res, next) {
  const key = req.ip;
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now - entry.start > RATE_LIMIT_WINDOW) {
    rateLimitMap.set(key, { start: now, count: 1 });
    return next();
  }
  entry.count++;
  if (entry.count > RATE_LIMIT_MAX) {
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  }
  next();
}

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/api', rateLimit);

// ========== Chat API ==========

app.post('/api/chat', (req, res) => {
  try {
    const { userId, message } = req.body;
    if (!userId || !message) {
      return res.status(400).json({ error: 'userId and message are required' });
    }
    const sanitizedUserId = String(userId).slice(0, 50).replace(/[^a-zA-Z0-9_\-@.+]/g, '');
    const sanitizedMessage = String(message).slice(0, 500);
    if (!sanitizedUserId) {
      return res.status(400).json({ error: 'Invalid userId' });
    }
    const result = chatbot.handleMessage(sanitizedUserId, sanitizedMessage);
    res.json({ reply: result.reply, quickReplies: result.quickReplies, replyType: result.replyType, timestamp: new Date() });
  } catch (err) {
    console.error('[Chat Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/chat/reset', (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'userId is required' });
    chatbot.resetSession(String(userId));
    res.json({ success: true });
  } catch (err) {
    console.error('[Reset Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ========== Chat History API ==========

app.get('/api/chat/sessions', (req, res) => {
  try {
    const sessionsArr = [];
    for (const [id, s] of chatbot.sessions) {
      sessionsArr.push({
        userId: id,
        state: s.state,
        language: s.language,
        messageCount: s.messageCount,
        historyLength: s.history.length,
        createdAt: s.createdAt,
        lastActive: s.lastActive
      });
    }
    sessionsArr.sort((a, b) => new Date(b.lastActive) - new Date(a.lastActive));
    res.json({
      total: sessionsArr.length,
      sessions: sessionsArr
    });
  } catch (err) {
    console.error('[Sessions Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/chat/history/:userId', (req, res) => {
  try {
    const uid = String(req.params.userId).slice(0, 50).replace(/[^a-zA-Z0-9_\-@.+]/g, '');
    const session = chatbot.sessions.get(uid);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    res.json({
      userId: uid,
      state: session.state,
      language: session.language,
      messageCount: session.messageCount,
      createdAt: session.createdAt,
      lastActive: session.lastActive,
      history: session.history
    });
  } catch (err) {
    console.error('[History Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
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
  try {
    // In production: verify X-Hub-Signature-256 header from Meta
    const appSecret = process.env.APP_SECRET;
    if (appSecret) {
      const crypto = require('crypto');
      const signature = req.headers['x-hub-signature-256'];
      if (!signature) {
        return res.sendStatus(401);
      }
      const expectedSig = 'sha256=' + crypto.createHmac('sha256', appSecret).update(JSON.stringify(req.body)).digest('hex');
      if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
        return res.sendStatus(401);
      }
    }

    const body = req.body;
    if (body.object === 'whatsapp_business_account') {
      const entries = body.entry || [];
      for (const entry of entries) {
        for (const change of (entry.changes || [])) {
          for (const msg of (change.value?.messages || [])) {
            if (msg.type === 'text' && msg.from && msg.text?.body) {
              const from = String(msg.from).slice(0, 20);
              const text = String(msg.text.body).slice(0, 500);
              const result = chatbot.handleMessage(from, text);
              console.log(`[Webhook] ${from}: ${result.reply.substring(0, 80)}...`);
            }
          }
        }
      }
    }
    res.sendStatus(200);
  } catch (err) {
    console.error('[Webhook Error]', err.message);
    res.sendStatus(200); // Always 200 to avoid Meta retries
  }
});

// ========== CRM API ==========

app.get('/api/crm/customers', (req, res) => res.json(crm.getAllCustomers()));
app.get('/api/crm/analytics', (req, res) => res.json(crm.getAnalytics()));
app.get('/api/crm/segments', (req, res) => res.json(crm.getSegmentCounts()));

// ========== Broadcast API ==========

app.get('/api/broadcast/templates', (req, res) => res.json(broadcast.getTemplates()));
app.get('/api/broadcast/campaigns', (req, res) => res.json(broadcast.getCampaigns()));
app.post('/api/broadcast/send', (req, res) => {
  try {
    const { name, templateName, targetSegment, targetTag, message } = req.body;
    if (!name || !message) return res.status(400).json({ error: 'name and message are required' });
    const campaign = broadcast.createCampaign({
      name: String(name).slice(0, 100),
      templateName: templateName ? String(templateName).slice(0, 100) : undefined,
      targetSegment: targetSegment ? String(targetSegment).slice(0, 50) : undefined,
      targetTag: targetTag ? String(targetTag).slice(0, 50) : undefined,
      message: String(message).slice(0, 1000)
    });
    webhooks.triggerEvent('CAMPAIGN_SENT', { campaignId: campaign.id, name: campaign.name, recipients: campaign.totalRecipients });
    res.json(campaign);
  } catch (err) {
    console.error('[Broadcast Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ========== Sheets Sync API ==========

app.get('/api/sheets/status', (req, res) => res.json(sheetsSync.getStatus()));
app.get('/api/sheets/log', (req, res) => res.json(sheetsSync.getSyncLog()));

// ========== Agent / Team Inbox API ==========

app.get('/api/agents', (req, res) => res.json(agentManager.getAllAgents()));
app.get('/api/agents/online', (req, res) => res.json(agentManager.getOnlineAgents()));
app.get('/api/agents/inbox', (req, res) => res.json(agentManager.getInboxStats()));

app.post('/api/agents/status', (req, res) => {
  try {
    const { agentId, status } = req.body;
    if (!agentId || !status) return res.status(400).json({ error: 'agentId and status required' });
    const validStatuses = ['online', 'offline', 'busy'];
    if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Invalid status. Must be: ' + validStatuses.join(', ') });
    const agent = agentManager.setAgentStatus(String(agentId), status);
    if (!agent) return res.status(404).json({ error: 'Agent not found' });
    res.json(agent);
  } catch (err) {
    console.error('[Agent Status Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/agents/conversations', (req, res) => res.json(agentManager.getAllConversations()));
app.get('/api/agents/conversations/active', (req, res) => res.json(agentManager.getActiveConversations()));
app.get('/api/agents/queue', (req, res) => res.json(agentManager.getQueue()));

app.post('/api/agents/resolve', (req, res) => {
  try {
    const { conversationId, resolution } = req.body;
    if (!conversationId) return res.status(400).json({ error: 'conversationId required' });
    const conv = agentManager.resolveConversation(String(conversationId), String(resolution || ''));
    if (!conv) return res.status(404).json({ error: 'Conversation not found' });
    res.json(conv);
  } catch (err) {
    console.error('[Resolve Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/agents/transfer', (req, res) => {
  try {
    const { conversationId, newAgentId } = req.body;
    if (!conversationId || !newAgentId) return res.status(400).json({ error: 'conversationId and newAgentId required' });
    const conv = agentManager.transferConversation(String(conversationId), String(newAgentId));
    if (!conv) return res.status(400).json({ error: 'Transfer failed' });
    res.json(conv);
  } catch (err) {
    console.error('[Transfer Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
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
  try {
    const { url, events, name } = req.body;
    if (!url || !events) return res.status(400).json({ error: 'url and events required' });
    // Validate URL format
    try { new URL(url); } catch { return res.status(400).json({ error: 'Invalid URL format' }); }
    const validEvents = Object.keys(webhooks.EVENT_TYPES);
    const eventList = Array.isArray(events) ? events : [events];
    const invalidEvents = eventList.filter(e => !validEvents.includes(e));
    if (invalidEvents.length > 0) {
      return res.status(400).json({ error: 'Invalid events: ' + invalidEvents.join(', ') });
    }
    res.json(webhooks.registerWebhook(url, eventList, name ? String(name).slice(0, 100) : undefined));
  } catch (err) {
    console.error('[Webhook Register Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/webhooks/toggle', (req, res) => {
  try {
    const { webhookId } = req.body;
    if (!webhookId) return res.status(400).json({ error: 'webhookId required' });
    const wh = webhooks.toggleWebhook(String(webhookId));
    if (!wh) return res.status(404).json({ error: 'Webhook not found' });
    res.json(wh);
  } catch (err) {
    console.error('[Webhook Toggle Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ========== Combined Analytics ==========

app.get('/api/analytics', (req, res) => {
  try {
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
  } catch (err) {
    console.error('[Analytics Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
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
