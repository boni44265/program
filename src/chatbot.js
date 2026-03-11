// Evaara WhatsApp Chatbot Engine — Enhanced with CRM & Analytics
const { v4: uuidv4 } = require('uuid');
const { products, faqs } = require('./data/catalog');
const orderManager = require('./orderManager');
const crm = require('./crm');
const sheetsSync = require('./sheetsSync');

// Session store (in-memory for demo; use Redis/DB in production)
const sessions = new Map();

function getSession(userId) {
  if (!sessions.has(userId)) {
    sessions.set(userId, {
      state: 'WELCOME',
      data: {},
      history: [],
      createdAt: new Date(),
      messageCount: 0,
      lastActive: new Date()
    });
  }
  const s = sessions.get(userId);
  s.lastActive = new Date();
  s.messageCount++;
  return s;
}

function resetSession(userId) {
  sessions.delete(userId);
}

// Main message handler
function handleMessage(userId, rawMessage) {
  const message = rawMessage.trim();
  const session = getSession(userId);
  const lower = message.toLowerCase();

  // Log to history
  session.history.push({ role: 'user', text: message, time: new Date() });

  // CRM tracking
  crm.recordEnquiry(userId);

  let reply;
  let replyType = 'text'; // text, product_card, order_confirmation, image

  // Global commands (work from any state)
  if (lower === 'menu' || lower === 'hi' || lower === 'hello' || lower === 'start') {
    session.state = 'MAIN_MENU';
    session.data = { _userId: userId };
    reply = mainMenu();
  } else if (lower === 'agent' || lower === 'human' || lower === 'support') {
    reply = connectAgent();
  } else if (lower === 'track' || lower === 'status') {
    session.state = 'TRACK_ORDER';
    reply = "📦 *Track Your Order*\n\nPlease enter your *Order ID* (e.g., EVA-XXXXXX):";
  } else {
    // State-based routing
    switch (session.state) {
      case 'WELCOME':
        session.state = 'MAIN_MENU';
        session.data._userId = userId;
        reply = welcomeMessage() + '\n\n' + mainMenu();
        break;
      case 'MAIN_MENU':
        reply = handleMainMenu(session, lower);
        break;
      case 'BROWSE_BRAND':
        reply = handleBrandSelection(session, lower);
        break;
      case 'BROWSE_MODELS':
        reply = handleModelSelection(session, lower, message);
        break;
      case 'PRODUCT_DETAIL':
        reply = handleProductAction(session, lower);
        break;
      case 'ORDER_NAME':
        reply = handleOrderName(session, message);
        break;
      case 'ORDER_PHONE':
        reply = handleOrderPhone(session, message);
        break;
      case 'ORDER_ADDRESS':
        reply = handleOrderAddress(session, message);
        break;
      case 'ORDER_CONFIRM':
        reply = handleOrderConfirm(session, lower);
        break;
      case 'TRACK_ORDER':
        reply = handleTrackOrder(session, message);
        break;
      default:
        // Try FAQ matching
        reply = matchFAQ(lower);
        if (!reply) {
          reply = fallbackReply();
        }
    }
  }

  session.history.push({ role: 'bot', text: reply, time: new Date() });

  // Build contextual quick replies
  const quickReplies = getQuickReplies(session.state);

  return { reply, quickReplies, replyType };
}

function getQuickReplies(state) {
  switch (state) {
    case 'MAIN_MENU':
      return [
        { text: '1', label: '📱 Browse' },
        { text: '3', label: '🛒 Order' },
        { text: '4', label: '📦 Track' },
        { text: '5', label: '❓ FAQ' },
        { text: 'Agent', label: '👨‍💼 Agent' }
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
        { text: '1', label: '🛒 Order Now' },
        { text: '2', label: '↩️ Back' },
        { text: 'Menu', label: '📋 Menu' },
        { text: 'Agent', label: '👨‍💼 Agent' }
      ];
    case 'ORDER_CONFIRM':
      return [
        { text: 'Confirm', label: '✅ Confirm' },
        { text: 'Cancel', label: '❌ Cancel' }
      ];
    case 'TRACK_ORDER':
      return [
        { text: 'Menu', label: '📋 Menu' }
      ];
    default:
      return [
        { text: 'Menu', label: '📋 Menu' },
        { text: 'Agent', label: '👨‍💼 Agent' }
      ];
  }
}

