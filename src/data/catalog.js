// Evaara Technology — Product Catalog V4
const products = {
  apple: {
    name: "Apple iPhone",
    brandEmoji: "🍎",
    models: [
      { id: "ip16pm", name: "iPhone 16 Pro Max", storage: "256GB", price: 144900, offerPrice: 139900, emoji: "📱", color: "Desert Titanium", display: '6.9" Super Retina XDR', camera: "48MP Triple", chip: "A18 Pro", highlights: ["5x Optical Zoom", "Titanium Design", "Action Button"], inStock: true },
      { id: "ip16p", name: "iPhone 16 Pro", storage: "256GB", price: 124900, offerPrice: 119900, emoji: "📱", color: "Natural Titanium", display: '6.3" Super Retina XDR', camera: "48MP Triple", chip: "A18 Pro", highlights: ["Camera Control", "ProMotion 120Hz", "USB-C"], inStock: true },
      { id: "ip16", name: "iPhone 16", storage: "128GB", price: 79900, offerPrice: 76900, emoji: "📱", color: "Ultramarine", display: '6.1" Super Retina XDR', camera: "48MP Dual", chip: "A18", highlights: ["Camera Control", "Action Button", "MagSafe"], inStock: true },
      { id: "ip15pm", name: "iPhone 15 Pro Max", storage: "256GB", price: 131900, offerPrice: 119900, emoji: "📱", color: "Blue Titanium", display: '6.7" Super Retina XDR', camera: "48MP Triple", chip: "A17 Pro", highlights: ["Titanium Build", "5x Zoom", "USB-C 3.0"], inStock: true },
      { id: "ip15p", name: "iPhone 15 Pro", storage: "128GB", price: 111900, offerPrice: 99900, emoji: "📱", color: "Black Titanium", display: '6.1" Super Retina XDR', camera: "48MP Triple", chip: "A17 Pro", highlights: ["Titanium Build", "3x Zoom", "Always-On"], inStock: true },
      { id: "ip15", name: "iPhone 15", storage: "128GB", price: 69900, offerPrice: 64900, emoji: "📱", color: "Pink", display: '6.1" Super Retina XDR', camera: "48MP Dual", chip: "A16 Bionic", highlights: ["Dynamic Island", "USB-C", "48MP Camera"], inStock: true }
    ]
  },
  samsung: {
    name: "Samsung Galaxy",
    brandEmoji: "💫",
    models: [
      { id: "s25u", name: "Galaxy S25 Ultra", storage: "256GB", price: 134999, offerPrice: 129999, emoji: "📱", color: "Titanium Black", display: '6.9" Dynamic AMOLED 2X', camera: "200MP Quad", chip: "Snapdragon 8 Elite", highlights: ["S Pen Built-in", "Galaxy AI", "Titanium Frame"], inStock: true },
      { id: "s25p", name: "Galaxy S25+", storage: "256GB", price: 99999, offerPrice: 95999, emoji: "📱", color: "Icy Blue", display: '6.7" Dynamic AMOLED 2X', camera: "50MP Triple", chip: "Snapdragon 8 Elite", highlights: ["Galaxy AI", "Vision Boost", "ProScaler"], inStock: true },
      { id: "s25", name: "Galaxy S25", storage: "128GB", price: 79999, offerPrice: 74999, emoji: "📱", color: "Navy", display: '6.2" Dynamic AMOLED 2X', camera: "50MP Triple", chip: "Snapdragon 8 Elite", highlights: ["Galaxy AI", "120Hz Display", "Gorilla Armor"], inStock: true },
      { id: "zfold6", name: "Galaxy Z Fold 6", storage: "256GB", price: 164999, offerPrice: 154999, emoji: "📱", color: "Silver Shadow", display: '7.6" Foldable AMOLED', camera: "50MP Triple", chip: "Snapdragon 8 Gen 3", highlights: ["Foldable Screen", "Multitasking", "FlexMode"], inStock: true },
      { id: "zflip6", name: "Galaxy Z Flip 6", storage: "256GB", price: 109999, offerPrice: 104999, emoji: "📱", color: "Mint", display: '6.7" Foldable AMOLED', camera: "50MP Dual", chip: "Snapdragon 8 Gen 3", highlights: ["Compact Fold", "FlexWindow", "Galaxy AI"], inStock: true }
    ]
  },
  pixel: {
    name: "Google Pixel",
    brandEmoji: "✨",
    models: [
      { id: "p9p", name: "Pixel 9 Pro", storage: "128GB", price: 109999, offerPrice: 104999, emoji: "📱", color: "Porcelain", display: '6.3" Super Actua LTPO', camera: "50MP Triple", chip: "Tensor G4", highlights: ["Gemini AI", "Magic Eraser", "7 Years Updates"], inStock: true },
      { id: "p9", name: "Pixel 9", storage: "128GB", price: 79999, offerPrice: 74999, emoji: "📱", color: "Wintergreen", display: '6.3" Actua OLED', camera: "50MP Dual", chip: "Tensor G4", highlights: ["Gemini Nano", "Best in Class Camera", "Titan M2"], inStock: true },
      { id: "p8a", name: "Pixel 8a", storage: "128GB", price: 52999, offerPrice: 44999, emoji: "📱", color: "Bay", display: '6.1" OLED 120Hz', camera: "64MP Dual", chip: "Tensor G3", highlights: ["Best Budget AI Phone", "7 Years Updates", "Night Sight"], inStock: true }
    ]
  }
};

