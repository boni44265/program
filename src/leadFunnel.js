// Evaara Lead Funnel & Conversion Tracking
// Tracks full customer journey from visitor → enquiry → purchase → repeat

const funnelEvents = [];

const FUNNEL_STAGES = {
  VISITOR: { order: 0, label: 'Visitor', emoji: '👁️' },
  ENQUIRY: { order: 1, label: 'Enquiry', emoji: '💬' },
  PRODUCT_VIEW: { order: 2, label: 'Product View', emoji: '📱' },
  CART: { order: 3, label: 'Add to Cart', emoji: '🛒' },
  ORDER_STARTED: { order: 4, label: 'Order Started', emoji: '📝' },
  ORDER_COMPLETED: { order: 5, label: 'Order Completed', emoji: '✅' },
  PAYMENT_COLLECTED: { order: 6, label: 'Payment Collected', emoji: '💰' },
  REPEAT_PURCHASE: { order: 7, label: 'Repeat Purchase', emoji: '🔄' }
};

function trackEvent(userId, stage, metadata = {}) {
  const event = {
    id: funnelEvents.length + 1,
    userId,
    stage,
    stageInfo: FUNNEL_STAGES[stage] || { order: -1, label: stage, emoji: '•' },
    metadata,
    timestamp: new Date()
  };
  funnelEvents.push(event);
  return event;
}

function getUserJourney(userId) {
  return funnelEvents
    .filter(e => e.userId === userId)
    .sort((a, b) => a.timestamp - b.timestamp);
}

function getFunnelMetrics() {
  const stageCountMap = {};
  const uniqueUsersByStage = {};

  for (const stage of Object.keys(FUNNEL_STAGES)) {
    stageCountMap[stage] = 0;
    uniqueUsersByStage[stage] = new Set();
  }

  for (const event of funnelEvents) {
    if (stageCountMap[event.stage] !== undefined) {
      stageCountMap[event.stage]++;
      uniqueUsersByStage[event.stage].add(event.userId);
    }
  }

  const stages = Object.entries(FUNNEL_STAGES).map(([key, info]) => ({
    stage: key,
    ...info,
    totalEvents: stageCountMap[key] || 0,
    uniqueUsers: uniqueUsersByStage[key] ? uniqueUsersByStage[key].size : 0
  }));

  // Calculate conversion rates between consecutive stages
  for (let i = 1; i < stages.length; i++) {
    const prev = stages[i - 1].uniqueUsers;
    const curr = stages[i].uniqueUsers;
    stages[i].conversionRate = prev > 0 ? Math.round((curr / prev) * 100) : 0;
  }
  stages[0].conversionRate = 100;

  return {
    stages,
    totalEvents: funnelEvents.length,
    totalUsers: new Set(funnelEvents.map(e => e.userId)).size,
    overallConversion: stages[0].uniqueUsers > 0
      ? Math.round((stages[stages.length - 2].uniqueUsers / stages[0].uniqueUsers) * 100)
      : 0
  };
}

function getConversionReport() {
  const metrics = getFunnelMetrics();
  const now = new Date();
  const last24h = new Date(now - 86400000);
  const last7d = new Date(now - 7 * 86400000);

  const recent24h = funnelEvents.filter(e => e.timestamp > last24h);
  const recent7d = funnelEvents.filter(e => e.timestamp > last7d);

  return {
    ...metrics,
    last24h: {
      events: recent24h.length,
      uniqueUsers: new Set(recent24h.map(e => e.userId)).size,
      orders: recent24h.filter(e => e.stage === 'ORDER_COMPLETED').length
    },
    last7d: {
      events: recent7d.length,
      uniqueUsers: new Set(recent7d.map(e => e.userId)).size,
      orders: recent7d.filter(e => e.stage === 'ORDER_COMPLETED').length
    }
  };
}

// Automated follow-up triggers
function getFollowUpTriggers() {
  const triggers = [];
  const userStages = {};

  // Group events by user
  for (const event of funnelEvents) {
    if (!userStages[event.userId]) userStages[event.userId] = [];
    userStages[event.userId].push(event);
  }

  for (const [userId, events] of Object.entries(userStages)) {
    const lastEvent = events[events.length - 1];
    const timeSince = Date.now() - new Date(lastEvent.timestamp).getTime();
    const minutesSince = timeSince / 60000;

    // Abandoned cart (viewed product but didn't order, > 30 min ago)
    if (lastEvent.stage === 'PRODUCT_VIEW' && minutesSince > 30) {
      triggers.push({
        userId,
        type: 'abandoned_browse',
        template: 'abandoned_cart',
        message: `You were looking at ${lastEvent.metadata.product || 'a product'}. Still interested?`,
        priority: 'medium',
        lastActivity: lastEvent.timestamp
      });
    }

    // Started order but didn't complete (> 15 min)
    if (lastEvent.stage === 'ORDER_STARTED' && minutesSince > 15) {
      triggers.push({
        userId,
        type: 'abandoned_order',
        template: 'abandoned_cart',
        message: 'You started an order but didn\'t complete it. Need help?',
        priority: 'high',
        lastActivity: lastEvent.timestamp
      });
    }

    // Post-purchase follow-up (completed > 24h ago)
    if (lastEvent.stage === 'ORDER_COMPLETED' && minutesSince > 1440) {
      triggers.push({
        userId,
        type: 'post_purchase',
        template: 'order_followup',
        message: 'How are you enjoying your new phone? Rate your experience!',
        priority: 'low',
        lastActivity: lastEvent.timestamp
      });
    }
  }

  return triggers;
}

module.exports = {
  FUNNEL_STAGES, trackEvent, getUserJourney,
  getFunnelMetrics, getConversionReport, getFollowUpTriggers
};