// ========== Message Builders ==========

function welcomeMessage() {
  return "🙏 *Welcome to Evaara Technology!*\n\n" +
    "India's trusted destination for *genuine Apple, Samsung & Google Pixel* products.\n\n" +
    "✅ 100% Authentic Products\n" +
    "📦 COD Open Box Delivery\n" +
    "🛡️ Full Manufacturer Warranty\n" +
    "🚚 Pan-India Delivery";
}

function mainMenu() {
  return "📋 *How can we help you today?*\n\n" +
    "1️⃣ Browse Products\n" +
    "2️⃣ Check Prices\n" +
    "3️⃣ Place an Order\n" +
    "4️⃣ Track Order\n" +
    "5️⃣ FAQs & Policies\n" +
    "6️⃣ Talk to an Agent\n\n" +
    "👉 Reply with a *number* or type your query!";
}

function connectAgent() {
  return "👨‍💼 *Connecting you to an agent...*\n\n" +
    "🕐 Average response time: *under 2 minutes*\n\n" +
    "A team member will respond shortly. You can also continue browsing — type *MENU* anytime.\n\n" +
    "⚡ _[In production, this routes to multi-agent team inbox]_";
}

function fallbackReply() {
  return "🤔 I didn't quite understand that.\n\n" +
    "Here's what you can do:\n" +
    "• Type *MENU* to see options\n" +
    "• Type *TRACK* to track an order\n" +
    "• Type *AGENT* to talk to a person\n" +
    "• Or ask about any product/policy!";
}

// ========== State Handlers ==========

function handleMainMenu(session, input) {
  switch (input) {
    case '1':
    case '2':
    case 'browse':
    case 'products':
    case 'price':
    case 'prices':
      session.state = 'BROWSE_BRAND';
      return "📱 *Select a Brand:*\n\n" +
        "1️⃣ Apple iPhone\n" +
        "2️⃣ Samsung Galaxy\n" +
        "3️⃣ Google Pixel\n\n" +
        "👉 Reply with a number";
    case '3':
    case 'order':
    case 'buy':
      session.state = 'BROWSE_BRAND';
      session.data.ordering = true;
      return "🛒 *Place an Order*\n\nFirst, select the brand:\n\n" +
        "1️⃣ Apple iPhone\n" +
        "2️⃣ Samsung Galaxy\n" +
        "3️⃣ Google Pixel\n\n" +
        "👉 Reply with a number";
    case '4':
    case 'track':
      session.state = 'TRACK_ORDER';
      return "📦 *Track Your Order*\n\nPlease enter your *Order ID* (e.g., EVA-XXXXXX):";
    case '5':
    case 'faq':
    case 'faqs':
    case 'policy':
      return faqMenu();
    case '6':
    case 'agent':
      return connectAgent();
    default:
      // Try FAQ match
      const faqReply = matchFAQ(input);
      if (faqReply) return faqReply;
      return "Please select an option (1-6) or type *MENU*";
  }
}

function faqMenu() {
  return "❓ *Frequently Asked Questions:*\n\n" +
    "Ask about any of these:\n" +
    "• *Genuine products?* — Are your products real?\n" +
    "• *Payment options?* — COD, UPI, Cards\n" +
    "• *Delivery time?* — Shipping duration\n" +
    "• *Warranty?* — Warranty coverage\n" +
    "• *Returns?* — Return & replacement policy\n" +
    "• *Open Box?* — How open box delivery works\n" +
    "• *Bulk orders?* — Wholesale enquiries\n\n" +
    "Type your question or type *MENU* to go back!";
}

