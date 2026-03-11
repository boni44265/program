// Evaara Broadcast Campaign Manager
// Simulates WhatsApp broadcast messaging for marketing campaigns

const crm = require('./crm');

const campaigns = [];

function createCampaign({ name, templateName, targetSegment, targetTag, message }) {
  const targets = targetTag
    ? crm.getCustomersByTag(targetTag)
    : targetSegment
      ? crm.getCustomersBySegment(targetSegment)
      : crm.getAllCustomers();

  const recipients = targets.filter(c => c.optInMarketing);

  const campaign = {
    id: 'CAMP-' + String(campaigns.length + 1).padStart(3, '0'),
    name,
    templateName: templateName || 'custom_message',
    message,
    targetSegment,
    targetTag,
    totalRecipients: recipients.length,
    delivered: 0,
    read: 0,
    replied: 0,
    status: 'scheduled',
    recipients: recipients.map(r => ({
      phone: r.phone,
      name: r.name,
      status: 'pending'
    })),
    createdAt: new Date(),
    sentAt: null
  };

  campaigns.push(campaign);

  // Simulate sending
  simulateSend(campaign);

  return campaign;
}

function simulateSend(campaign) {
  campaign.status = 'sending';
  campaign.sentAt = new Date();

  // Simulate delivery over time
  campaign.recipients.forEach((r, i) => {
    setTimeout(() => {
      r.status = 'delivered';
      campaign.delivered++;

      // 70% read rate
      if (Math.random() < 0.7) {
        setTimeout(() => {
          r.status = 'read';
          campaign.read++;

          // 15% reply rate
          if (Math.random() < 0.15) {
            setTimeout(() => {
              r.status = 'replied';
              campaign.replied++;
            }, 2000 + Math.random() * 3000);
          }
        }, 1000 + Math.random() * 2000);
      }
    }, (i + 1) * 500);
  });

  setTimeout(() => {
    campaign.status = 'completed';
  }, campaign.recipients.length * 600 + 3000);
}

function getCampaigns() {
  return campaigns.map(c => ({
    ...c,
    readRate: c.delivered > 0 ? Math.round((c.read / c.delivered) * 100) : 0,
    replyRate: c.delivered > 0 ? Math.round((c.replied / c.delivered) * 100) : 0
  }));
}

function getCampaign(id) {
  return campaigns.find(c => c.id === id) || null;
}

// Pre-built template messages for common campaigns
const templates = {
  new_launch: {
    name: 'New Product Launch',
    message: '🚀 *New Launch Alert!*\n\n{product_name} is now available at Evaara Technology!\n\n💰 Price: {price}\n✅ Genuine & Authentic\n📦 COD Open Box Delivery\n\nReply *ORDER* to book yours now!'
  },
  flash_sale: {
    name: 'Flash Sale',
    message: '⚡ *Flash Sale — Limited Time!*\n\nGet amazing deals on premium phones at Evaara Technology!\n\n🔥 Up to 15% off on select models\n📦 COD Open Box Delivery\n⏰ Offer valid till midnight!\n\nReply *BROWSE* to see deals!'
  },
  order_followup: {
    name: 'Post-Purchase Follow-up',
    message: '🙏 *Thank you for your purchase!*\n\nHi {customer_name},\n\nWe hope you\'re enjoying your {product_name}!\n\nPlease share your experience:\n⭐ Reply REVIEW to rate us\n🔄 Need help? Reply SUPPORT'
  },
  abandoned_cart: {
    name: 'Abandoned Cart Recovery',
    message: '👋 *Still thinking about {product_name}?*\n\nHi {customer_name},\n\nThe {product_name} you were looking at is still available!\n\n💰 Price: {price}\n📦 Free COD Open Box Delivery\n\nReply *BUY* to complete your order!'
  },
  festival_offer: {
    name: 'Festival Special',
    message: '🎉 *Festival Special Offer!*\n\nCelebrate with Evaara Technology!\n\n🎁 Special prices on Apple, Samsung & Pixel\n📦 Express delivery available\n💳 Extra 5% off on prepaid orders\n\nReply *OFFERS* to see all deals!'
  }
};

function getTemplates() {
  return Object.entries(templates).map(([key, val]) => ({ id: key, ...val }));
}

module.exports = { createCampaign, getCampaigns, getCampaign, getTemplates };
