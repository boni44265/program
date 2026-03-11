// whatsappGraphApi.js
// Handles communication with Official WhatsApp Cloud API

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN || '';
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID || '';
const VERSION = 'v17.0'; // Or latest Meta Graph API version

/**
 * Sends a message via the Official WhatsApp Business API.
 * @param {string} to - The recipient's phone number
 * @param {object} payload - The message payload (text, template, interactive)
 */
async function sendWhatsAppMessage(to, payload) {
  if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) {
    console.log(`[WhatsApp API Mock] Sending to ${to}:`, JSON.stringify(payload, null, 2));
    return { success: true, mock: true };
  }

  const url = `https://graph.facebook.com/${VERSION}/${PHONE_NUMBER_ID}/messages`;
  
  const body = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: to,
    ...payload
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('[WhatsApp API Error]', data);
      throw new Error(data.error?.message || 'Failed to send message');
    }
    
    return { success: true, data };
  } catch (err) {
    console.error('[WhatsApp API Network Error]', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Helper to structure a Quick Replies (Interactive) payload
 */
function buildQuickReplyPayload(text, buttons) {
  return {
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text },
      action: {
        buttons: buttons.map((btn, i) => ({
          type: 'reply',
          reply: {
            id: `btn_${i}`,
            title: btn.slice(0, 20) // WhatsApp limit is 20 chars
          }
        }))
      }
    }
  };
}

/**
 * Helper to structure a Template Message payload
 */
function buildTemplatePayload(templateName, languageCode = 'en') {
  return {
    type: 'template',
    template: {
      name: templateName,
      language: {
        code: languageCode
      }
    }
  };
}

module.exports = {
  sendWhatsAppMessage,
  buildQuickReplyPayload,
  buildTemplatePayload
};