function handleBrandSelection(session, input) {
  const brandMap = { '1': 'apple', '2': 'samsung', '3': 'pixel', apple: 'apple', iphone: 'apple', samsung: 'samsung', galaxy: 'samsung', pixel: 'pixel', google: 'pixel' };
  const brandKey = brandMap[input];

  if (!brandKey || !products[brandKey]) {
    return "Please select a valid brand:\n1️⃣ Apple\n2️⃣ Samsung\n3️⃣ Google Pixel";
  }

  const brand = products[brandKey];
  session.data.brand = brandKey;
  session.state = 'BROWSE_MODELS';

  // CRM: track brand interest
  crm.recordBrowse(session.data._userId || 'unknown', brandKey);

  let reply = `📱 *${brand.name} — Available Models:*\n\n`;
  brand.models.forEach((model, i) => {
    reply += `${i + 1}️⃣ *${model.name}* — ${model.storage}\n   💰 ₹${model.price.toLocaleString('en-IN')}\n\n`;
  });
  reply += "👉 Reply with a *number* to see details";
  return reply;
}

function handleModelSelection(session, lower, original) {
  const brand = products[session.data.brand];
  if (!brand) { session.state = 'MAIN_MENU'; return mainMenu(); }

  const index = parseInt(original) - 1;
  if (isNaN(index) || index < 0 || index >= brand.models.length) {
    return "Please select a valid model number (1-" + brand.models.length + ")";
  }

  const model = brand.models[index];
  session.data.product = model;
  session.state = 'PRODUCT_DETAIL';

  return `${model.emoji} *${model.name}*\n\n` +
    `💾 Storage: ${model.storage}\n` +
    `💰 Price: *₹${model.price.toLocaleString('en-IN')}*\n\n` +
    `✅ 100% Genuine & Authentic\n` +
    `📦 COD Open Box Delivery\n` +
    `🛡️ Full Manufacturer Warranty\n` +
    `🚚 Pan-India Delivery\n\n` +
    `What would you like to do?\n` +
    `1️⃣ *Order Now* (COD)\n` +
    `2️⃣ Back to Models\n` +
    `3️⃣ Main Menu\n` +
    `4️⃣ Talk to Agent`;
}

function handleProductAction(session, input) {
  switch (input) {
    case '1':
    case 'yes':
    case 'order':
    case 'buy':
      session.state = 'ORDER_NAME';
      return `🛒 *Ordering: ${session.data.product.name}*\n` +
        `💰 Price: ₹${session.data.product.price.toLocaleString('en-IN')} (COD)\n\n` +
        `Let's collect your details.\n\n` +
        `📝 Please enter your *full name*:`;
    case '2':
    case 'back':
      session.state = 'BROWSE_MODELS';
      return handleBrandSelection({ data: {}, state: '' }, session.data.brand === 'apple' ? '1' : session.data.brand === 'samsung' ? '2' : '3');
    case '3':
    case 'menu':
      session.state = 'MAIN_MENU';
      return mainMenu();
    case '4':
    case 'agent':
      return connectAgent();
    default:
      return "Please select an option (1-4)";
  }
}

// ========== Order Flow ==========

function handleOrderName(session, input) {
  if (input.length < 2) return "Please enter a valid name:";
  session.data.customerName = input;
  session.state = 'ORDER_PHONE';
  return `✅ Name: *${input}*\n\n📱 Please enter your *phone number* (10 digits):`;
}

function handleOrderPhone(session, input) {
  const phone = input.replace(/[\s\-\+]/g, '');
  if (!/^\d{10,13}$/.test(phone)) {
    return "⚠️ Please enter a valid 10-digit phone number:";
  }
  session.data.customerPhone = phone;
  session.state = 'ORDER_ADDRESS';
  return `✅ Phone: *${phone}*\n\n📍 Please enter your *complete delivery address* with *pincode*:`;
}

