// Evaara WhatsApp Chatbot Engine — V3 Ultimate
// AI-powered FAQ, EMI calculator, product compare, Hindi support, agent handoff, lead funnel
const { v4: uuidv4 } = require('uuid');
const { products, faqs, exchangeValues, offers } = require('./data/catalog');
const orderManager = require('./orderManager');
const crm = require('./crm');
const sheetsSync = require('./sheetsSync');
const smartFAQ = require('./smartFAQ');
const agentManager = require('./agentManager');
const shipping = require('./shipping');
const leadFunnel = require('./leadFunnel');
const webhooks = require('./webhooks');
const { detectLanguage, t } = require('./i18n');

const sessions = new Map();
const MAX_SESSIONS = 10000;
const SESSION_TTL = 24 * 60 * 60 * 1000; // 24 hours

function cleanStaleSessions() {
  const now = Date.now();
  for (const [id, s] of sessions) {
    if (now - s.lastActive.getTime() > SESSION_TTL) {
      sessions.delete(id);
    }
  }
}

function getSession(userId) {
  if (!sessions.has(userId)) {
    // Evict stale sessions if limit reached
    if (sessions.size >= MAX_SESSIONS) {
      cleanStaleSessions();
    }
    sessions.set(userId, {
      state: 'WELCOME',
      data: { _userId: userId },
      history: [],
      language: 'en',
      createdAt: new Date(),
      messageCount: 0,
      lastActive: new Date()
    });
  }
  const s = sessions.get(userId);
  s.lastActive = new Date();
  s.messageCount++;
  // Cap history to avoid unbounded memory growth
  if (s.history.length > 200) {
    s.history = s.history.slice(-100);
  }
  return s;
}

function resetSession(userId) {
  sessions.delete(userId);
}

function handleMessage(userId, rawMessage) {
  const message = rawMessage.trim();
  const session = getSession(userId);
  const lower = message.toLowerCase();
  const lang = session.language;

  session.history.push({ role: 'user', text: message, time: new Date() });
  crm.recordEnquiry(userId);
  leadFunnel.trackEvent(userId, 'ENQUIRY');

  let reply;
  let replyType = 'text';

  // Language switch commands
  if (lower === 'hindi' || lower === 'हिंदी' || (lower === '7' && session.state === 'MAIN_MENU')) {
    session.language = session.language === 'hi' ? 'en' : 'hi';
    const newLang = session.language;
    session.state = 'MAIN_MENU';
    reply = t('language_switched', newLang) + '\n\n' + t('main_menu', newLang);
    session.history.push({ role: 'bot', text: reply, time: new Date() });
    return { reply, quickReplies: getQuickReplies(session.state, newLang), replyType };
  }

  // Global commands
  if (['menu', 'hi', 'hello', 'start', 'namaste', 'namaskar'].includes(lower)) {
    session.state = 'MAIN_MENU';
    session.data = { _userId: userId };
    reply = t('main_menu', lang);
  } else if (['agent', 'human', 'support', 'help'].includes(lower)) {
    reply = handleAgentHandoff(session, userId);
  } else if (['track', 'status'].includes(lower)) {
    session.state = 'TRACK_ORDER';
    reply = t('track_prompt', lang);
  } else if (lower === 'emi') {
    session.state = 'EMI_SELECT';
    reply = "💳 *EMI Calculator*\n\nSelect a product to calculate EMI:\n\n";
    const allModels = smartFAQ.getAllModels();
    allModels.forEach((m, i) => {
      reply += `${i + 1}. ${m.name} — ₹${m.price.toLocaleString('en-IN')}\n`;
    });
    reply += "\n👉 Reply with a number";
  } else if (lower === 'compare') {
    session.state = 'COMPARE_SELECT_1';
    reply = buildModelList("📊 *Product Comparison*\n\nSelect *first* product:");
  } else if (lower === 'offers' || lower === 'deals' || lower === 'offer' || lower === 'deal' || lower === 'discount') {
    reply = buildOffersList();
  } else if (lower === 'exchange' || lower === 'trade' || lower === 'tradein' || lower === 'trade-in') {
    session.state = 'EXCHANGE_SELECT';
    reply = buildExchangeList();
  } else if (lower.startsWith('pincode ') || lower.startsWith('pin ')) {
    const pin = message.split(/\s+/)[1];
    const result = shipping.checkServiceability(pin);
    reply = formatServiceability(result);
  } else {
    // State machine
    switch (session.state) {
      case 'WELCOME':
        session.state = 'MAIN_MENU';
        leadFunnel.trackEvent(userId, 'VISITOR');
        reply = t('welcome', lang) + '\n\n' + t('main_menu', lang);
        break;
      case 'MAIN_MENU':
        reply = handleMainMenu(session, lower, lang);
        break;
      case 'BROWSE_BRAND':
        reply = handleBrandSelection(session, lower, lang);
        break;
      case 'BROWSE_MODELS':
        reply = handleModelSelection(session, lower, message);
        break;
      case 'PRODUCT_DETAIL':
        reply = handleProductAction(session, lower, lang);
        break;
      case 'ORDER_NAME':
        reply = handleOrderName(session, message, lang);
        break;
      case 'ORDER_PHONE':
        reply = handleOrderPhone(session, message, lang);
        break;
      case 'ORDER_ADDRESS':
        reply = handleOrderAddress(session, message, lang);
        break;
      case 'ORDER_CONFIRM':
        reply = handleOrderConfirm(session, lower, lang);
        break;
      case 'TRACK_ORDER':
        reply = handleTrackOrder(session, message);
        break;
      case 'EMI_SELECT':
        reply = handleEMISelect(session, message);
        break;
      case 'COMPARE_SELECT_1':
        reply = handleCompareSelect1(session, message);
        break;
      case 'COMPARE_SELECT_2':
        reply = handleCompareSelect2(session, message);
        break;
      case 'REVIEW_RATING':
        reply = handleReviewRating(session, message);
        break;
      case 'REVIEW_COMMENT':
        reply = handleReviewComment(session, message);
        break;
      case 'EXCHANGE_SELECT':
        reply = handleExchangeSelect(session, message);
        break;
      default:
        // AI-powered smart FAQ matching
        const smartResult = smartFAQ.smartMatch(lower);
        if (smartResult) {
          reply = smartResult.response;
          if (smartResult.confidence < 0.7) {
            reply += "\n\n_Was this helpful? Type MENU for more options._";
          }
        } else {
          reply = t('fallback', lang);
        }
    }
  }

  session.history.push({ role: 'bot', text: reply, time: new Date() });
  const quickReplies = getQuickReplies(session.state, lang);
  return { reply, quickReplies, replyType };
}

