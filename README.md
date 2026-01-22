# Enterprise-Grade Auth Starter (Next.js + Express)

A robust, feature-based boilerplate for building scalable web applications with high-security authentication.

## 🚀 Key Features

- **Architecture**: Clean, modular structure with `core` and `feature` layers.
- **Frontend**: Next.js (App Router) with Server Actions and Client Components.
- **Backend**: Express.js with **Pure JavaScript (ESM)** and Prisma (PostgreSQL).
- **Advanced Security**:
    - **Argon2id** hashing with **Unicode Normalization** and **Secret Peppering**.
    - **PASETO v4** tokens with Refresh Token Rotation & Reuse Detection.
    - **Double-CSRF Protection** (synchronized across Server Actions).
    - **Audit Logging**: Comprehensive security event tracking (IP/User-Agent).
    - **Rate Limiting**: Session-scoped limits with adaptive account lockout.

## 🛠️ Getting Started

### 1. Prerequisites
- Node.js (v18+)
- PostgreSQL database
- `npm` or `bun`

### 2. Backend Setup
```bash
cd backendjs
npm install
cp .env.example .env
# Update .env with your DATABASE_URL and secrets
npx prisma migrate dev
npm run dev
```

### 3. Frontend Setup
```bash
cd frontendjs
npm install
cp .env.example .env.local
# Update .env.local with your backend URL
npm run dev
```

## 📖 Documentation
Check the following documents in the root (if generated) or backend for deeper insights:
- `threat_model.md`: Detailed security analysis.
- `auth_diagrams.md`: Mermaid visualizations of auth flows.
- `backendjs/prisma/schema.prisma`: Database models.

## 🏗️ Structure
- **Root**: Workspace management.
- **backendjs/src/core**: Reusable utilities, middlewares, and config.
- **backendjs/src/modules**: Domain-driven feature sets (e.g., Auth).
- **frontendjs/src/features**: Domain-specific frontend logic (Actions, Components).
- **frontendjs/src/components/ui**: Reusable atomic UI components.