function handleOrderAddress(session, input) {
  if (input.length < 10) return "⚠️ Please enter a complete address including pincode:";
  session.data.customerAddress = input;
  session.state = 'ORDER_CONFIRM';

  const p = session.data.product;
  return `📋 *Order Summary*\n\n` +
    `📱 Product: *${p.name}* (${p.storage})\n` +
    `💰 Price: *₹${p.price.toLocaleString('en-IN')}*\n` +
    `💳 Payment: COD (Open Box)\n\n` +
    `👤 Name: ${session.data.customerName}\n` +
    `📞 Phone: ${session.data.customerPhone}\n` +
    `📍 Address: ${session.data.customerAddress}\n\n` +
    `✅ Type *CONFIRM* to place order\n` +
    `❌ Type *CANCEL* to cancel`;
}

function handleOrderConfirm(session, input) {
  if (input === 'confirm' || input === 'yes') {
    const order = orderManager.createOrder({
      product: session.data.product,
      customerName: session.data.customerName,
      customerPhone: session.data.customerPhone,
      customerAddress: session.data.customerAddress
    });

    // CRM: record purchase and update customer profile
    crm.updateCustomer(session.data.customerPhone, {
      name: session.data.customerName,
      address: session.data.customerAddress,
      tags: ['ordered', 'cod_customer']
    });
    crm.recordPurchase(session.data.customerPhone, order);

    // Sheets: log order
    sheetsSync.logOrder(order);
    sheetsSync.logCustomer(crm.getOrCreateCustomer(session.data.customerPhone));

    session.state = 'MAIN_MENU';
    session.data = { _userId: session.data._userId };

    return `🎉 *Order Placed Successfully!*\n\n` +
      `📋 Order ID: *${order.orderId}*\n` +
      `📱 Product: ${order.product.name}\n` +
      `💰 Amount: ₹${order.product.price.toLocaleString('en-IN')}\n` +
      `🚚 Estimated Delivery: 3–5 business days\n\n` +
      `You'll receive updates here on WhatsApp.\n` +
      `Track anytime — type *TRACK*\n\n` +
      `Thank you for choosing Evaara! 🙏\n\n` +
      `Type *MENU* for more options.`;
  } else if (input === 'cancel' || input === 'no') {
    session.state = 'MAIN_MENU';
    session.data = { _userId: session.data._userId };
    return "❌ Order cancelled.\n\nType *MENU* to continue browsing.";
  }
  return "Type *CONFIRM* to place order or *CANCEL* to cancel.";
}

// ========== Track Order ==========

function handleTrackOrder(session, input) {
  const orderId = input.toUpperCase().trim();
  const order = orderManager.getOrder(orderId);

  session.state = 'MAIN_MENU';

  if (!order) {
    return `❌ Order *${orderId}* not found.\n\nPlease check the order ID and try again.\nType *TRACK* to try again or *MENU* for options.`;
  }

  const statusEmoji = {
    confirmed: '✅', processing: '⚙️', shipped: '🚚', out_for_delivery: '📦', delivered: '🎉'
  };

  return `📦 *Order Status: ${order.orderId}*\n\n` +
    `📱 Product: ${order.product.name}\n` +
    `👤 Name: ${order.customerName}\n` +
    `${statusEmoji[order.status] || '📋'} Status: *${order.status.replace(/_/g, ' ').toUpperCase()}*\n` +
    `📅 Ordered: ${new Date(order.createdAt).toLocaleDateString('en-IN')}\n\n` +
    `Type *MENU* for more options.`;
}

// ========== FAQ Matcher ==========

function matchFAQ(input) {
  for (const faq of faqs) {
    for (const keyword of faq.keywords) {
      if (input.includes(keyword)) {
        return faq.answer + "\n\nType *MENU* for more options.";
      }
    }
  }
  return null;
}

// ========== Exports ==========

module.exports = { handleMessage, getSession, resetSession, sessions };