function getQuickReplies(state, lang = 'en') {
  const isHi = lang === 'hi';
  switch (state) {
    case 'MAIN_MENU':
      return [
        { text: '1', label: isHi ? '📱 देखें' : '📱 Browse' },
        { text: '3', label: isHi ? '🛒 ऑर्डर' : '🛒 Order' },
        { text: '4', label: isHi ? '📦 ट्रैक' : '📦 Track' },
        { text: 'Offers', label: '🔥 Offers' },
        { text: 'EMI', label: '💳 EMI' },
        { text: 'Exchange', label: '♻️ Exchange' },
        { text: 'Compare', label: '📊 Compare' },
        { text: 'Agent', label: isHi ? '👨‍💼 एजेंट' : '👨‍💼 Agent' }
      ];
    case 'BROWSE_BRAND':
      return [
        { text: '1', label: '🍎 Apple' },
        { text: '2', label: '📱 Samsung' },
        { text: '3', label: '✨ Pixel' },
        { text: 'Menu', label: '↩️ Menu' }
      ];
    case 'PRODUCT_DETAIL':
      return [
        { text: '1', label: isHi ? '🛒 ऑर्डर' : '🛒 Order Now' },
        { text: 'EMI', label: '💳 EMI' },
        { text: '2', label: '↩️ Back' },
        { text: 'Agent', label: '👨‍💼 Agent' }
      ];
    case 'ORDER_CONFIRM':
      return [
        { text: 'Confirm', label: '✅ Confirm' },
        { text: 'Cancel', label: '❌ Cancel' }
      ];
    case 'EMI_SELECT':
    case 'COMPARE_SELECT_1':
    case 'COMPARE_SELECT_2':
      return [{ text: 'Menu', label: '↩️ Menu' }];
    case 'TRACK_ORDER':
      return [{ text: 'Menu', label: '📋 Menu' }];
    default:
      return [
        { text: 'Menu', label: '📋 Menu' },
        { text: 'EMI', label: '💳 EMI' },
        { text: 'Agent', label: '👨‍💼 Agent' }
      ];
  }
}

