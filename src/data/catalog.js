// Evaara Technology — Product Catalog
const products = {
  apple: {
    name: "Apple iPhone",
    models: [
      { id: "ip16pm", name: "iPhone 16 Pro Max", storage: "256GB", price: 144900, emoji: "📱" },
      { id: "ip16p", name: "iPhone 16 Pro", storage: "256GB", price: 124900, emoji: "📱" },
      { id: "ip16", name: "iPhone 16", storage: "128GB", price: 79900, emoji: "📱" },
      { id: "ip15pm", name: "iPhone 15 Pro Max", storage: "256GB", price: 131900, emoji: "📱" },
      { id: "ip15p", name: "iPhone 15 Pro", storage: "128GB", price: 111900, emoji: "📱" },
      { id: "ip15", name: "iPhone 15", storage: "128GB", price: 69900, emoji: "📱" }
    ]
  },
  samsung: {
    name: "Samsung Galaxy",
    models: [
      { id: "s25u", name: "Galaxy S25 Ultra", storage: "256GB", price: 134999, emoji: "📱" },
      { id: "s25p", name: "Galaxy S25+", storage: "256GB", price: 99999, emoji: "📱" },
      { id: "s25", name: "Galaxy S25", storage: "128GB", price: 79999, emoji: "📱" },
      { id: "zfold6", name: "Galaxy Z Fold 6", storage: "256GB", price: 164999, emoji: "📱" },
      { id: "zflip6", name: "Galaxy Z Flip 6", storage: "256GB", price: 109999, emoji: "📱" }
    ]
  },
  pixel: {
    name: "Google Pixel",
    models: [
      { id: "p9p", name: "Pixel 9 Pro", storage: "128GB", price: 109999, emoji: "📱" },
      { id: "p9", name: "Pixel 9", storage: "128GB", price: 79999, emoji: "📱" },
      { id: "p8a", name: "Pixel 8a", storage: "128GB", price: 52999, emoji: "📱" }
    ]
  }
};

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

module.exports = { products, faqs };