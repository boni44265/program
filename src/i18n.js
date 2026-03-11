// Evaara Hindi Language Support
// Bilingual chatbot responses (English + Hindi)

const translations = {
  welcome: {
    en: "🙏 *Welcome to Evaara Technology!*\n\nIndia's trusted destination for *genuine Apple, Samsung & Google Pixel* products.\n\n✅ 100% Authentic Products\n📦 COD Open Box Delivery\n🛡️ Full Manufacturer Warranty\n🚚 Pan-India Delivery",
    hi: "🙏 *ईवारा टेक्नोलॉजी में आपका स्वागत है!*\n\n*असली Apple, Samsung और Google Pixel* उत्पादों के लिए भारत का भरोसेमंद ठिकाना।\n\n✅ 100% प्रमाणित उत्पाद\n📦 COD ओपन बॉक्स डिलीवरी\n🛡️ पूर्ण निर्माता वारंटी\n🚚 पूरे भारत में डिलीवरी"
  },
  main_menu: {
    en: "📋 *How can we help you today?*\n\n1️⃣ Browse Products\n2️⃣ Check Prices\n3️⃣ Place an Order\n4️⃣ Track Order\n5️⃣ FAQs & Policies\n6️⃣ Talk to an Agent\n7️⃣ हिंदी / Hindi\n\n👉 Reply with a *number* or type your query!",
    hi: "📋 *आज हम आपकी कैसे मदद कर सकते हैं?*\n\n1️⃣ प्रोडक्ट देखें\n2️⃣ कीमत जानें\n3️⃣ ऑर्डर करें\n4️⃣ ऑर्डर ट्रैक करें\n5️⃣ सवाल-जवाब\n6️⃣ एजेंट से बात करें\n7️⃣ English\n\n👉 *नंबर* लिखें या अपना सवाल टाइप करें!"
  },
  select_brand: {
    en: "📱 *Select a Brand:*\n\n1️⃣ Apple iPhone\n2️⃣ Samsung Galaxy\n3️⃣ Google Pixel\n\n👉 Reply with a number",
    hi: "📱 *ब्रांड चुनें:*\n\n1️⃣ Apple iPhone\n2️⃣ Samsung Galaxy\n3️⃣ Google Pixel\n\n👉 नंबर लिखें"
  },
  enter_name: {
    en: "📝 Please enter your *full name*:",
    hi: "📝 कृपया अपना *पूरा नाम* लिखें:"
  },
  enter_phone: {
    en: "📱 Please enter your *phone number* (10 digits):",
    hi: "📱 कृपया अपना *फ़ोन नंबर* लिखें (10 अंक):"
  },
  enter_address: {
    en: "📍 Please enter your *complete delivery address* with *pincode*:",
    hi: "📍 कृपया अपना *पूरा डिलीवरी पता* और *पिनकोड* लिखें:"
  },
  order_confirm: {
    en: "✅ Type *CONFIRM* to place order\n❌ Type *CANCEL* to cancel",
    hi: "✅ ऑर्डर करने के लिए *CONFIRM* लिखें\n❌ रद्द करने के लिए *CANCEL* लिखें"
  },
  order_success: {
    en: "🎉 *Order Placed Successfully!*",
    hi: "🎉 *ऑर्डर सफलतापूर्वक दर्ज हो गया!*"
  },
  connect_agent: {
    en: "👨‍💼 *Connecting you to an agent...*\n\n🕐 Average response time: *under 2 minutes*",
    hi: "👨‍💼 *आपको एजेंट से जोड़ रहे हैं...*\n\n🕐 औसत प्रतिक्रिया समय: *2 मिनट से कम*"
  },
  fallback: {
    en: "🤔 I didn't quite understand that.\n\n• Type *MENU* to see options\n• Type *TRACK* to track an order\n• Type *AGENT* to talk to a person",
    hi: "🤔 मैं समझ नहीं पाया।\n\n• विकल्प देखने के लिए *MENU* लिखें\n• ऑर्डर ट्रैक करने के लिए *TRACK* लिखें\n• एजेंट से बात करने के लिए *AGENT* लिखें"
  },
  track_prompt: {
    en: "📦 *Track Your Order*\n\nPlease enter your *Order ID* (e.g., EVA-XXXXXX):",
    hi: "📦 *ऑर्डर ट्रैक करें*\n\nकृपया अपना *ऑर्डर ID* लिखें (जैसे EVA-XXXXXX):"
  },
  faq_menu: {
    en: "❓ *Frequently Asked Questions:*\n\nAsk about:\n• *Genuine products?*\n• *Payment options?*\n• *Delivery time?*\n• *Warranty?*\n• *Returns?*\n• *Open Box?*\n• *Bulk orders?*",
    hi: "❓ *अक्सर पूछे जाने वाले सवाल:*\n\nपूछें:\n• *प्रोडक्ट असली हैं?*\n• *पेमेंट के तरीके?*\n• *डिलीवरी का समय?*\n• *वारंटी?*\n• *रिटर्न पॉलिसी?*\n• *ओपन बॉक्स?*\n• *बल्क ऑर्डर?*"
  },
  cod_info: {
    en: "💳 *Payment Options:*\n\n✅ COD (Cash on Delivery)\n✅ UPI / Google Pay / PhonePe\n✅ Bank Transfer\n✅ Credit/Debit Card",
    hi: "💳 *पेमेंट के तरीके:*\n\n✅ COD (कैश ऑन डिलीवरी)\n✅ UPI / Google Pay / PhonePe\n✅ बैंक ट्रांसफर\n✅ क्रेडिट/डेबिट कार्ड"
  },
  delivery_info: {
    en: "🚚 *Delivery Information:*\n\nMetro: 2-3 days\nTier-1: 3-5 days\nOthers: 5-7 days",
    hi: "🚚 *डिलीवरी जानकारी:*\n\nमेट्रो शहर: 2-3 दिन\nटीयर-1 शहर: 3-5 दिन\nअन्य: 5-7 दिन"
  },
  warranty_info: {
    en: "🛡️ Full 1-year manufacturer warranty on all products.",
    hi: "🛡️ सभी उत्पादों पर 1 साल की पूर्ण निर्माता वारंटी।"
  },
  language_switched: {
    en: "🌐 Language switched to *English*",
    hi: "🌐 भाषा *हिंदी* में बदल गई"
  }
};