// ========== Message Builders ==========

function connectAgent(lang = 'en') {
  return t('connect_agent', lang) + "\n\nA team member will respond shortly.\n\n⚡ _[Routed to multi-agent team inbox]_";
}

function handleAgentHandoff(session, userId) {
  const brand = session.data.brand || null;
  const result = agentManager.assignConversation(userId, {
    topic: 'support',
    brand,
    priority: 'normal'
  });

  webhooks.triggerEvent('AGENT_HANDOFF', { userId, brand });

  if (result.assigned) {
    return `👨‍💼 *Connected to ${result.agent.name}*\n` +
      `Department: ${result.agent.department}\n` +
      `🕐 Avg response: ${result.agent.avgResponseTime}s\n` +
      `⭐ Rating: ${result.agent.rating}/5\n\n` +
      `_${result.agent.name} will respond shortly._\n\nType *MENU* to continue browsing.`;
  }
  return `⏳ *All agents are busy*\n\nTicket: *${result.ticket.id}*\nQueue position: ${agentManager.getQueue().length}\n\nYou'll be connected shortly. Type *MENU* to continue browsing.`;
}

// ========== State Handlers ==========

function handleMainMenu(session, input, lang) {
  switch (input) {
    case '1': case '2': case 'browse': case 'products': case 'price': case 'prices':
    case 'dekhein': case 'dikhao':
      session.state = 'BROWSE_BRAND';
      return t('select_brand', lang);
    case '3': case 'order': case 'buy': case 'khareedna': case 'lena':
      session.state = 'BROWSE_BRAND';
      session.data.ordering = true;
      return "🛒 *" + (lang === 'hi' ? 'ऑर्डर करें' : 'Place an Order') + "*\n\n" + t('select_brand', lang);
    case '4': case 'track':
      session.state = 'TRACK_ORDER';
      return t('track_prompt', lang);
    case '5': case 'faq': case 'faqs': case 'policy': case 'sawal':
      return t('faq_menu', lang);
    case '6': case 'agent':
      return handleAgentHandoff(session, session.data._userId);
    case '7': case 'hindi': case 'english':
      session.language = session.language === 'hi' ? 'en' : 'hi';
      return t('language_switched', session.language) + '\n\n' + t('main_menu', session.language);
    case 'offers': case 'deals': case 'offer': case 'discount':
      return buildOffersList();
    case 'exchange': case 'trade':
      session.state = 'EXCHANGE_SELECT';
      return buildExchangeList();
    default:
      // Try smart FAQ
      const smartResult = smartFAQ.smartMatch(input);
      if (smartResult) return smartResult.response;
      return lang === 'hi' ? "कृपया 1-7 में से कोई विकल्प चुनें या *MENU* लिखें" : "Please select an option (1-7) or type *MENU*";
  }
}

function handleBrandSelection(session, input, lang) {
  const brandMap = { '1': 'apple', '2': 'samsung', '3': 'pixel', apple: 'apple', iphone: 'apple', samsung: 'samsung', galaxy: 'samsung', pixel: 'pixel', google: 'pixel' };
  const brandKey = brandMap[input];

  if (!brandKey || !products[brandKey]) {
    return t('select_brand', lang);
  }

  const brand = products[brandKey];
  session.data.brand = brandKey;
  session.state = 'BROWSE_MODELS';

  crm.recordBrowse(session.data._userId, brandKey);
  leadFunnel.trackEvent(session.data._userId, 'PRODUCT_VIEW', { brand: brandKey });
  webhooks.triggerEvent('PRODUCT_ENQUIRY', { userId: session.data._userId, brand: brandKey });

  let reply = `${brand.brandEmoji} *${brand.name} — Available Models:*\n\n`;
  brand.models.forEach((model, i) => {
    const save = model.price - model.offerPrice;
    reply += `${i + 1}️⃣ *${model.name}* — ${model.storage}\n`;
    reply += `   💰 ~~₹${model.price.toLocaleString('en-IN')}~~ *₹${model.offerPrice.toLocaleString('en-IN')}*`;
    if (save > 0) reply += ` (Save ₹${save.toLocaleString('en-IN')})`;
    reply += `\n   🎨 ${model.color} • ${model.chip}\n\n`;
  });
  reply += "👉 Reply with a *number* to see full details";
  return reply;
}

