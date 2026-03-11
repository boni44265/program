// Evaara WhatsApp Demo — Express Server V3 Ultimate
const crypto = require('crypto');
const express = require('express');
const path = require('path');
const packageJson = require('../package.json');
const chatbot = require('./chatbot');
const orderManager = require('./orderManager');
const crm = require('./crm');
const broadcast = require('./broadcast');
const sheetsSync = require('./sheetsSync');
const agentManager = require('./agentManager');
const shipping = require('./shipping');
const leadFunnel = require('./leadFunnel');
const webhooks = require('./webhooks');
const whatsappGraphApi = require('./whatsappGraphApi');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  })
  .then(() => console.log('Successfully connected to MongoDB Atlas!'))
  .catch((err) => console.error('Error connecting to MongoDB Atlas:', err));
} else {
  console.log('No MONGO_URI provided in environment. Skipping database connection.');
}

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

function sanitizeIdentifier(value, maxLength = 50) {
  return String(value || '').slice(0, maxLength).replace(/[^a-zA-Z0-9_\-@.+]/g, '');
}

function sanitizeText(value, maxLength = 500) {
  return String(value || '').trim().slice(0, maxLength);
}

function verifyMetaSignature(rawBody, appSecret, signatureHeader) {
  if (!rawBody || !appSecret || !signatureHeader) {
    return false;
  }

  const providedSignature = String(signatureHeader);
  const expectedSignature = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');

  if (providedSignature.length !== expectedSignature.length) {
    return false;
  }

  return crypto.timingSafeEqual(Buffer.from(providedSignature), Buffer.from(expectedSignature));
}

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

app.use(express.json({
  limit: '100kb',
  verify: (req, res, buf, encoding) => {
    req.rawBody = buf.length ? buf.toString(encoding || 'utf8') : '';
  }
}));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/api', rateLimit);

// ========== Health & Metadata API ==========

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: packageJson.name,
    version: packageJson.version,
    environment: process.env.NODE_ENV || 'development',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    counts: {
      sessions: chatbot.sessions.size,
      orders: orderManager.getAllOrders().length,
      shipments: shipping.getAllShipments().length,
      campaigns: broadcast.getCampaigns().length,
      webhooks: webhooks.getWebhooks().length
    },
    checks: {
      verifyTokenConfigured: Boolean(process.env.VERIFY_TOKEN),
      appSecretConfigured: Boolean(process.env.APP_SECRET)
    }
  });
});

app.get('/api/meta', (req, res) => {
  res.json({
    name: packageJson.name,
    version: packageJson.version,
    description: packageJson.description,
    apiBase: '/api',
    features: ['chatbot', 'orders', 'crm', 'shipping', 'agents', 'broadcast', 'lead-funnel', 'webhooks']
  });
});

// ========== Chat API ==========

app.post('/api/chat', (req, res) => {
  try {
    const { userId, message } = req.body;
    if (!userId || !message) {
      return res.status(400).json({ error: 'userId and message are required' });
    }
    const sanitizedUserId = sanitizeIdentifier(userId);
    const sanitizedMessage = sanitizeText(message);
    if (!sanitizedUserId) {
      return res.status(400).json({ error: 'Invalid userId' });
    }
    if (!sanitizedMessage) {
      return res.status(400).json({ error: 'Invalid message' });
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
    const sanitizedUserId = sanitizeIdentifier(req.body.userId);
    if (!sanitizedUserId) return res.status(400).json({ error: 'userId is required' });
    chatbot.resetSession(sanitizedUserId);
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
    const uid = sanitizeIdentifier(req.params.userId);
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
    const appSecret = process.env.APP_SECRET;
    if (appSecret) {
      const signature = req.headers['x-hub-signature-256'];
      if (!verifyMetaSignature(req.rawBody, appSecret, signature)) {
        return res.sendStatus(401);
      }
    }

    const body = req.body;
    if (body.object === 'whatsapp_business_account') {
      const entries = body.entry || [];
      for (const entry of entries) {
        for (const change of (entry.changes || [])) {
          for (const msg of (change.value?.messages || [])) {
            if (msg.from && (msg.type === 'text' || msg.type === 'interactive')) {
              const from = String(msg.from).slice(0, 20);
              let text = '';
              
              if (msg.type === 'text') {
                text = String(msg.text.body).slice(0, 500);
              } else if (msg.type === 'interactive') {
                if (msg.interactive.type === 'button_reply') {
                  text = msg.interactive.button_reply.title;
                } else if (msg.interactive.type === 'list_reply') {
                  text = msg.interactive.list_reply.title;
                }
              }

              if (text) {
                const result = chatbot.handleMessage(from, text);
                
                // Format the outgoing payload
                let payload;
                if (result.quickReplies && result.quickReplies.length > 0) {
                  payload = whatsappGraphApi.buildQuickReplyPayload(result.reply, result.quickReplies);
                } else {
                  payload = { text: { body: result.reply } };
                }

                // Send response via Official WhatsApp API asynchronously
                whatsappGraphApi.sendWhatsAppMessage(from, payload).catch(err => {
                  console.error('[WhatsApp API Delivery Failed]', err.message);
                });

                console.log(`[Webhook] Reply sent to ${from}`);
              }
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
  const sanitizedPincode = sanitizeText(req.body.pincode, 10).replace(/\D/g, '');
  if (!sanitizedPincode) return res.status(400).json({ error: 'pincode required' });
  res.json(shipping.checkServiceability(sanitizedPincode));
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

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }

  console.error('[Server Error]', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ========== Start ==========

app.listen(PORT, () => {
  console.log(`\n🚀 Evaara WhatsApp Demo V3 running at http://localhost:${PORT}`);
  console.log(`📱 Chat simulator + Dashboard ready`);
  console.log(`\n📊 Features: Chatbot | CRM | Orders | Shipping | Agent Inbox | Broadcast | Lead Funnel | Webhooks | EMI | Hindi\n`);
});