// Detect Hindi input
const hindiPatterns = [
  'kya', 'hai', 'hain', 'kaise', 'kab', 'kahan', 'kitna', 'kitne',
  'chahiye', 'dijiye', 'batao', 'bataiye', 'milega', 'milenge',
  'acha', 'theek', 'haan', 'nahi', 'nahin', 'ji',
  'phone', 'mobile', 'order', 'delivery', 'price', // These are commonly used in Hindi too
  'hindi', 'bhasha', 'namaste', 'namaskar', 'dhanyavaad', 'shukriya',
  'paisa', 'paise', 'rupaye', 'rupee', 'warranty', 'wapas', 'badal',
  'purana', 'naya', 'accha', 'bura', 'sasta', 'mehnga',
  'khareedna', 'lena', 'dena', 'dekhna', 'dikhao', 'dikhaye'
];

function detectLanguage(text) {
  const lower = text.toLowerCase();
  
  // Check for Devanagari script
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  
  // Check for Hindi romanized words
  const words = lower.split(/\s+/);
  let hindiScore = 0;
  for (const word of words) {
    if (hindiPatterns.includes(word)) hindiScore++;
  }
  
  return hindiScore >= 2 ? 'hi' : 'en';
}

function t(key, lang = 'en') {
  const entry = translations[key];
  if (!entry) return null;
  return entry[lang] || entry['en'];
}

function getAvailableLanguages() {
  return [
    { code: 'en', name: 'English', emoji: '🇬🇧' },
    { code: 'hi', name: 'हिंदी (Hindi)', emoji: '🇮🇳' }
  ];
}

module.exports = { translations, detectLanguage, t, getAvailableLanguages, hindiPatterns };