function handleModelSelection(session, lower, original) {
  const brand = products[session.data.brand];
  if (!brand) { session.state = 'MAIN_MENU'; return t('main_menu', session.language); }

  const index = parseInt(original) - 1;
  if (isNaN(index) || index < 0 || index >= brand.models.length) {
    return "Please select a valid model number (1-" + brand.models.length + ")";
  }

  const model = brand.models[index];
  session.data.product = model;
  session.state = 'PRODUCT_DETAIL';

  leadFunnel.trackEvent(session.data._userId, 'PRODUCT_VIEW', { product: model.name, price: model.price });

  const save = model.price - (model.offerPrice || model.price);
  let reply = `${model.emoji} *${model.name}*\n\n`;
  reply += `💾 Storage: ${model.storage}\n`;
  reply += `🎨 Color: ${model.color || 'Multiple'}\n`;
  reply += `📱 Display: ${model.display || '-'}\n`;
  reply += `📸 Camera: ${model.camera || '-'}\n`;
  reply += `⚡ Chip: ${model.chip || '-'}\n\n`;
  if (save > 0) {
    reply += `💰 MRP: ~~₹${model.price.toLocaleString('en-IN')}~~\n`;
    reply += `🔥 Offer Price: *₹${model.offerPrice.toLocaleString('en-IN')}*\n`;
    reply += `✨ You Save: ₹${save.toLocaleString('en-IN')}\n\n`;
  } else {
    reply += `💰 Price: *₹${model.price.toLocaleString('en-IN')}*\n\n`;
  }
  if (model.highlights && model.highlights.length) {
    reply += `🌟 *Highlights:*\n`;
    model.highlights.forEach(h => { reply += `  • ${h}\n`; });
    reply += `\n`;
  }
  reply += `✅ 100% Genuine & Authentic\n`;
  reply += `📦 COD Open Box Delivery\n`;
  reply += `🛡️ Full Manufacturer Warranty\n`;
  reply += `🚚 Pan-India Delivery\n\n`;
  reply += `What would you like to do?\n`;
  reply += `1️⃣ *Order Now* (COD)\n`;
  reply += `2️⃣ Back to Models\n`;
  reply += `3️⃣ Main Menu\n`;
  reply += `4️⃣ Talk to Agent\n`;
  reply += `💳 Type *EMI* for EMI options\n`;
  reply += `♻️ Type *EXCHANGE* for trade-in value`;

  return reply;
}

function handleProductAction(session, input, lang) {
  switch (input) {
    case '1': case 'yes': case 'order': case 'buy':
      session.state = 'ORDER_NAME';
      leadFunnel.trackEvent(session.data._userId, 'CART', { product: session.data.product?.name });
      return `🛒 *Ordering: ${session.data.product.name}*\n` +
        `💰 Price: ₹${session.data.product.price.toLocaleString('en-IN')} (COD)\n\n` +
        `Let's collect your details.\n\n` + t('enter_name', lang);
    case '2': case 'back':
      session.state = 'BROWSE_BRAND';
      return handleBrandSelection(session, session.data.brand === 'apple' ? '1' : session.data.brand === 'samsung' ? '2' : '3', lang);
    case '3': case 'menu':
      session.state = 'MAIN_MENU';
      return t('main_menu', lang);
    case '4': case 'agent':
      return handleAgentHandoff(session, session.data._userId);
    case 'emi':
      if (session.data.product) {
        return smartFAQ.calculateEMI(session.data.product.price);
      }
      return "No product selected. Type *BROWSE* first.";
    default:
      return "Please select an option (1-4) or type *EMI*";
  }
}

// ========== Order Flow ==========

function handleOrderName(session, input, lang) {
  if (input.length < 2) return t('enter_name', lang);
  session.data.customerName = input;
  session.state = 'ORDER_PHONE';
  leadFunnel.trackEvent(session.data._userId, 'ORDER_STARTED', { product: session.data.product?.name });
  return `✅ Name: *${input}*\n\n` + t('enter_phone', lang);
}

