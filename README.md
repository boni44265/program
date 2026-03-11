# Evaara Technology — WhatsApp Business Automation Demo

A feature-rich WhatsApp Business API automation demo for **Evaara Technology** — India's trusted premium Apple, Samsung & Pixel retailer with COD Open Box Delivery.

![Node.js](https://img.shields.io/badge/Node.js-18+-green) ![Express](https://img.shields.io/badge/Express-4.x-lightgrey) ![WhatsApp API](https://img.shields.io/badge/WhatsApp-Business%20API-25D366)

---

## Features

| Module | Highlights |
|--------|-----------|
| **Product Catalog** | Apple / Samsung / Pixel — full specs, offer prices, colors, highlights |
| **Smart Chatbot** | State-machine engine with 12+ conversational flows |
| **Offers & Deals** | Live promotional offers with coupon codes & auto-applied discounts |
| **Exchange / Trade-In** | Old phone value estimator with upgrade recommendations |
| **COD Order Booking** | Full order flow — name, phone, address, open-box delivery |
| **Order Tracking** | Simulated status progression (confirmed → shipped → delivered) |
| **AI-Powered FAQ** | Fuzzy matching, intent classification, Levenshtein distance scoring |
| **EMI Calculator** | 3/6/9/12 month EMI breakdown with no-cost EMI simulation |
| **Product Compare** | Side-by-side specs comparison within a brand |
| **Agent Handoff** | Skills-based routing to 4 team members with queue management |
| **CRM & Segmentation** | Lead scoring, auto-segmentation, customer tagging, revenue tracking |
| **Broadcast Campaigns** | Template-based mass messaging with delivery/read/reply analytics |
| **Lead Funnel** | 8-stage funnel tracking with automated follow-up triggers |
| **Shipping & Logistics** | 4 couriers, pincode serviceability, zone-based delivery estimates |
| **Webhooks** | 10 event types, external integrations, delivery simulation |
| **Google Sheets Sync** | Auto-sync orders, customers, leads to spreadsheets |
| **Hindi / English** | Bilingual support with auto-detection |
| **Admin Dashboard** | Real-time analytics, revenue charts, funnel visualization, team inbox |
| **Interactive Demo** | Auto-demo walkthrough button + guided tour overlay |

---

## Quick Start

```bash
npm install
npm start
```

Open **http://localhost:3000** in your browser.

For local development:

```bash
npm run dev
npm test
```

---

## Project Structure

```
├── public/
│   └── index.html          # WhatsApp chat simulator + admin dashboard
├── src/
│   ├── server.js           # Express server, 20+ API endpoints, webhook handler
│   ├── chatbot.js          # Chatbot engine (state machine, 12+ flows)
│   ├── orderManager.js     # Order creation, tracking, status progression
│   ├── crm.js              # CRM: scoring, segmentation, tagging, analytics
│   ├── agentManager.js     # Team inbox with skills-based agent routing
│   ├── broadcast.js        # Campaign management with delivery simulation
│   ├── shipping.js         # 4 couriers, pincode check, zone mapping
│   ├── leadFunnel.js       # 8-stage funnel tracking & triggers
│   ├── smartFAQ.js         # Fuzzy FAQ matching, EMI calc, product compare
│   ├── webhooks.js         # 10 event types, external webhook delivery
│   ├── sheetsSync.js       # Google Sheets auto-sync
│   ├── i18n.js             # English/Hindi bilingual support
│   └── data/
│       └── catalog.js      # Products, specs, offers, exchange values, FAQs
├── package.json
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/chat` | Send message, receive bot reply + quick-reply buttons |
| POST | `/api/chat/reset` | Reset chat session |
| GET | `/api/orders` | List all orders |
| GET | `/api/orders/:id` | Get order by ID |
| GET | `/api/crm/customers` | All customers with scores & segments |
| GET | `/api/crm/analytics` | Revenue, segments, top interests |
| GET | `/api/agents` | List team members with status |
| GET | `/api/agents/inbox` | Active chats, queue, response metrics |
| POST | `/api/agents/status` | Update agent availability |
| GET | `/api/shipping` | List all shipments |
| POST | `/api/shipping/serviceability` | Check pincode delivery availability |
| GET | `/api/shipping/stats` | Shipping analytics |
| GET | `/api/funnel/report` | Conversion funnel by stage |
| GET | `/api/funnel/triggers` | Follow-up trigger queue |
| GET | `/api/broadcast/templates` | Campaign templates |
| POST | `/api/broadcast/send` | Send broadcast campaign |
| GET | `/api/broadcast/campaigns` | Campaign history with analytics |
| POST | `/api/webhooks/register` | Register external webhook |
| GET | `/api/webhooks/stats` | Webhook event stats |
| GET | `/api/analytics` | Combined dashboard analytics |
| GET | `/api/health` | Runtime health, config checks, and module counts |
| GET | `/api/meta` | App metadata and feature listing |
| GET/POST | `/webhook` | WhatsApp Cloud API webhook |

---

## Demo Walkthrough

1. **Open the app** → auto-greets with welcome + main menu
2. **Browse Products** → select brand → see model with full specs, offer price, savings
3. **Place Order** → enter name, phone, address → COD confirmation with order ID
4. **Offers** → type "Offers" → see today's deals with coupon codes
5. **Exchange** → type "Exchange" → select old phone → see trade-in value + upgrade suggestions
6. **Track Order** → type "Track" → enter order ID → live status with timeline
7. **EMI** → type "EMI" → get 3/6/9/12 month EMI breakdown for any product
8. **FAQ** → type "genuine?", "warranty", "COD" → AI-powered fuzzy answers
9. **Agent** → type "Agent" → smart handoff to best-available team member
10. **Auto Demo** → click ▶ Auto Demo button for a complete guided walkthrough
11. **Dashboard** → tabs for Overview, Orders, CRM, Team, Shipping, Funnel, Broadcast, Webhooks, Integrations

---

## Development Notes

- `POST /webhook` now verifies Meta signatures against the raw request body when `APP_SECRET` is set.
- `GET /api/health` exposes uptime, module counts, and whether webhook secrets are configured.
- `npm test` runs a small API regression suite against the live Express server.

## Production Deployment

1. **Apply for WhatsApp Business API** via Meta Business Suite
2. **Choose a BSP** (AiSensy / WATI / Interakt)
3. **Set environment variables:**
   ```
   VERIFY_TOKEN=your-webhook-verify-token
   APP_SECRET=your-meta-app-secret
   WHATSAPP_TOKEN=your-api-token
   PHONE_NUMBER_ID=your-phone-number-id
   ```
4. **Point Meta webhook** to `https://your-domain.com/webhook`
5. **Add Cloud API send calls** in webhook handler → go live
6. **Swap in-memory stores** with Redis/MongoDB for persistence

---

## Tech Stack

- **Node.js** + **Express 4.x** — Backend with rate limiting & security headers
- **Vanilla HTML/CSS/JS** — Zero-dependency frontend
- **In-memory stores** — Demo-ready (swap with Redis/MongoDB for production)
- **UUID** — Order ID generation

---

Built for Evaara Technology's WhatsApp Business automation project.