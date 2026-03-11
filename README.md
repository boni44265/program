# Evaara Technology — WhatsApp Business Automation Demo

A working proof-of-concept demonstrating a complete WhatsApp Business API automation system for **Evaara Technology** — India's trusted premium tech retailer.

![Node.js](https://img.shields.io/badge/Node.js-18+-green) ![Express](https://img.shields.io/badge/Express-4.x-lightgrey) ![WhatsApp API](https://img.shields.io/badge/WhatsApp-Business%20API-25D366)

---

## What This Demo Includes

| Feature | Description |
|---------|-------------|
| **Product Catalog** | Browse Apple, Samsung, Google Pixel with prices |
| **Smart Chatbot** | Multi-step conversational flows with state management |
| **Order Booking** | Full COD order placement with customer data collection |
| **Order Tracking** | Real-time status updates (simulated progression) |
| **FAQ Auto-Replies** | Keyword-based instant answers (warranty, returns, COD, etc.) |
| **Agent Handoff** | Seamless transfer to human agent trigger |
| **Admin Dashboard** | Live order tracking and session stats |
| **Webhook Ready** | Meta WhatsApp Cloud API webhook endpoints built-in |
| **Chat Simulator** | WhatsApp-style web UI for live demo |

---

## Quick Start

```bash
# Install dependencies
npm install

# Start the server
npm start
```

Open **http://localhost:3000** in your browser.

---

## Project Structure

```
├── public/
│   └── index.html          # WhatsApp chat simulator UI
├── src/
│   ├── server.js           # Express server + API + webhooks
│   ├── chatbot.js          # Chatbot engine (state machine)
│   ├── orderManager.js     # Order creation & tracking
│   └── data/
│       └── catalog.js      # Product catalog & FAQ data
├── package.json
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/chat` | Send message, receive bot reply |
| POST | `/api/chat/reset` | Reset chat session |
| GET | `/api/orders` | List all orders |
| GET | `/api/orders/:id` | Get order by ID |
| GET | `/webhook` | Meta webhook verification |
| POST | `/webhook` | Incoming WhatsApp messages |

---

## Demo Walkthrough

1. **Open the app** — auto-greets with welcome message and main menu
2. **Browse Products** — reply `1` → select brand → select model → see price
3. **Place Order** — reply `Order` or `1` on product detail → enter name, phone, address → confirm
4. **Track Order** — reply `Track` → enter order ID → see live status (auto-advances every 15s)
5. **Ask FAQs** — type "genuine?", "warranty", "COD", "delivery time", etc.
6. **Agent Handoff** — type `Agent` anytime to simulate transfer
7. **Dashboard** — click 📊 button to see orders and session stats

---

## Production Integration

To connect this to the real WhatsApp Business API:

1. **Apply for WhatsApp Business API** via Meta Business Suite
2. **Choose a BSP** (recommended: AiSensy) and get API credentials
3. **Set environment variables:**
   ```
   VERIFY_TOKEN=your-webhook-verify-token
   WHATSAPP_TOKEN=your-api-token
   PHONE_NUMBER_ID=your-phone-number-id
   ```
4. **Point Meta webhook** to `https://your-domain.com/webhook`
5. **Add API call** in the webhook POST handler to send replies via Cloud API

---

## Tech Stack

- **Node.js** + **Express** — Backend server
- **Vanilla HTML/CSS/JS** — Chat simulator (no framework dependencies)
- **In-memory store** — Sessions & orders (swap with Redis/MongoDB for production)

---

Built as a proof-of-concept for Evaara Technology's WhatsApp automation project.