function handleOrderPhone(session, input, lang) {
  const phone = input.replace(/[\s\-\+]/g, '');
  if (!/^\d{10,13}$/.test(phone)) {
    return "⚠️ " + t('enter_phone', lang);
  }
  session.data.customerPhone = phone;
  session.state = 'ORDER_ADDRESS';
  return `✅ Phone: *${phone}*\n\n` + t('enter_address', lang);
}

function handleOrderAddress(session, input, lang) {
  if (input.length < 10) return "⚠️ " + t('enter_address', lang);
  session.data.customerAddress = input;
  session.state = 'ORDER_CONFIRM';

  // Check serviceability
  const pincode = input.match(/\b(\d{6})\b/);
  let serviceInfo = '';
  if (pincode) {
    const result = shipping.checkServiceability(pincode[1]);
    if (result.serviceable) {
      serviceInfo = `\n🚚 Delivery: ~${result.estimatedDays} days (${result.zone} zone)`;
      serviceInfo += result.openBoxAvailable ? '\n📦 Open Box: ✅ Available' : '\n📦 Open Box: ❌ Not available';
    }
  }

  const p = session.data.product;
  return `📋 *Order Summary*\n\n` +
    `📱 Product: *${p.name}* (${p.storage})\n` +
    `💰 Price: *₹${p.price.toLocaleString('en-IN')}*\n` +
    `💳 Payment: COD (Open Box)\n\n` +
    `👤 Name: ${session.data.customerName}\n` +
    `📞 Phone: ${session.data.customerPhone}\n` +
    `📍 Address: ${session.data.customerAddress}` +
    serviceInfo + `\n\n` +
    t('order_confirm', lang);
}

function handleOrderConfirm(session, input, lang) {
  if (input === 'confirm' || input === 'yes' || input === 'haan') {
    const order = orderManager.createOrder({
      product: session.data.product,
      customerName: session.data.customerName,
      customerPhone: session.data.customerPhone,
      customerAddress: session.data.customerAddress
    });

    // Create shipment
    const shipment = shipping.createShipment(order.orderId, order);

    // CRM updates
    crm.updateCustomer(session.data.customerPhone, {
      name: session.data.customerName,
      address: session.data.customerAddress,
      tags: ['ordered', 'cod_customer']
    });
    crm.recordPurchase(session.data.customerPhone, order);

    // Lead funnel
    leadFunnel.trackEvent(session.data._userId, 'ORDER_COMPLETED', {
      orderId: order.orderId,
      product: order.product.name,
      amount: order.product.price
    });

    // Webhooks
    webhooks.triggerEvent('NEW_ORDER', {
      orderId: order.orderId,
      product: order.product.name,
      amount: order.product.price,
      customer: session.data.customerName
    });

    // Sheets sync
    sheetsSync.logOrder(order);
    sheetsSync.logCustomer(crm.getOrCreateCustomer(session.data.customerPhone));

    const userId = session.data._userId;
    session.state = 'MAIN_MENU';
    session.data = { _userId: userId };

    return `🎉 *${t('order_success', lang)}*\n\n` +
      `📋 Order ID: *${order.orderId}*\n` +
      `📱 Product: ${order.product.name}\n` +
      `💰 Amount: ₹${order.product.price.toLocaleString('en-IN')}\n` +
      `🔖 AWB: *${shipment.awb}*\n` +
      `${shipment.courier.logo} Courier: ${shipment.courier.name}\n` +
      `🚚 Est. Delivery: ${new Date(shipment.estimatedDelivery).toLocaleDateString('en-IN')}\n\n` +
      `You'll receive updates here on WhatsApp.\n` +
      `Track anytime — type *TRACK*\n\n` +
      `Thank you for choosing Evaara! 🙏\n\nType *MENU* for more options.`;
  } else if (input === 'cancel' || input === 'no' || input === 'nahi') {
    const userId = session.data._userId;
    session.state = 'MAIN_MENU';
    session.data = { _userId: userId };
    return "❌ Order cancelled.\n\nType *MENU* to continue browsing.";
  }
  return t('order_confirm', lang);
}

// ========== Track Order ==========