// Exchange/Trade-in values (approximate)
const exchangeValues = {
  "iphone_14_pro_max": { name: "iPhone 14 Pro Max", value: 55000, condition: "Good" },
  "iphone_14_pro": { name: "iPhone 14 Pro", value: 45000, condition: "Good" },
  "iphone_14": { name: "iPhone 14", value: 30000, condition: "Good" },
  "iphone_13_pro_max": { name: "iPhone 13 Pro Max", value: 42000, condition: "Good" },
  "iphone_13_pro": { name: "iPhone 13 Pro", value: 35000, condition: "Good" },
  "iphone_13": { name: "iPhone 13", value: 25000, condition: "Good" },
  "iphone_12": { name: "iPhone 12", value: 18000, condition: "Good" },
  "galaxy_s24_ultra": { name: "Galaxy S24 Ultra", value: 50000, condition: "Good" },
  "galaxy_s24": { name: "Galaxy S24", value: 30000, condition: "Good" },
  "galaxy_s23_ultra": { name: "Galaxy S23 Ultra", value: 38000, condition: "Good" },
  "galaxy_s23": { name: "Galaxy S23", value: 22000, condition: "Good" },
  "pixel_8_pro": { name: "Pixel 8 Pro", value: 30000, condition: "Good" },
  "pixel_8": { name: "Pixel 8", value: 22000, condition: "Good" },
  "pixel_7": { name: "Pixel 7", value: 15000, condition: "Good" }
};

// Active offers
const offers = [
  { id: "FLAT5K", name: "Flat ₹5,000 Off", description: "On all iPhones above ₹1,00,000", minPrice: 100000, discount: 5000, brand: "apple", validTill: "2026-03-31", emoji: "🔥" },
  { id: "SAMSUNG10", name: "Samsung Mega Sale", description: "Extra 10% off on Galaxy S25 series", discount: "10%", brand: "samsung", validTill: "2026-03-20", emoji: "💫" },
  { id: "PIXEL8K", name: "Pixel Fest", description: "Flat ₹8,000 off on Pixel 8a", discount: 8000, models: ["p8a"], validTill: "2026-03-25", emoji: "✨" },
  { id: "EXCHANGE", name: "Exchange Bonus", description: "Extra ₹3,000 on any old phone exchange", bonus: 3000, validTill: "2026-04-15", emoji: "♻️" },
  { id: "FREESHIP", name: "Free Express Shipping", description: "Free 2-day delivery on orders above ₹75,000", minPrice: 75000, validTill: "2026-04-30", emoji: "🚀" }
];

const faqs = [
  {
    keywords: ["genuine", "original", "authentic", "real", "fake", "copy", "first copy"],
    answer: "✅ *All Evaara products are 100% genuine and authentic* with full manufacturer warranty.\n\nWe never deal in refurbished, first copy, or fake products. Every product comes with original box, accessories, and bill."
  },
  {
    keywords: ["cod", "cash on delivery", "payment", "pay"],
    answer: "💳 *Payment Options:*\n\n✅ COD (Cash on Delivery) — Open Box Delivery\n✅ UPI / Google Pay / PhonePe\n✅ Bank Transfer\n✅ Credit/Debit Card\n\nWith COD Open Box Delivery, you can inspect the product before paying! 📦"
  },
  {
    keywords: ["delivery", "shipping", "time", "days", "when", "how long"],
    answer: "🚚 *Delivery Information:*\n\n📍 Metro cities: 2–3 business days\n📍 Other cities: 3–5 business days\n📍 Remote areas: 5–7 business days\n\nAll orders include *Open Box Delivery* — verify your product before paying! ✅"
  },
  {
    keywords: ["warranty", "guarantee"],
    answer: "🛡️ *Warranty Policy:*\n\nAll products come with full *manufacturer warranty*.\n\n📱 Apple: 1 year Apple warranty\n📱 Samsung: 1 year Samsung warranty\n📱 Pixel: 1 year Google warranty\n\nWarranty card & bill included with every order."
  },
  {
    keywords: ["return", "replace", "exchange", "refund"],
    answer: "🔄 *Return & Replacement Policy:*\n\n✅ Open Box Delivery — inspect before paying\n✅ 7-day replacement for manufacturing defects\n✅ No questions asked if product is DOA (Dead on Arrival)\n\nSince you verify during open box delivery, returns are rarely needed! 😊"
  },
  {
    keywords: ["open box", "openbox", "unbox"],
    answer: "📦 *Open Box Delivery Explained:*\n\nWith Evaara's Open Box Delivery:\n1️⃣ Our delivery partner arrives with your order\n2️⃣ You open and inspect the product\n3️⃣ Check IMEI, accessories, condition\n4️⃣ Satisfied? Pay and keep it!\n5️⃣ Not satisfied? Simply return it on the spot\n\nZero risk shopping! ✅"
  },
  {
    keywords: ["bulk", "wholesale", "reseller", "dealer"],
    answer: "🏢 *Bulk / Wholesale Enquiries:*\n\nFor bulk orders and dealer pricing, please contact our business team.\n\nType *AGENT* to connect with our sales executive for special pricing."
  },
  {
    keywords: ["about", "who", "company", "evaara"],
    answer: "🏪 *About Evaara Technology:*\n\nEvaara Technology is a trusted premium tech retailer in India.\n\n✅ Apple, Samsung & Google Pixel products\n✅ 100% Genuine & Authentic\n✅ COD Open Box Delivery pan-India\n✅ Full manufacturer warranty\n\nYour satisfaction is our priority! 🙏"
  }
];

module.exports = { products, faqs, exchangeValues, offers };