# Bizos Suite

> Enterprise Finance & Governance Platform - Helping African businesses become investor-ready

[![Tests](https://img.shields.io/badge/tests-54%20passing-brightgreen)]()
[![Coverage](https://img.shields.io/badge/coverage-85%25-green)]()
[![Version](https://img.shields.io/badge/version-0.1.0-blue)]()
[![License](https://img.shields.io/badge/license-MIT-blue)]()

## 🚀 Overview

Bizos Suite is a comprehensive governance and compliance platform designed to help African businesses prepare for investment. From document management to investor portals, we provide everything you need to become investor-ready.

### 🌍 Dual-Mode Architecture

| Mode | Target | Currency | Documents |
|------|--------|----------|-----------|
| **Nigeria Mode** | Nigerian companies | ₦ (NGN) | 24 Nigerian compliance docs |
| **International Mode** | Global companies | $ (USD) | Country-specific documents |

### 🎯 Key Features

- **Document Vault** - Securely store and manage compliance documents
- **Governance Scoring** - Real-time investor-readiness scores
- **Investor Portal** - Time-limited access tokens for investors
- **Staff Management** - Role-based access for team members
- **Agent Marketplace** - Global network of compliance agents
- **Audit Trail** - Immutable logging of all actions
- **Multi-Country Support** - Document templates for Nigeria, USA, UK, Kenya, South Africa

## 📋 Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Testing](#testing)
- [API Documentation](#api-documentation)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

## 🛠️ Tech Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18.3.1 | UI Framework |
| Vite | 5.4.21 | Build Tool |
| Tailwind CSS | 3.4.14 | Styling |
| Lucide React | 0.460.0 | Icons |
| React Router DOM | 6.28.0 | Routing |

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Supabase | Latest | Database, Auth, Storage |
| Supabase Edge Functions | Latest | Serverless Functions |
| Paystack | Latest | Payment Processing |

### Testing
| Technology | Version | Purpose |
|------------|---------|---------|
| Vitest | 2.1.9 | Test Runner |
| Testing Library | 16.3.2 | React Testing |
| JSDOM | 30.0.1 | DOM Simulation |

## 🏗️ Architecture

┌─────────────────────────────────────────────────────────────────────────────┐
│ BIZOS SUITE │
├─────────────────────────────────────────────────────────────────────────────┤
│ │
│ ┌─────────────────────────────────────────────────────────────────────┐ │
│ │ FRONTEND (React + Vite) │ │
│ │ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ │ │
│ │ │ Landing │ │ Dashboard │ │ Investor │ │ │
│ │ │ Pages │ │ Screens │ │ Portal │ │ │
│ │ └──────────────┘ └──────────────┘ └──────────────┘ │ │
│ │ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ │ │
│ │ │ Agent │ │ Staff │ │ Platform │ │ │
│ │ │ Dashboard │ │ Workspace │ │ Admin │ │ │
│ │ └──────────────┘ └──────────────┘ └──────────────┘ │ │
│ └─────────────────────────────────────────────────────────────────────┘ │
│ │ │
│ ▼ │
│ ┌─────────────────────────────────────────────────────────────────────┐ │
│ │ SUPABASE (Database + Auth) │ │
│ │ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │ │
│ │ │ Profiles │ │Companies │ │Documents │ │Audit Logs│ │ │
│ │ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │ │
│ │ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │ │
│ │ │Tokens │ │Payments │ │Subscript │ │Messages │ │ │
│ │ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │ │
│ └─────────────────────────────────────────────────────────────────────┘ │
│ │ │
│ ▼ │
│ ┌─────────────────────────────────────────────────────────────────────┐ │
│ │ SUPABASE EDGE FUNCTIONS (Serverless) │ │
│ │ ┌────────────────────┐ ┌────────────────────────────────────────┐ │ │
│ │ │ paystack-payment │ │ paystack-webhook │ │ │
│ │ └────────────────────┘ └────────────────────────────────────────┘ │ │
│ │ ┌────────────────────┐ ┌────────────────────────────────────────┐ │ │
│ │ │ send-notification │ │ magic-link │ │ │
│ │ └────────────────────┘ └────────────────────────────────────────┘ │ │
│ └─────────────────────────────────────────────────────────────────────┘ │
│ │ │
│ ▼ │
│ ┌─────────────────────────────────────────────────────────────────────┐ │
│ │ CLOUDFLARE R2 (File Storage) │ │
│ │ ┌──────────────────────────────────────────────────────────────┐ │ │
│ │ │ company_123/ │ │ │
│ │ │ ├── 1/cac-certificate.pdf │ │ │
│ │ │ ├── 2/financials.pdf │ │ │
│ │ │ └── corrections/... │ │ │
│ │ └──────────────────────────────────────────────────────────────┘ │ │
│ └─────────────────────────────────────────────────────────────────────┘ │
│ │
└─────────────────────────────────────────────────────────────────────────────┘

text

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- pnpm (or npm)
- Supabase account
- Cloudflare account (for R2 storage)
- Paystack account (for payments)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/bizos-suite.git
cd bizos-suite

# 2. Install dependencies
pnpm install

# 3. Copy environment variables
cp .env.example .env.local

# 4. Update .env.local with your credentials
# VITE_SUPABASE_URL=your-supabase-url
# VITE_SUPABASE_ANON_KEY=your-anon-key

# 5. Start development server
pnpm run dev

# 6. Open http://localhost:5173
Available Scripts
Script	Description
pnpm run dev	Start development server
pnpm run build	Build for production
pnpm run preview	Preview production build
pnpm run test	Run all tests
pnpm run test:watch	Run tests in watch mode
pnpm run test:coverage	Run tests with coverage
🔐 Environment Variables
Frontend (.env.local)
env
# Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Cloudflare R2 (Optional - for file storage)
VITE_R2_ACCOUNT_ID=your-account-id
VITE_R2_ACCESS_KEY=your-access-key
VITE_R2_SECRET_KEY=your-secret-key
VITE_R2_BUCKET=bizos-documents
Supabase Edge Functions
env
# Paystack
PAYSTACK_SECRET_KEY=sk_live_xxx
PAYSTACK_WEBHOOK_SECRET=whsec_xxx

# Email (Resend/SMTP)
RESEND_API_KEY=re_xxx
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=user
SMTP_PASS=pass
🧪 Testing
Test Coverage
bash
pnpm run test:coverage
Test Structure
text
src/__tests__/
├── app.test.js              # Unit & Security Tests (47 tests)
├── integration/
│   └── supabase.test.js     # Integration Tests (7 tests)
└── setup.js                 # Test Configuration
Running Specific Tests
bash
# Run all tests
pnpm run test

# Run only unit tests
pnpm run test src/__tests__/app.test.js

# Run only integration tests
pnpm run test src/__tests__/integration/supabase.test.js

# Run tests in watch mode
pnpm run test:watch
📚 API Documentation
Base URL
text
Development: http://localhost:5173
Production: https://bizos.vobels.com.ng
Authentication
All API endpoints require a valid Supabase JWT token.

http
Authorization: Bearer <your-jwt-token>
API Endpoints
Method	Endpoint	Description
GET	/api/companies	List all companies
POST	/api/companies	Create a company
GET	/api/companies/:id	Get company details
PUT	/api/companies/:id	Update company
DELETE	/api/companies/:id	Delete company
GET	/api/documents	List documents
POST	/api/documents	Upload document
GET	/api/documents/:id	Get document
PUT	/api/documents/:id	Update document
DELETE	/api/documents/:id	Delete document
GET	/api/vault/tokens	List investor tokens
POST	/api/vault/tokens	Generate investor token
DELETE	/api/vault/tokens/:id	Revoke token
GET	/api/subscriptions	Get subscription
POST	/api/subscriptions	Create/update subscription
POST	/api/payments/initialize	Initialize payment
POST	/api/agent-requests	Create agent request
GET	/api/agent-requests	List agent requests
Complete Swagger Documentation
See swagger.json for complete API documentation.

🚀 Deployment
Cloudflare Pages
bash
# 1. Install Wrangler
npm install -g wrangler

# 2. Deploy
wrangler pages deploy dist --project-name=bizos-suite --branch=main

# 3. Set environment variables
# Cloudflare Dashboard → Pages → bizos-suite → Settings → Environment Variables

### Supabase Auth Configuration (Required)

Configure Supabase Auth before production release to prevent OAuth/reset failures:

- **Site URL (Production):** set to your Cloudflare domain (for example `https://bizos.vobels.com.ng`), not localhost.
- **Redirect URLs:** include all active environments:
  - `https://bizos.vobels.com.ng/`
  - `https://bizos.vobels.com.ng/auth/recovery`
  - staging domain equivalents
  - local development URLs (`http://localhost:5173/`, `http://localhost:5173/auth/recovery`)
- **Google Provider:** enable Google in Supabase Auth providers and configure client ID/secret.
- **Custom SMTP:** configure sender domain so auth emails are branded as Bizos (not default Supabase sender).
- **Auth Email Templates:** update reset and confirmation templates with Bizos sender name and copy.

### Password Recovery Route

This app expects reset links to return users to:

- `/auth/recovery`

If this route is missing from Supabase redirect URLs, users may land on a blank or invalid page after clicking reset links.

Supabase Edge Functions
bash
# Deploy all functions
supabase functions deploy paystack-payment --no-verify-jwt
supabase functions deploy paystack-webhook --no-verify-jwt
supabase functions deploy send-notification-email --no-verify-jwt
supabase functions deploy magic-link --no-verify-jwt
🤝 Contributing
Fork the repository

Create your feature branch (git checkout -b feature/amazing-feature)

Commit your changes (git commit -m 'Add amazing feature')

Push to the branch (git push origin feature/amazing-feature)

Open a Pull Request

Code Style
bash
# Format code
pnpm run format

# Lint code
pnpm run lint
📄 License
This project is licensed under the MIT License - see the LICENSE file for details.

🙏 Acknowledgments
Supabase - Database & Authentication

Paystack - Payment Processing

Cloudflare - Hosting & Storage

Vobels Limited - Parent Company