function handleTrackOrder(session, input) {
  const orderId = input.toUpperCase().trim();
  const order = orderManager.getOrder(orderId);
  session.state = 'MAIN_MENU';

  if (!order) {
    return `❌ Order *${orderId}* not found.\n\nPlease check the order ID and try again.\nType *TRACK* to try again or *MENU* for options.`;
  }

  // Check for shipment details
  const shipment = shipping.getShipmentByOrder(orderId);

  const statusEmoji = {
    confirmed: '✅', processing: '⚙️', shipped: '🚚', out_for_delivery: '📦', delivered: '🎉'
  };

  let reply = `📦 *Order Status: ${order.orderId}*\n\n` +
    `📱 Product: ${order.product.name}\n` +
    `👤 Name: ${order.customerName}\n` +
    `${statusEmoji[order.status] || '📋'} Status: *${order.status.replace(/_/g, ' ').toUpperCase()}*\n` +
    `📅 Ordered: ${new Date(order.createdAt).toLocaleDateString('en-IN')}\n`;

  if (shipment) {
    reply += `\n🔖 AWB: *${shipment.awb}*\n`;
    reply += `${shipment.courier.logo} Courier: ${shipment.courier.name}\n`;
    reply += `📅 Est. Delivery: ${new Date(shipment.estimatedDelivery).toLocaleDateString('en-IN')}\n`;
    reply += `\n📍 *Tracking Timeline:*\n`;
    shipment.timeline.forEach(t => {
      const time = new Date(t.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      reply += `• ${t.description} (${time})\n`;
    });
  }

  reply += `\nType *MENU* for more options.`;
  return reply;
}

// ========== EMI Calculator ==========

function handleEMISelect(session, input) {
  const models = smartFAQ.getAllModels();
  const idx = parseInt(input) - 1;
  if (isNaN(idx) || idx < 0 || idx >= models.length) {
    return "Please select a valid number (1-" + models.length + ") or type *MENU*";
  }
  session.state = 'MAIN_MENU';
  return smartFAQ.calculateEMI(models[idx].price);
}

// ========== Product Comparison ==========

function handleCompareSelect1(session, input) {
  const models = smartFAQ.getAllModels();
  const idx = parseInt(input) - 1;
  if (isNaN(idx) || idx < 0 || idx >= models.length) {
    return "Please select a valid number (1-" + models.length + ")";
  }
  session.data.compareModel1 = models[idx];
  session.state = 'COMPARE_SELECT_2';
  return buildModelList(`📊 Selected: *${models[idx].name}*\n\nNow select *second* product:`);
}

function handleCompareSelect2(session, input) {
  const models = smartFAQ.getAllModels();
  const idx = parseInt(input) - 1;
  if (isNaN(idx) || idx < 0 || idx >= models.length) {
    return "Please select a valid number (1-" + models.length + ")";
  }
  session.state = 'MAIN_MENU';
  return smartFAQ.compareProducts(session.data.compareModel1, models[idx]);
}

function buildModelList(header) {
  const models = smartFAQ.getAllModels();
  let reply = header + "\n\n";
  models.forEach((m, i) => {
    reply += `${i + 1}. ${m.name} — ₹${m.price.toLocaleString('en-IN')}\n`;
  });
  reply += "\n👉 Reply with a number";
  return reply;
}

// ========== Review System ==========

function handleReviewRating(session, input) {
  const rating = parseInt(input);
  if (isNaN(rating) || rating < 1 || rating > 5) {
    return "Please rate 1-5 stars (1=Poor, 5=Excellent):";
  }
  session.data.reviewRating = rating;
  session.state = 'REVIEW_COMMENT';
  return `⭐ Rating: ${'⭐'.repeat(rating)}\n\nPlease share a brief comment about your experience (or type *SKIP*):`;
}

function handleReviewComment(session, input) {
  const comment = input.toLowerCase() === 'skip' ? '' : input;
  session.state = 'MAIN_MENU';

  webhooks.triggerEvent('REVIEW_RECEIVED', {
    userId: session.data._userId,
    rating: session.data.reviewRating,
    comment
  });

  return `🙏 *Thank you for your review!*\n\n⭐ Rating: ${'⭐'.repeat(session.data.reviewRating)}` +
    (comment ? `\n💬 "${comment}"` : '') +
    `\n\nYour feedback helps us serve you better!\nType *MENU* for more options.`;
}

// ========== Serviceability Check ==========

function formatServiceability(result) {
  if (!result.serviceable) {
    return `❌ *Pincode not serviceable*\n\nPlease check the pincode or type *AGENT* for assistance.`;
  }
  let reply = `📍 *Delivery to ${result.pincode}*\n\n`;
  reply += `✅ Serviceable — ${result.zone} zone\n`;
  reply += `🚚 Estimated: ${result.estimatedDays} business days\n`;
  reply += `💰 COD: ${result.codAvailable ? '✅ Available' : '❌ Not available'}\n`;
  reply += `📦 Open Box: ${result.openBoxAvailable ? '✅ Available' : '❌ Not available'}\n\n`;
  reply += `*Available Couriers:*\n`;
  result.availableCouriers.forEach(c => {
    reply += `${c.logo} ${c.name}\n`;
  });
  reply += `\nType *MENU* for more options.`;
  return reply;
}

// ========== Offers & Exchange ==========

function buildOffersList() {
  let reply = `🔥 *Today's Offers at Evaara*\n`;
  reply += `━━━━━━━━━━━━━━━━━━━━\n\n`;
  offers.forEach((o, i) => {
    reply += `${o.emoji} *${o.name}*\n`;
    reply += `   ${o.description}\n`;
    reply += `   Valid till: ${o.validTill}\n\n`;
  });
  reply += `━━━━━━━━━━━━━━━━━━━━\n`;
  reply += `💡 _Offers auto-applied at checkout!_\n\n`;
  reply += `👉 Type *BROWSE* to shop now\n`;
  reply += `👉 Type *EXCHANGE* for trade-in deals`;
  return reply;
}

function buildExchangeList() {
  let reply = `♻️ *Exchange / Trade-In Program*\n`;
  reply += `━━━━━━━━━━━━━━━━━━━━\n\n`;
  reply += `Get the best value for your old phone!\n\n`;
  const entries = Object.values(exchangeValues);
  entries.forEach((e, i) => {
    reply += `${i + 1}. ${e.name} — Up to *₹${e.value.toLocaleString('en-IN')}*\n`;
  });
  reply += `\n💡 _+ Extra ₹3,000 Exchange Bonus this month!_\n\n`;
  reply += `👉 Reply with a *number* for upgrade options\n`;
  reply += `👉 Type *MENU* to go back`;
  return reply;
}

function handleExchangeSelect(session, input) {
  const entries = Object.values(exchangeValues);
  const idx = parseInt(input) - 1;
  if (isNaN(idx) || idx < 0 || idx >= entries.length) {
    if (input.toLowerCase() === 'menu') {
      session.state = 'MAIN_MENU';
      return t('main_menu', session.language);
    }
    return "Please select a valid number (1-" + entries.length + ") or type *MENU*";
  }

  const old = entries[idx];
  const bonus = 3000;
  const totalValue = old.value + bonus;
  session.state = 'MAIN_MENU';

  // Build upgrade suggestions
  const allModels = smartFAQ.getAllModels();
  const upgrades = allModels.filter(m => m.price > totalValue).slice(0, 4);

  let reply = `♻️ *Exchange Value: ${old.name}*\n\n`;
  reply += `📱 Your Phone: ${old.name}\n`;
  reply += `💰 Trade-in Value: *₹${old.value.toLocaleString('en-IN')}*\n`;
  reply += `🎁 Exchange Bonus: *₹${bonus.toLocaleString('en-IN')}*\n`;
  reply += `━━━━━━━━━━━━━━━━━━━━\n`;
  reply += `✨ Total Benefit: *₹${totalValue.toLocaleString('en-IN')}*\n\n`;

  if (upgrades.length > 0) {
    reply += `📱 *Recommended Upgrades:*\n\n`;
    upgrades.forEach(u => {
      const effective = (u.offerPrice || u.price) - totalValue;
      reply += `• *${u.name}* — ₹${(u.offerPrice || u.price).toLocaleString('en-IN')}\n`;
      reply += `  After exchange: *₹${effective.toLocaleString('en-IN')}*\n\n`;
    });
  }

  reply += `👉 Type *BROWSE* to explore products\n`;
  reply += `👉 Type *AGENT* to arrange pickup`;
  return reply;
}

module.exports = { handleMessage, getSession, resetSession, sessions };
