# Smart Receipt Scanner

A React Native / Expo mobile application for scanning receipts, extracting structured expense data, syncing securely to Supabase, tracking budgets, and analyzing spending habits.

## Features

### Completed — Day 1 (Foundation, UI, Navigation & Supabase Preparation)
- **Clean Expo Router Architecture** with safe-area layouts, dark-navy/teal personal finance design system, and global `ErrorBoundary`.
- **Reusable UI Components**: `BottomNav` (with Ionicons & safe-area support), `ScreenHeader`, `BackendStatusBanner`, `LoadingState`, `EmptyState`, and `ErrorState`.
- **Full Screen Suite**:
  - Dashboard (`src/app/index.tsx`) — real totals, monthly budget progress bar, quick actions, recent expenses.
  - Receipt Scanner (`src/app/scanner.tsx`) — Day 1 polished scanner UI shell (real camera/gallery/OCR scheduled for Day 2).
  - Add / Review Receipt (`src/app/review.tsx`) — full receipt form with merchant, date, receipt #, currency, category, subtotal, tax, total, line items, validation cross-checks, duplicate-submission prevention.
  - Receipt History (`src/app/history.tsx`) — search, category filtering, sorting, pull-to-refresh.
  - Expense Details (`src/app/expense/[id].tsx`) — signed image preview, breakdown, line items, edit, delete with confirmation.
  - Analytics (`src/app/analytics.tsx`) — live Week/Month/Year calculations, interactive selectable bar chart, category breakdown, spending insights.
  - Budgets (`src/app/budgets.tsx`) — monthly & category budget CRUD, progress tracking, threshold alerts.
  - Profile (`src/app/profile.tsx`), Settings (`src/app/settings.tsx`), Authentication (`src/app/auth.tsx`).
- **Supabase Preparation (Backend Connection Pending Credentials)**:
  - SQL migrations with Row Level Security (RLS) on all tables & private storage bucket policies.
  - Encrypted session storage using `expo-secure-store` (with automatic chunking for values > 2048 bytes).
  - `.env.example` template with placeholders only.
  - Typed services (`authService`, `receiptService`, `categoryService`, `budgetService`).

### Completed — Day 2 (Camera, Gallery, Real On-Device OCR & Receipt Extraction)
- **Camera & Gallery Capture** (`src/app/scanner.tsx`) using `expo-image-picker` with runtime permission checks, denied-permission Settings recovery, image preview, 90° rotation (`expo-image-manipulator`), retake/replace, and image resolution quality validation.
- **Real On-Device OCR Engine** (`src/services/ocrService.ts`) using `expo-text-extractor` (**Google ML Kit** on Android, **Apple Vision** on iOS) — zero mock/fake OCR, zero cloud API keys required. Lazy-loaded safely so Expo Go never crashes on startup.
- **Structured Receipt Parser** (`src/utils/receiptParser.ts`) extracting merchant name, purchase date (multiple formats → ISO), receipt/invoice number, currency (PKR, USD, EUR, GBP, AED, SAR, INR, CAD), subtotal, tax, total, and line items with validation warnings.
- **Receipt Review Flow** (`src/app/review.tsx`) showing captured image preview, expandable raw OCR text, extraction warnings, fully editable extracted fields & line items, and private Supabase Storage upload on save.
- **Development Build Config**: Added `eas.json` (`development`, `preview`, `production` profiles) and camera/photo permissions + `expo-image-picker` plugin in `app.json`.

> **Important (OCR in Expo Go vs Development Build):** Native on-device OCR (`expo-text-extractor`) does **not** run inside standard Expo Go. To test real OCR on a physical device, create a development build:
> ```bash
> npx eas-cli@latest build --profile development --platform android
> # OR locally with Android SDK:
> npx expo run:android
> ```

