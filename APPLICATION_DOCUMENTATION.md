# UNO TODO — Complete Application Documentation

## 1. Overview

UNO TODO is a React and TypeScript boutique commerce application for browsing, customizing, and purchasing personalized gifts, fashion items, décor, fragrances, portraits, and custom hampers.

The application contains:

- A customer-facing storefront
- A persistent shopping cart
- Product personalization
- A custom hamper builder
- Customer authentication and account pages
- Manual payment and order checkout
- Order tracking and support
- An administrator dashboard and management console
- Supabase-backed production data
- A local demo-data fallback for development and testing

Primary technology:

- React 19
- TypeScript 5.7
- Vite 6
- React Router 7
- TanStack React Query 5
- Zustand 5
- Supabase
- Tailwind CSS 3
- React Hook Form and Zod
- Vitest and Testing Library

## 2. Application Architecture

```text
Browser
  ├── React Router routes
  ├── Storefront and admin layouts
  ├── Zustand stores for cart, auth, and UI state
  ├── React Query for server data
  ├── Catalog, order, hamper, and admin services
  └── Supabase client
        ├── PostgreSQL tables
        ├── Authentication
        ├── Storage buckets
        └── Edge Functions
```

The application separates responsibilities into:

- `src/pages`: route-level pages
- `src/components`: reusable layouts, cards, dialogs, forms, and primitives
- `src/features`: authentication guards and personalization workflows
- `src/stores`: Zustand state stores
- `src/hooks`: React Query hooks
- `src/services`: Supabase and demo-mode business operations
- `src/lib`: pricing, storage, Supabase, utilities, and demo state
- `src/types`: domain and database types
- `supabase/migrations`: database schema and RLS policies
- `supabase/functions`: server-side validation and order processing

## 3. Running the Application

### Installation

```powershell
npm install
```

### Development server

```powershell
npm run dev
```

The Vite server is configured in `vite.config.ts` at:

```text
http://localhost:5175
```

Strict port mode is enabled, so Vite does not automatically move to another port.

### Production build

```powershell
npm run build
```

This runs TypeScript compilation followed by the Vite production build.

### Preview build

```powershell
npm run preview
```

### Tests

```powershell
npm test
```

Vitest uses JSDOM and loads setup from `src/test/setup.ts`.

## 4. Environment and Supabase Setup

