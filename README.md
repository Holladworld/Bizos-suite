# Bizos-suite

# Bizos-suite

### Enterprise Finance and Governance 
Bizos Suite is a high-performance business automation system and corporate governance ecosystem tailored for founders, startups, and compliance operators. The platform streamlines complex legal corporate due diligence, financial tracking, and regulatory compliance into structured, high-conversion developer and founder workflows.

---

## 📂 Repository Architecture

The project utilizes a decoupled workspace structure to separate application interfaces from core execution environments:

```text
bizos-firm/
├── public/           # Static assets and system media files
├── src/              # Core application source code (components, hooks, layouts)
├── supabase/         # Database migrations, policies, and configuration settings
├── .env              # Local environment configuration token values
├── index.html        # Main application mount surface
├── package.json      # Production system dependencies and scripts
└── README.md         # Technical manifest documentation

```
## 🚀 Core Functional Modules
### 1. 24+ Investor Readiness Matrix
A comprehensive compliance roadmap split across critical institutional evaluation layers (Corporate, Governance, Tax & Regulatory, Team/HR, and Commercial). The module evaluates company documentation maturity and flags missing operational assets (such as incomplete Cap Tables or unassigned Intellectual Property) before institutional due diligence.

### 2. Tier-Restricted Access Handlers
The platform uses strict workspace tiering logic to protect system resources and drive product upgrades:
 * **Standard Tiers:** Users view the full compliance roadmap taxonomy to map out operational needs, while active upload mechanisms and data-room export utilities display a restricted structural state: 🔒 Premium Upgrade Required.
 * **Premium / Enterprise Tiers:** Unlocks secure multi-member workspaces, active drag-and-drop file inputs,
 *verification toggles, and automated secure Data Room sharing pipelines.

### 3. Contextual Empty States & Event Triggers
To maintain an intuitive interface, dashboard components utilize conditional rendering filters that clear setup instructions automatically as the data room populates:
 * **Financial Metrics:** Initialized profiles display a clean ₦0.00 baseline. If transaction historical log counts are zero, a contextual layout guide prompts the user to input ledger items or initialize automated data sync integrations. This guide unmounts instantly when data rows are populated.
 * **Legal Vaults:** Missing mandatory compliance filings display a distinct alert card alongside an integrated fallback channel connecting founders directly with dedicated Bizos Compliance Agents for manual document registration and processing.

   
### 4. Role-Based Permissions Isolation
Security-hardened layout filtering isolates system administration routes from standard workspaces:
 * **Founder / Staff Panels:** Restriced access to client-specific financial ledgers, team structures, and corporate document vaults.
 * 
 * **Platform Administration Panel:** Dynamic view logic that entirely restricts global administrative logs, global subscription management parameters, and system-wide verification queues unless the active session role is explicitly authenticated as an internal admin.
 * 
## 🎨 Design & Typography Specifications
The UI follows an intentional, heavy-duty visual configuration to maximize text legibility and brand authority:
 * **Primary Typeface:** Inter / Plus Jakarta Sans pairing high-contrast, professional text weights.
 * **Contrast Rules:** To avoid unreadable layouts, primary copy uses deeply saturated text properties (text-neutral-950 / text-slate-900) against solid surfaces.
 * 
 * **Branding Palette:** A minimalist aesthetic centered on deep charcoal tones, crisp borders, and premium accents utilizing the primary brand color #5D2A86 (Corporate Purple).
 * 
## ⚙️ Environment Configuration
Before launching development or production servers, instantiate a .env file within the appropriate root paths:
### /apps/web/.env & /apps/api/.env

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_endpoint
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anonymous_public_key
DATABASE_URL=your_secure_postgresql_connection_string
BIZOS_AGENT_WHATSAPP_API=[https://wa.me/your_verified_compliance_desk](https://wa.me/your_verified_compliance_desk)

