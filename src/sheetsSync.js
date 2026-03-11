// Google Sheets CRM Integration Stub
// In production: connect via Google Sheets API with service account

class SheetsSync {
  constructor() {
    this.synced = [];
    this.lastSync = null;
    this.isConfigured = false;
    this.spreadsheetId = null;
  }

  configure(spreadsheetId) {
    this.spreadsheetId = spreadsheetId;
    this.isConfigured = true;
    return { success: true, message: 'Google Sheets integration configured' };
  }

  // Log an order to the "Orders" sheet
  logOrder(order) {
    const row = {
      sheet: 'Orders',
      data: {
        orderId: order.orderId,
        product: order.product.name,
        price: order.product.price,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerAddress: order.customerAddress,
        status: order.status,
        timestamp: new Date().toISOString()
      },
      syncedAt: new Date()
    };
    this.synced.push(row);
    this.lastSync = new Date();
    console.log(`[Sheets] Order ${order.orderId} logged`);
    return row;
  }

  // Log a customer to the "Customers" sheet
  logCustomer(customer) {
    const row = {
      sheet: 'Customers',
      data: {
        phone: customer.phone,
        name: customer.name,
        segment: customer.segment,
        leadScore: customer.leadScore,
        totalOrders: customer.totalOrders,
        totalSpent: customer.totalSpent,
        interests: customer.interests.join(', '),
        tags: Array.from(customer.tags).join(', '),
        firstSeen: customer.firstSeen,
        lastActive: customer.lastActive
      },
      syncedAt: new Date()
    };
    this.synced.push(row);
    this.lastSync = new Date();
    console.log(`[Sheets] Customer ${customer.phone} synced`);
    return row;
  }

  // Log a broadcast campaign
  logCampaign(campaign) {
    const row = {
      sheet: 'Campaigns',
      data: {
        campaignId: campaign.id,
        name: campaign.name,
        recipients: campaign.totalRecipients,
        delivered: campaign.delivered,
        readRate: campaign.readRate || 0,
        replyRate: campaign.replyRate || 0,
        status: campaign.status,
        sentAt: campaign.sentAt
      },
      syncedAt: new Date()
    };
    this.synced.push(row);
    this.lastSync = new Date();
    return row;
  }

  getSyncLog() {
    return {
      isConfigured: this.isConfigured,
      spreadsheetId: this.spreadsheetId,
      totalSynced: this.synced.length,
      lastSync: this.lastSync,
      recentSyncs: this.synced.slice(-20)
    };
  }

  getStatus() {
    return {
      configured: this.isConfigured,
      spreadsheetId: this.spreadsheetId,
      totalRowsSynced: this.synced.length,
      lastSync: this.lastSync,
      sheetsUsed: [...new Set(this.synced.map(r => r.sheet))]
    };
  }
}

module.exports = new SheetsSync();