Environment variables in `.env.example`:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
VITE_APP_URL
```

Supabase is considered configured only when:

- `VITE_SUPABASE_URL` is present
- `VITE_SUPABASE_ANON_KEY` is present
- The URL does not contain `placeholder`

This behavior is implemented in `src/lib/supabase.ts`.

Without valid configuration, services use local demo storage instead of a live Supabase backend. `.env` is intentionally excluded from Git.

`VITE_APP_URL` is currently documented as the production store URL, while Vite uses port 5175 during local development.

## 5. Route Map

Routes are declared in `src/routes/AppRoutes.tsx`.

### Public storefront

| Route | Page | Purpose |
|---|---|---|
| `/` | `HomePage` | Landing page, categories, featured products, and promotions |
| `/design-system` | `DesignSystemShowcase` | UI demonstration |
| `/shop` | `CatalogPage` | Complete catalog |
| `/categories` | `CatalogPage` | Category entry |
| `/category/:slug` | `CatalogPage` | Products in one category |
| `/search` | `CatalogPage` | Search-result catalog |
| `/product/:slug` | `ProductDetailPage` | Product detail and personalization |
| `/hamper-builder` | `HamperBuilderPage` | Standalone hamper customization workflow |
| `/checkout` | `CheckoutPage` | Shipping, payment, and order submission |
| `/login` | `CustomerAuthPage` | Customer login |
| `/register` | `CustomerAuthPage` | Customer registration |
| `/account` | `CustomerAccountPage` | Profile and order history |
| `/track-order` | `OrderTrackingPage` | Order lookup |
| `/contact` | `ContactSupportPage` | Contact/support submission |

Public storefront routes are wrapped by `src/components/layout/StoreLayout.tsx`, except the full-screen hamper builder.

### Administration

| Route | Purpose |
|---|---|
| `/admin/login` | Administrator login |
| `/admin` | Dashboard |
| `/admin/products` | Product management |
| `/admin/categories` | Category management |
| `/admin/customizations` | Customization template management |
| `/admin/hampers` | Hamper boxes and add-ons |
| `/admin/payments` | Manual payment verification |
| `/admin/orders` | Fulfillment management |
| `/admin/customers` | Customer summaries |
| `/admin/support` | Support inquiries |
| `/admin/reports` | Revenue and order reporting |
| `/admin/settings` | Store and payment configuration |

All `/admin/*` routes except login are protected by `AdminGuard`.

## 6. Shared Application State

### Cart store

`src/stores/cartStore.ts` stores the shopping bag in Zustand and persists it under:

```text
uno_todo_cart_v1
```

Cart items contain:

- Product or hamper identity
- Name and slug
- Unit price
- Quantity
- Image
- Variant details
- Personalization values
- Optional hamper configuration

Available operations include add, merge, remove, increment, decrement, and clear.

The cart drawer is implemented in `src/components/layout/CartDrawer.tsx`.

### UI store

`src/stores/uiStore.ts` controls transient interface state:

- Cart drawer open state
- Mobile navigation state
- Search panel state
- Search query

### Authentication store

`src/stores/authStore.ts` contains customer/admin session state and profile data.

Persisted/temporary keys include:

- Supabase's standard browser session storage
- `uno_todo_dev_admin_session` for development admin mode

### React Query

Catalog and related remote data use React Query hooks such as `src/hooks/useCatalog.ts`.

## 7. Storefront Working

### Home page

`src/pages/HomePage.tsx` provides:

- Hero and brand identity
- Category browsing
- Featured products
- Promotional banner
- Hamper-builder promotion
- Concierge contact links
- Product trust and craftsmanship sections

### Catalog

`src/pages/store/CatalogPage.tsx` supports:

- Category filtering through route slugs
- Search
- Customizable-only filtering
- In-stock-only filtering
- Maximum-price filtering
- Featured, newest, and price sorting
- Active promotional banners
- Responsive category controls

Catalog service filtering is implemented in `src/services/catalogService.ts`.

### Product detail

`src/pages/store/ProductDetailPage.tsx` provides:

- Image gallery
- Variant selection
- Quantity controls
- Customization fields
- Required-field validation
- Private image uploads
- Customized-unit pricing
- Add-to-cart
- Related products

`src/features/personalization/PersonalizationStudio.tsx` renders text, textarea, select, checkbox, and image customization controls.

Customization field types and surcharges are defined in `src/types/catalog.ts`.

### Cart behavior

The navbar cart button opens the cart drawer. Users can change quantities, remove items, inspect customization values, and proceed to checkout.

## 8. Product Pricing

Client-side calculations are centralized in `src/lib/pricing.ts`.

A customized unit price is calculated as:

```text
base product price
+ selected variant price delta
+ enabled customization surcharges
```

Blank text fields and false checkbox values do not add surcharges.

The checkout subtotal is:

```text
sum of item price × quantity
```

Delivery defaults:

- Free shipping at ₹999
- Standard delivery charge ₹99

Discount codes support:

- Percentage discounts
- Fixed discounts
- Minimum order amount
- Maximum discount cap
- Expiry dates

## 9. Custom Hamper Builder

The hamper builder is in `src/pages/store/HamperBuilderPage.tsx`.

### Workflow

1. Select a hamper box.
2. Choose eligible filler products and variants.
3. Add add-ons and enter an optional greeting-card note.
4. Review calculated pricing.
5. Add the hamper to the cart.

### Rules

- Box capacity limits filler quantities.
- Switching to a smaller box is blocked if current filler items exceed capacity.
- Product variants and required personalization are validated.
- Fillers and add-ons are calculated as part of the hamper price.
- The experience uses a standalone full-screen layout.

Hamper domain types are in `src/types/hamper.ts`. Hamper persistence is in `src/services/hamperService.ts` and `src/hooks/useHampers.ts`.

## 10. Checkout and Payment

Checkout is implemented in `src/pages/store/CheckoutPage.tsx`.

### Collected details

- Recipient name
- Email
- Phone
- Address
- City
- State
- Pincode
- Optional order note

### Supported payment modes

- Manual UPI
- Bank transfer
- Cash on delivery
- WhatsApp order

The application does not contain a Razorpay or other gateway integration; payment modes are manual or concierge-based.

### Payment states

- COD: `cod_pending`
- UPI/bank/WhatsApp: `pending_verification`
- Administrator confirms manual payment: `verified_paid`
- Administrator-confirmed order: `confirmed`

Submitting checkout does not itself confirm an online/manual payment.

Manual payment verification is managed in `src/pages/admin/AdminPaymentsPage.tsx`.

## 11. Authentication

### Customer authentication

`src/pages/store/CustomerAuthPage.tsx` supports registration and login.

Customer registration:

- Creates a Supabase Auth account
- Stores name and phone in auth metadata
- Creates or updates the public profile
- Honors Supabase email-confirmation settings

Customer account information is managed in `src/pages/store/CustomerAccountPage.tsx`.

### Administrator authentication

`src/pages/admin/AdminLoginPage.tsx`:

- Signs in through Supabase Auth
- Reads `profiles.role`
- Rejects accounts that are not admins
- Signs out role-invalid accounts

The `AdminGuard` verifies initialization and the admin role before displaying protected administration pages.

Development-only authentication can use a demo admin session without Supabase.

## 12. Offline and Demo Mode

If Supabase is unavailable or not configured, the app uses local demo data.

Local storage keys include:

```text
uno_todo_dev_store_v2
uno_todo_dev_orders_v1
uno_todo_dev_support_v1
uno_todo_cart_v1
uno_todo_admin_dark_mode
uno_todo_dev_admin_session
```

Demo state is implemented in `src/lib/devDemoStore.ts`.

The offline store covers:

- Categories
- Products
- Customization templates
- Banners
- Discounts
- Store settings
- Hampers
- Orders
- Support inquiries
- Demo authentication

When outside test mode, the default offline regular-product list is empty. Supabase product records or test/demo fixtures are needed before `/shop` contains products.

## 13. Supabase Database Model

Supabase migrations are in `supabase/migrations`.

### Core tables

- `profiles`
- `categories`
- `customization_templates`
- `products`
- `promotional_banners`
- `discount_codes`
- `store_settings`
- `orders`
- `order_items`
- `hamper_boxes`
- `hamper_addons`
- `saved_hampers`
- `support_inquiries`
- `payment_verifications`

### Profiles

Profiles are linked to Supabase Auth users. A database trigger creates a profile after new user registration. Supported roles are:

- `customer`
- `admin`

### Products

Product records support:

- Name and slug
- Category
- Images
- Base price
- Sale price
- Features
- Variants
- Customization fields
- Inventory
- Featured state
- Active state
- Hamper eligibility

### Orders

Orders store:

- Customer or guest identity
- Shipping details
- Merchandise, discount, and delivery totals
- Payment method and status
- Fulfillment status
- Payment reference
- Optional payment proof

Order line items are represented through `order_items`.

### Support

Support inquiries contain contact details, an optional order number, message, and status:

- `open`
- `in_progress`
- `resolved`

## 14. Row-Level Security

RLS is enabled across operational and catalog tables.

General policies include:

- Public users can read active catalog records.
- Administrators can manage catalog and operational records.
- Customers can read and update their own profile.
- Customers can read their own orders and saved hampers.
- Administrators can read all orders and operational records.
- Anyone can submit support inquiries.
- `is_admin()` is implemented as a security-definer helper.

Private objects require signed URLs or administrator access.

## 15. Supabase Storage

Defined storage buckets:

| Bucket | Access | Purpose |
|---|---|---|
| `product-assets` | Public | Product, category, and hamper imagery |
| `customer-customizations` | Private | Personalized customer image uploads |
| `payment-proofs` | Private | Manual payment evidence |

`src/services/storageService.ts` validates uploads and supports:

- Public URLs
- Signed uploads
- Signed private viewing
- 5 MB maximum file size
- JPEG, PNG, and WebP formats
- Orphaned upload cleanup

## 16. Supabase Edge Functions

### `validate-pricing`

Located at `supabase/functions/validate-pricing/index.ts`.

The function validates server-side:

- Product availability
- Variant validity
- Required customization values
- Stock
- Hamper capacity
- Hamper add-ons
- Discounts and delivery
- Submitted quantities

This prevents a browser from simply sending an arbitrary price.

### `create-order`

Located at `supabase/functions/create-order/index.ts`.

Responsibilities include:

- Validating the payment method
- Resolving customer identity
- Calling server-side pricing validation
- Creating the order
- Creating order items
- Assigning initial payment and fulfillment states

### `signed-upload-url`

Located at `supabase/functions/signed-upload-url/index.ts`.

Responsibilities include:

- Authorizing bucket access
- Restricting accepted file types
- Generating signed uploads
- Generating signed view URLs
- Limiting private-object access

## 17. Administration

### Dashboard

`src/pages/AdminDashboard.tsx` summarizes:

- Active and inactive products
- Low-stock inventory
- Active categories
- Customization templates
- Enabled payment modes
- Quick actions

### Product management

`src/pages/admin/AdminProductsPage.tsx` supports product create/update/delete, categories, variants, features, customization fields, stock, images, and hamper eligibility.

### Category management

`src/pages/admin/AdminCategoriesPage.tsx` supports category CRUD, ordering, activation, featured status, and image cleanup.

### Customization management

`src/pages/admin/AdminCustomizationPage.tsx` supports reusable fields:

- Text
- Textarea
- Select
- Checkbox
- Image

Each field can be required, have a character limit, offer select options, and add a surcharge.

### Hamper management

`src/pages/admin/AdminHampersPage.tsx` manages boxes and add-ons and controls hamper eligibility, stock, and activity.

### Payment management

`src/pages/admin/AdminPaymentsPage.tsx` lets administrators review references and proof, confirm payment, or reject it.

### Order management

`src/pages/admin/AdminOrdersPage.tsx` supports order search, payment and status filtering, and fulfillment-state changes:

- placed
- confirmed
- processing
- shipped
- delivered
- cancelled

### Customer management

`src/pages/admin/AdminCustomersPage.tsx` derives customer summaries from orders, including spend, order count, and contact details.

### Support management

`src/pages/admin/AdminSupportPage.tsx` supports searching, status filtering, and marking support inquiries open, in progress, or resolved.

### Reports

`src/pages/admin/AdminReportsPage.tsx` summarizes verified revenue, pending verification, catalog SKUs, and order/payment breakdowns.

### Store settings

`src/pages/admin/AdminSettingsPage.tsx` manages store details, delivery thresholds and fees, UPI/bank settings, COD/WhatsApp toggles, promotions, and discounts.

## 18. Customer-Side Supporting Pages

### Account

`src/pages/store/CustomerAccountPage.tsx` allows customers to update profile details and view orders.

### Order tracking

`src/pages/store/OrderTrackingPage.tsx` accepts order details and performs lookup against available order records.

### Support

`src/pages/store/ContactSupportPage.tsx` submits contact inquiries to Supabase or the local demo store.

## 19. Layout and UI System

The storefront layout includes:

- Responsive navigation
- Store search
- Cart drawer
- Category navigation
- Hamper-builder entry
- Contact links
- Toast notifications
- Footer newsletter section

The admin layout includes:

- Desktop and mobile navigation
- Dark-mode preference
- Storefront shortcut
- Account identity
- Sign-out behavior

Brand values and UI tokens are defined in:

- `tailwind.config.js`
- `src/index.css`
- `src/types/brand.ts`
- `src/components/ui/*`

## 20. Deployment

### Vercel

`vercel.json` configures SPA routing by rewriting all paths to `index.html`.

For deployment:

1. Build using `npm run build`.
2. Configure Vite environment variables in the hosting provider.
3. Deploy Supabase migrations.
4. Create and configure Supabase storage buckets.
5. Deploy Supabase Edge Functions.
6. Assign an initial administrator profile.

## 21. Known Implementation Caveats

### Custom hamper checkout

The hamper builder currently creates a cart item using hamper configuration, but the checkout payload should be extended to represent it as `custom_hamper` with box, filler, and add-on IDs. Server-side hamper validation already exists, while cart checkout payload serialization requires verification.

### Order item loading

The order service may return order headers without loading normalized `order_items`. Customer/account and admin order views should explicitly fetch and map order lines for complete order details.

### Anonymous order tracking

Guest orders with no customer ID may require a dedicated lookup method or an RPC because RLS may not permit anonymous direct reads.

### Stock decrement

Pricing validation checks stock, but order creation should also decrement stock atomically to prevent overselling.

### Payment proofs

A private payment-proof bucket and upload service exist, but the checkout flow should explicitly collect and submit a proof path for UPI/bank payments.

### Payment verification audit

The `payment_verifications` table exists, but verification UI should insert audit records such as reviewer, result, notes, and timestamp.

### Database types

`src/types/database.ts` may not list every newer table. Newer operational tables are sometimes handled with casts or explicit Supabase return types.

### Saved hampers

Hamper saving/loading services exist, but the account and hamper-builder pages may not expose a complete saved-hamper restoration workflow.

### Wishlist

The product-card heart state is not persisted to an account or backend.

### Newsletter

The footer newsletter UI is local presentation only and does not subscribe to an email provider.

### Test configuration

Vitest unit/component tests use `vite.config.ts`. A dedicated E2E configuration can also exist, but no `npm` script exposes it directly.

## 22. Recommended Validation Before Production

1. Deploy all migrations in numbered order.
2. Verify RLS policies with admin, customer, and anonymous users.
3. Deploy and test all Edge Functions.
4. Seed at least categories and products.
5. Add real hamper boxes, fillers, and add-ons.
6. Complete custom-hamper server-side checkout serialization.
7. Add stock-decrement logic to order creation.
8. Wire payment proofs and audit records.
9. Implement complete order-item retrieval.
10. Add dedicated anonymous guest-order lookup.
11. Configure real environment variables and production Supabase secrets.
12. Run build, unit tests, and production smoke tests.
13. Verify `.env` remains excluded from Git.

## 23. Primary Source Map

| Area | Main files |
|---|---|
| Routing | `src/routes/AppRoutes.tsx` |
| Store layout | `src/components/layout/StoreLayout.tsx` |
| Admin layout | `src/components/layout/AdminLayout.tsx` |
| Cart | `src/stores/cartStore.ts`, `src/components/layout/CartDrawer.tsx` |
| Authentication | `src/stores/authStore.ts`, `src/features/auth/AdminGuard.tsx` |
| Catalog | `src/services/catalogService.ts`, `src/pages/store/CatalogPage.tsx` |
| Product detail | `src/pages/store/ProductDetailPage.tsx` |
| Personalization | `src/features/personalization/PersonalizationStudio.tsx` |
| Pricing | `src/lib/pricing.ts` |
| Hamper builder | `src/pages/store/HamperBuilderPage.tsx` |
| Checkout | `src/pages/store/CheckoutPage.tsx` |
| Orders | `src/services/orderService.ts` |
| Admin | `src/pages/admin/*` |
| Demo data | `src/lib/devDemoStore.ts` |
| Supabase client | `src/lib/supabase.ts` |
| Storage | `src/services/storageService.ts` |
| Database schema | `supabase/migrations/*` |
| Edge Functions | `supabase/functions/*` |
