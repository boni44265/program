// Evaara AI-Powered Smart FAQ Engine
// Fuzzy matching, intent classification, multi-keyword scoring, and NLP-like responses

const { products, faqs } = require('./data/catalog');

// Extended knowledge base with intent classification
const intents = [
  {
    intent: 'greeting',
    patterns: ['hi', 'hello', 'hey', 'namaste', 'good morning', 'good evening', 'good afternoon', 'hii', 'hiiii', 'hlo', 'namaskar'],
    response: null // handled by chatbot state machine
  },
  {
    intent: 'price_query',
    patterns: ['price', 'cost', 'rate', 'kitna', 'kya price', 'how much', 'what price', 'cheapest', 'expensive', 'budget', 'range'],
    response: null // handled by product flow
  },
  {
    intent: 'availability',
    patterns: ['available', 'in stock', 'stock', 'do you have', 'is available', 'got', 'mil jayega', 'milega'],
    response: "✅ *Product Availability*\n\nYes! We have all listed products in stock.\n\n📱 Apple iPhone (6 models)\n📱 Samsung Galaxy (5 models)\n📱 Google Pixel (3 models)\n\nType *BROWSE* to see all models with prices!"
  },
  {
    intent: 'emi_query',
    patterns: ['emi', 'installment', 'monthly', 'finance', 'loan', 'credit', 'bajaj', 'no cost emi'],
    response: "💳 *EMI & Financing Options:*\n\nType *EMI* followed by model number to see EMI calculator.\n\nWe support:\n✅ Bajaj Finserv No-Cost EMI\n✅ Credit Card EMI (3/6/9/12 months)\n✅ Debit Card EMI (select banks)\n\n_Example: Type *EMI* to see options_"
  },
  {
    intent: 'compare',
    patterns: ['compare', 'vs', 'versus', 'difference', 'which is better', 'comparison', 'better'],
    response: "📊 *Product Comparison*\n\nType *COMPARE* to compare two models side by side!\n\nI can help you compare:\n• iPhone 16 Pro Max vs Samsung S25 Ultra\n• Any two models from our catalog\n\n_Type COMPARE to start_"
  },
  {
    intent: 'location',
    patterns: ['shop', 'store', 'office', 'visit', 'address', 'location', 'where', 'showroom', 'kahan'],
    response: "📍 *Evaara Technology*\n\nWe are an online-first premium phone retailer delivering across India!\n\n🚚 Pan-India delivery (2-7 days)\n📦 COD Open Box Delivery\n📞 WhatsApp support: Available\n\n_No physical showroom — we deliver to your doorstep!_"
  },
  {
    intent: 'discount',
    patterns: ['discount', 'coupon', 'offer', 'deal', 'sale', 'promo', 'code', 'cashback'],
    response: "🎁 *Current Offers & Discounts:*\n\n⚡ Exchange bonus up to ₹5,000\n💳 Extra 5% off on prepaid orders\n🎉 Festival offers (seasonal)\n📱 Bundle deals available\n\nType *AGENT* for personalized discounts on specific models!"
  },
  {
    intent: 'exchange',
    patterns: ['exchange', 'trade in', 'old phone', 'swap', 'purana phone'],
    response: "🔄 *Phone Exchange Program:*\n\nTrade in your old phone for exciting discounts!\n\n✅ All brands accepted\n✅ Instant price estimate\n✅ Deducted from new phone price\n\nType *AGENT* to get an exchange quote!"
  },
  {
    intent: 'complaint',
    patterns: ['complaint', 'problem', 'issue', 'not working', 'defective', 'damaged', 'broken', 'angry', 'bad'],
    response: "⚠️ *We're sorry to hear that!*\n\nYour concern is important to us. Please:\n\n1️⃣ Share your Order ID\n2️⃣ Describe the issue\n3️⃣ Send a photo if applicable\n\nI'm connecting you to our support team...\n\n_Type AGENT for immediate assistance_"
  },
  {
    intent: 'thanks',
    patterns: ['thank', 'thanks', 'thankyou', 'thank you', 'great', 'awesome', 'perfect', 'nice', 'good'],
    response: "🙏 *Thank you!*\n\nGlad I could help! Is there anything else you'd like to know?\n\n• Type *MENU* for options\n• Type *BROWSE* to see products\n• Type *AGENT* to talk to a person"
  },
  {
    intent: 'bye',
    patterns: ['bye', 'goodbye', 'see you', 'later', 'exit', 'quit', 'close'],
    response: "👋 *Goodbye!*\n\nThank you for visiting Evaara Technology!\n\nFeel free to message us anytime. We're here 24/7! 🙏\n\n_Type HI to start a new conversation_"
  }
];