### Completed — Day 3 (Analytics, Budgets, Linting & Final Verification)
- **Hardened Real-Data Analytics** (`src/utils/analytics.ts`) with safe numeric guards, 2-decimal rounding, Week/Month/Year comparisons, interactive bar chart selection, and category breakdowns.
- **Budget Management Enhancements** (`src/app/budgets.tsx`) with exceeded/warning summary banners, priority sorting (exceeded first), pull-to-refresh, loading/error states, mixed-currency warnings, and duplicate-budget friendly handling.
- **ESLint Configured & Verified** (`eslint.config.js` with `eslint-config-expo/flat`) — 0 errors, 0 warnings.
- **Unit & Utility Tests**: Receipt parser suite (6/6 passing) + Day 3 format/validation/analytics/budget suite (7/7 passing).

## Technology Stack
- **Framework**: React Native `0.88.1`, Expo SDK `58`, React `19.3`
- **Language**: TypeScript `6` (strict mode)
- **Navigation**: Expo Router (file-based routing in `src/app/`)
- **Backend**: Supabase (`@supabase/supabase-js`, PostgreSQL, Auth, Storage, RLS)
- **Secure Storage**: `expo-secure-store`
- **Icons**: `@expo/vector-icons` (Ionicons)

## Project Structure

```text
src/
  app/
    _layout.tsx          # Root Stack + SafeAreaProvider + ErrorBoundary + Contexts
    index.tsx            # Dashboard
    scanner.tsx          # Receipt Scanner
    review.tsx           # Review / Add / Edit Receipt
    history.tsx          # Expense History (search, filter, sort)
    analytics.tsx        # Real-data Analytics & interactive charts
    budgets.tsx          # Budget management
    profile.tsx          # User profile & account summary
    settings.tsx         # Currency, backend & OCR status
    auth.tsx             # Supabase email/password auth
    expense/[id].tsx     # Expense details
    explore.tsx          # Redirects to /
  components/            # Reusable UI components
  constants/             # Design tokens (design.ts) & template theme
  context/               # AuthContext, ExpenseContext
  lib/                   # Supabase client & encrypted storage adapter
  services/              # Typed Supabase data services
  types/                 # Shared TypeScript interfaces
  utils/                 # Currency/date formatting, validation, analytics math
supabase/
  migrations/
    001_initial_schema.sql
    002_seed_categories.sql
```

## Installation & Development Commands

```bash
npm install
npx expo start          # Start Expo dev server
npx tsc --noEmit        # TypeScript strict typecheck
npx expo lint           # Lint check
npx expo-doctor         # Dependency & config diagnostics
```

## Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and execute:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_seed_categories.sql`
3. In **Project Settings → API**, copy:
   - **Project URL**
   - **Publishable Key** (or legacy `anon` public key)
4. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
5. Fill in `.env`:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
   ```
6. Restart the Expo dev server (`npx expo start -c`).

### Security Notes
- **Never** commit `.env` to Git (explicitly listed in `.gitignore`).
- **Never** place `service_role` or secret keys inside the mobile app or `EXPO_PUBLIC_*` variables.
- All database tables (`profiles`, `categories`, `receipts`, `receipt_items`, `budgets`) enforce **Row Level Security** scoped to `auth.uid()`.
- Receipt images are stored in a **private** `receipts` bucket scoped to `<user_id>/...` and served via short-lived signed URLs.

## Database Schema Summary

- `profiles` — User display name, default currency, budget alert threshold.
- `categories` — Shared default categories (`user_id IS NULL`) plus user-created categories.
- `receipts` — Core expense records with merchant, date, receipt #, currency, subtotal, tax, total, OCR metadata, `image_path`, and idempotency `client_request_id`.
- `receipt_items` — Individual line items linked to `receipts(id)`.
- `budgets` — Overall monthly (`category_id IS NULL`) or per-category budgets with alert thresholds.

## Known Limitations (End of Day 1)
- Supabase credentials are **not yet configured**; auth, cloud storage, and live receipt syncing are pending user project setup.
- Real camera capture, gallery selection, and OCR extraction will be implemented in **Day 2**.
- ESLint is pending configuration if not yet initialized in the project.
