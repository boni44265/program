// Evaara Customer CRM — Segmentation, Tagging & Lead Management
// In production: replace with MongoDB/PostgreSQL + real CRM integration

const customers = new Map();

// Seed initial users
function seedCustomers() {
  updateCustomer('919876543210', { name: 'Arjun Verma', tags: new Set(['tech_enthusiast']), address: 'Mumbai' });
  updateCustomer('918765432109', { name: 'Neha Sharma', tags: new Set(['weekend_shopper']), address: 'Delhi' });
  recordPurchase('919876543210', { product: { name: 'Apple iPhone 14', price: 79900 } });
}
seedCustomers();

function getOrCreateCustomer(phone) {
  if (!customers.has(phone)) {
    customers.set(phone, {
      phone,
      name: null,
      addresses: [],
      tags: new Set(),
      segment: 'new_lead',
      leadScore: 0,
      totalOrders: 0,
      totalSpent: 0,
      firstSeen: new Date(),
      lastActive: new Date(),
      interests: [],
      notes: [],
      optInMarketing: true
    });
  }
  const c = customers.get(phone);
  c.lastActive = new Date();
  return c;
}

function updateCustomer(phone, data) {
  const c = getOrCreateCustomer(phone);
  if (data.name) c.name = data.name;
  if (data.address && !c.addresses.includes(data.address)) c.addresses.push(data.address);
  if (data.tags) data.tags.forEach(t => c.tags.add(t));
  if (data.interest && !c.interests.includes(data.interest)) c.interests.push(data.interest);
  if (data.note) c.notes.push({ text: data.note, time: new Date() });
  return c;
}

function recordPurchase(phone, order) {
  const c = getOrCreateCustomer(phone);
  c.totalOrders++;
  c.totalSpent += order.product.price;
  c.tags.add('customer');
  c.tags.add(order.product.name.toLowerCase().includes('iphone') ? 'apple_buyer' :
    order.product.name.toLowerCase().includes('galaxy') ? 'samsung_buyer' :
    order.product.name.toLowerCase().includes('pixel') ? 'pixel_buyer' : 'buyer');

  // Auto-segment based on behavior
  if (c.totalSpent >= 200000) {
    c.segment = 'vip';
    c.tags.add('vip');
  } else if (c.totalOrders >= 2) {
    c.segment = 'repeat_customer';
  } else {
    c.segment = 'customer';
  }
  c.leadScore = Math.min(100, c.leadScore + 30);
  return c;
}

function recordBrowse(phone, brand) {
  const c = getOrCreateCustomer(phone);
  c.tags.add('browsed_' + brand);
  const brandNames = { apple: 'Apple iPhone', samsung: 'Samsung Galaxy', pixel: 'Google Pixel' };
  const interest = brandNames[brand] || brand;
  if (!c.interests.includes(interest)) c.interests.push(interest);
  c.leadScore = Math.min(100, c.leadScore + 5);
  if (c.segment === 'new_lead') c.segment = 'interested';
  return c;
}

function recordEnquiry(phone) {
  const c = getOrCreateCustomer(phone);
  c.leadScore = Math.min(100, c.leadScore + 10);
  if (c.segment === 'new_lead') c.segment = 'engaged';
  return c;
}

function getAllCustomers() {
  return Array.from(customers.values()).map(c => ({
    ...c,
    tags: Array.from(c.tags)
  }));
}

function getSegmentCounts() {
  const counts = { new_lead: 0, interested: 0, engaged: 0, customer: 0, repeat_customer: 0, vip: 0 };
  for (const c of customers.values()) {
    counts[c.segment] = (counts[c.segment] || 0) + 1;
  }
  return counts;
}

function getCustomersBySegment(segment) {
  return getAllCustomers().filter(c => c.segment === segment);
}

function getCustomersByTag(tag) {
  return getAllCustomers().filter(c => c.tags.includes(tag));
}

function deleteCustomer(phone) {
  return customers.delete(phone);
}

function addCustomerNote(phone, noteText) {
  const c = getOrCreateCustomer(phone);
  c.notes.push({ text: noteText, time: new Date() });
  return c;
}

function getAnalytics() {
  const all = getAllCustomers();
  const totalCustomers = all.length;
  const totalRevenue = all.reduce((sum, c) => sum + c.totalSpent, 0);
  const avgLeadScore = totalCustomers ? Math.round(all.reduce((s, c) => s + c.leadScore, 0) / totalCustomers) : 0;
  const topInterests = {};
  all.forEach(c => (c.interests || []).forEach(i => { topInterests[i] = (topInterests[i] || 0) + 1; }));

  return {
    totalCustomers,
    totalRevenue,
    avgLeadScore,
    segments: getSegmentCounts(),
    topInterests,
    recentCustomers: all.sort((a, b) => new Date(b.lastActive) - new Date(a.lastActive)).slice(0, 10)
  };
}

module.exports = {
  getOrCreateCustomer,
  updateCustomer,
  recordPurchase,
  recordBrowse,
  recordEnquiry,
  getAllCustomers,
  getSegmentCounts,
  getCustomersBySegment,
  getCustomersByTag,
  deleteCustomer,
  addCustomerNote,
  getAnalytics
};