// Fuzzy string matching — Levenshtein distance
function levenshtein(a, b) {
  const matrix = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      matrix[i][j] = a[i - 1] === b[j - 1]
        ? matrix[i - 1][j - 1]
        : 1 + Math.min(matrix[i - 1][j], matrix[i][j - 1], matrix[i - 1][j - 1]);
    }
  }
  return matrix[a.length][b.length];
}

// Similarity score (0-1)
function similarity(a, b) {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

// Tokenize input into words
function tokenize(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s₹]/g, '').split(/\s+/).filter(Boolean);
}

// Smart FAQ matching with fuzzy + scoring
function smartMatch(input) {
  const lower = input.toLowerCase();
  const tokens = tokenize(input);

  // 1. Check intents first
  for (const intent of intents) {
    for (const pattern of intent.patterns) {
      if (lower.includes(pattern) || tokens.some(t => similarity(t, pattern) > 0.8)) {
        if (intent.response) return { type: 'intent', intent: intent.intent, response: intent.response, confidence: 0.9 };
        return null; // handled by chatbot
      }
    }
  }

  // 2. Check product name queries
  const productMatch = matchProductQuery(lower, tokens);
  if (productMatch) return productMatch;

  // 3. Score FAQ entries
  let bestFaq = null;
  let bestScore = 0;

  for (const faq of faqs) {
    let score = 0;
    for (const keyword of faq.keywords) {
      // Exact match
      if (lower.includes(keyword)) {
        score += 10;
        continue;
      }
      // Fuzzy match each token against each keyword
      for (const token of tokens) {
        const sim = similarity(token, keyword);
        if (sim > 0.75) score += sim * 7;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestFaq = faq;
    }
  }

  if (bestFaq && bestScore >= 5) {
    return { type: 'faq', response: bestFaq.answer, confidence: Math.min(bestScore / 15, 1) };
  }

  return null;
}

// Match product-specific queries
function matchProductQuery(lower, tokens) {
  const allModels = [];
  for (const [brandKey, brand] of Object.entries(products)) {
    for (const model of brand.models) {
      allModels.push({ ...model, brandKey, brandName: brand.name });
    }
  }

  for (const model of allModels) {
    const modelLower = model.name.toLowerCase();
    if (lower.includes(modelLower) || lower.includes(model.id)) {
      return {
        type: 'product_info',
        response: `${model.emoji} *${model.name}*\n\n` +
          `💾 Storage: ${model.storage}\n` +
          `💰 Price: *₹${model.price.toLocaleString('en-IN')}*\n\n` +
          `✅ 100% Genuine\n📦 COD Open Box Delivery\n🛡️ Full Warranty\n\n` +
          `Reply *ORDER* to buy or *BROWSE* for more models!`,
        confidence: 0.95
      };
    }
  }

  // Partial name match (e.g., "16 pro max", "s25 ultra")
  for (const model of allModels) {
    const parts = model.name.toLowerCase().split(/\s+/);
    const matchCount = parts.filter(p => tokens.some(t => t === p || similarity(t, p) > 0.8)).length;
    if (parts.length > 0 && matchCount >= Math.max(2, Math.ceil(parts.length / 2))) {
      return {
        type: 'product_info',
        response: `${model.emoji} *${model.name}*\n\n` +
          `💾 Storage: ${model.storage}\n` +
          `💰 Price: *₹${model.price.toLocaleString('en-IN')}*\n\n` +
          `Reply *ORDER* to buy or type the model number for details!`,
        confidence: matchCount / parts.length
      };
    }
  }

  return null;
}

// EMI Calculator
function calculateEMI(price) {
  const plans = [
    { months: 3, interest: 0, label: 'No-Cost EMI' },
    { months: 6, interest: 0, label: 'No-Cost EMI' },
    { months: 9, interest: 12, label: 'Low-Cost EMI' },
    { months: 12, interest: 14, label: 'Standard EMI' },
    { months: 18, interest: 16, label: 'Extended EMI' },
    { months: 24, interest: 18, label: 'Long Term EMI' }
  ];

  let reply = "💳 *EMI Calculator*\n\n";
  reply += `Product Price: *₹${price.toLocaleString('en-IN')}*\n\n`;

  for (const plan of plans) {
    const monthlyRate = plan.interest / 12 / 100;
    let emi;
    if (plan.interest === 0) {
      emi = Math.ceil(price / plan.months);
    } else {
      emi = Math.ceil(price * monthlyRate * Math.pow(1 + monthlyRate, plan.months) / (Math.pow(1 + monthlyRate, plan.months) - 1));
    }
    reply += `📅 *${plan.months} months* (${plan.label})\n   ₹${emi.toLocaleString('en-IN')}/month\n\n`;
  }

  reply += "✅ Bajaj Finserv | Credit Card | Debit Card\n";
  reply += "_Type AGENT for financing assistance_";
  return reply;
}

// Product Comparison
function compareProducts(model1, model2) {
  let reply = `📊 *Product Comparison*\n\n`;
  reply += `┌─────────────────────────┐\n`;
  reply += `│ ${model1.name} vs ${model2.name}\n`;
  reply += `├─────────────────────────┤\n`;
  reply += `│ Storage\n`;
  reply += `│ ${model1.storage}  vs  ${model2.storage}\n`;
  reply += `│\n`;
  reply += `│ Price\n`;
  reply += `│ ₹${model1.price.toLocaleString('en-IN')}  vs  ₹${model2.price.toLocaleString('en-IN')}\n`;
  reply += `│\n`;
  reply += `│ Difference: ₹${Math.abs(model1.price - model2.price).toLocaleString('en-IN')}\n`;
  reply += `└─────────────────────────┘\n\n`;

  if (model1.price < model2.price) {
    reply += `💡 *${model1.name}* is ₹${(model2.price - model1.price).toLocaleString('en-IN')} cheaper\n`;
  } else if (model2.price < model1.price) {
    reply += `💡 *${model2.name}* is ₹${(model1.price - model2.price).toLocaleString('en-IN')} cheaper\n`;
  } else {
    reply += `💡 Both models are the same price!\n`;
  }

  reply += `\nReply *ORDER* to buy or *BROWSE* for more models.`;
  return reply;
}

// Get all models flat list
function getAllModels() {
  const models = [];
  for (const [brandKey, brand] of Object.entries(products)) {
    for (const model of brand.models) {
      models.push({ ...model, brandKey, brandName: brand.name });
    }
  }
  return models;
}

// Find model by fuzzy name
function findModel(query) {
  const models = getAllModels();
  const lower = query.toLowerCase();

  // Exact ID match
  let match = models.find(m => m.id === lower);
  if (match) return match;

  // Exact name match
  match = models.find(m => m.name.toLowerCase() === lower);
  if (match) return match;

  // Partial name match
  match = models.find(m => lower.includes(m.name.toLowerCase()) || m.name.toLowerCase().includes(lower));
  if (match) return match;

  // Fuzzy match
  let best = null;
  let bestScore = 0;
  for (const m of models) {
    const score = similarity(lower, m.name.toLowerCase());
    if (score > bestScore && score > 0.5) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

module.exports = {
  smartMatch, calculateEMI, compareProducts, getAllModels, findModel,
  intents, levenshtein, similarity, tokenize
};
