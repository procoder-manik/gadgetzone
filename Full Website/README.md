# GadgetZone — Next-Gen Tech Store

A fully-featured, modern e-commerce platform for gadgets built with PHP and MySQL. Features a dark-themed UI with neon amber accents, product listings, shopping cart, multi-step checkout with Stripe integration, user accounts, and a full admin dashboard.

## Features

### Customer-Facing
- **Product Catalog** — Browse products by category, search, sort, and paginate
- **Shopping Cart** — AJAX-based cart with real-time quantity updates
- **Multi-Step Checkout** — Contact info, shipping address, and payment method selection
- **Payment Options** — Cash on Delivery, bKash, Nagad, and Stripe (credit/debit card)
- **Multi-Currency** — Display prices in 13 currencies (BDT, USD, EUR, GBP, CAD, AUD, INR, SGD, SAR, AED, JPY, MYR)
- **User Account** — Registration, login, profile management, avatar upload, password changes
- **Order Management** — View order history, order details, and order status
- **Responsive Design** — Mobile-first design with hamburger menu and adaptive layouts
- **Animations** — Fade-in on scroll, hover effects, smooth transitions

### Admin Dashboard
- **Product Management** — Add, edit, delete products with image upload and preview
- **Order Management** — View all orders, update status, search and filter
- **User Management** — View users, change roles (admin/super_admin only)
- **Settings** — Currency selection, Stripe key configuration with live preview

## File Structure

```
Full Website/
├── index.php                     # Home page (hero, categories, featured, deals, testimonials, newsletter)
├── database_setup.sql            # Database schema & seed data
├── composer.json                 # PHP version & extension declarations
├── package.json                  # Vercel project manifest
├── vercel.json                   # Vercel deployment configuration
├── .env.example                  # Environment variable template
├── .env.template                 # Alias for .env.example
├── .gitignore
├── .vercelignore
├── AGENTS.md                     # Project configuration for development agents
├── api/
│   └── php.ini                   # PHP runtime overrides for Vercel
├── includes/
│   ├── db.php                    # Database connection (env-var aware, DB sessions on Vercel)
│   ├── session_handler.php       # Database-backed session handler (Vercel serverless)
│   ├── functions.php             # Auth, cart, and formatting helpers
│   ├── currency.php              # 13-currency config & conversion functions
│   ├── header.php                # Shared HTML header
│   └── footer.php                # Shared HTML footer
├── pages/
│   ├── shop.php                  # Product listing with filters/sort/pagination
│   ├── product.php               # Product detail page with related items
│   ├── cart.php                  # Shopping cart with qty controls
│   ├── cart_action.php           # AJAX cart handler (JSON API)
│   ├── checkout.php              # Multi-step checkout form
│   ├── stripe_checkout.php       # Stripe Checkout Session creator
│   ├── stripe_return.php         # Stripe return handler & payment verification
│   ├── login.php                 # User login
│   ├── register.php              # User registration
│   ├── logout.php                # Session destruction & redirect
│   ├── order_success.php         # Order confirmation page
│   └── myaccount.php             # User dashboard (orders, profile, avatar, password)
├── admin/
│   ├── layout.php                # Admin layout (sidebar, topbar)
│   ├── footer.php                # Admin footer
│   ├── index.php                 # Dashboard with stats & recent orders
│   ├── products.php              # Product CRUD with image upload
│   ├── orders.php                # Order list & detail view with status updates
│   ├── users.php                 # User management with role changes
│   ├── settings.php              # Currency & Stripe configuration
│   ├── admin.css                 # Admin stylesheet
│   ├── admin.js                  # Admin JavaScript (modals, sidebar, previews)
│   └── uploads/                  # Product image uploads (local dev)
├── assets/
│   ├── css/style.css             # Main stylesheet (CSS variables, responsive)
│   ├── js/main.js                # Frontend JavaScript (cart AJAX, qty controls, etc.)
│       └── uploads/avatars/          # User avatar uploads (local dev)
├── vercel.json                   # Vercel deployment configuration
├── netlify.toml                  # Netlify deployment configuration
├── dist/                         # Static publish directory for Netlify
│   ├── index.html                # Fallback redirect page
│   ├── _redirects                # Netlify redirect rules
│   └── assets/                   # Copied CSS/JS during build
├── netlify/
│   └── functions/
│       └── php.js                # PHP-CGI gateway for Netlify
├── scripts/
│   └── netlify-build.sh          # Installs PHP & bundles binary for Netlify
```

## Prerequisites

- PHP 8.1+
- MySQL 8.0+ (or MariaDB 10.6+)
- Composer (for PHP dependency resolution)
- [Vercel CLI](https://vercel.com/docs/cli) (for Vercel deployment)
- [Netlify CLI](https://docs.netlify.com/cli/get-started/) (for Netlify deployment)
- A managed MySQL provider (PlanetScale, Supabase, AWS RDS, etc.)

## Local Development

### 1. Set up the database

```bash
mysql -u root -p
> CREATE DATABASE gadgetzone CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
> USE gadgetzone;
> SOURCE Full\ Website/database_setup.sql;
```

### 2. Configure environment

Create a `.env` file (or configure your web server's environment variables):

```env
DB_HOST=localhost
DB_USER=root
DB_PASS=
DB_NAME=gadgetzone
STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_SECRET_KEY=sk_test_xxx
```

### 3. Start the PHP development server

```bash
cd Full\ Website
php -S localhost:8000
```

Visit `http://localhost:8000` and navigate to `http://localhost:8000/gadget/index.php`.

**Admin login:**
- Email: `admin@gadgetzone.com`
- Password: `Admin@1234`

## Deployment to Vercel

### 1. Set up an external database

Vercel serverless functions cannot connect to `localhost`. Use a managed MySQL provider:

| Provider | Notes |
|---|---|
| [PlanetScale](https://planetscale.com) | Serverless MySQL, generous free tier |
| [Supabase](https://supabase.com) | Postgres with MySQL compatibility layer |
| [AWS RDS](https://aws.amazon.com/rds/) | Managed MySQL |
| [Neon](https://neon.tech) | Serverless Postgres |

Import `database_setup.sql` into your database.

### 2. Add environment variables

In your Vercel Project Settings → Environment Variables, add:

| Key | Value | Required |
|---|---|---|
| `DB_HOST` | Your MySQL hostname | Yes |
| `DB_USER` | Your MySQL username | Yes |
| `DB_PASS` | Your MySQL password | Yes |
| `DB_NAME` | Your MySQL database name | Yes |
| `STRIPE_SECRET_KEY` | `sk_test_…` | No |
| `STRIPE_PUBLISHABLE_KEY` | `pk_test_…` | No |
| `VERCEL_BLOB_READ_WRITE_TOKEN` | For avatar/image uploads | No |

### 3. Deploy

```bash
cd "Full Website"
vercel --prod
```

Or connect your Git repository to Vercel for automatic deployments.

### Architecture Notes for Vercel

- **PHP Runtime**: Uses [`vercel-php`](https://github.com/vercel-community/php) (v0.9.0, PHP 8.5) community runtime
- **Sessions**: Stored in the `sessions` database table (not files) since Vercel functions have no shared filesystem
- **File Uploads**: Avatar and product images upload to [Vercel Blob](https://vercel.com/docs/storage/blob) when `VERCEL_BLOB_READ_WRITE_TOKEN` is set; falls back to local filesystem for development
- **Path Rewriting**: The `/gadget/` URL prefix (used throughout the codebase) is automatically rewritten to root `/` via `vercel.json` routes
- **Security**: Include files (`includes/`, `admin/layout.php`, `admin/footer.php`) have direct-access guards and are blocked from direct URL access via Vercel routes

## Key PHP Functions

| Function | Description |
|---|---|
| `isLoggedIn()` | Check if user is logged in via session |
| `isAdmin()` | Check if user has admin or super_admin role |
| `requireLogin()` | Redirect to login if not authenticated |
| `requireAdmin()` | Redirect to home if not admin |
| `getCurrentUser()` | Fetch current user from database |
| `getCart()` | Get cart array from session |
| `addToCart($id, $qty)` | Add product to cart |
| `updateCartQty($id, $qty)` | Update cart item quantity |
| `removeFromCart($id)` | Remove item from cart |
| `getCartCount()` | Total items in cart |
| `getCartTotal()` | Total price of cart (BDT) |
| `formatPrice($bdtAmount)` | Convert BDT to active currency & format |
| `convertAmount($bdtAmount)` | Convert BDT to active currency (numeric) |
| `getStripeAmount($bdtAmount)` | Get Stripe-compatible amount in smallest unit |
| `getStripeCurrencyCode()` | Get Stripe currency code for active currency |
| `sanitize($data)` | Clean input (strip_tags + real_escape_string) |
| `generateOrderNumber()` | Generate unique order number (e.g., `GZ-ABC123-260902`) |

## CSS Custom Properties

The design system uses CSS variables (dark theme with amber accents):

```css
:root {
  --accent: #f59e0b;            /* Amber — primary brand color */
  --bg: #0a0a0f;                /* Main background */
  --surface: #16161f;           /* Card backgrounds */
  --surface2: #1e1e2a;          /* Secondary surfaces */
  --border: rgba(255,255,255,0.08); /* Subtle borders */
  --text: #f0f0f5;              /* Primary text */
  --text2: #9090a8;             /* Secondary text */
  --text3: #5a5a72;             /* Tertiary text */
  --font-head: 'IBM Plex Sans'; /* Headings font */
  --font-body: 'DM Sans';       /* Body text font */
  --radius: 12px;               /* Border radius */
}
```

## Responsive Breakpoints

| Size | Layout |
|---|---|
| Desktop (> 1024px) | Full layout — 2-column shop, 3-col product grid, side-by-side hero |
| Tablet (768–1024px) | Stacked sidebars, 2-col grids, hidden hero visual |
| Mobile (< 768px) | Single column, hamburger menu, simplified tables, stacked auth cards |

## Stripe Integration

The checkout flow supports Stripe Checkout (hosted payment page):

1. Customer fills checkout form → selects "Credit/Debit Card"
2. Form submits to `stripe_checkout.php` which:
   - Creates a pending order in the database
   - Converts BDT prices to the active currency
   - Creates a Stripe Checkout Session via cURL
   - Redirects customer to Stripe's hosted page
3. After payment, Stripe redirects to `stripe_return.php` which:
   - Verifies the session via Stripe API
   - Updates order status to `processing` and `payment_status` to `paid`
   - Clears the cart and redirects to order success page

**Test cards**: `4242 4242 4242 4242` (success), `4000 0000 0000 0002` (decline)

## Security Features

- Password hashing with `password_hash()` / `password_verify()`
- SQL injection prevention via `real_escape_string()` and prepared statements
- XSS prevention via `htmlspecialchars()` on all user input
- Session-based authentication
- Direct-access guards on all include files
- Admin authorization checks on all admin routes
- HTTPS enforced by Vercel edge

## Deployment to Netlify

Netlify does not natively support PHP. This project uses a **PHP-CGI gateway** — a Node.js Lambda function that spawns `php-cgi` to execute PHP files.

### 1. Set up an external database

Same as Vercel — use a managed MySQL provider (PlanetScale, Supabase, AWS RDS, etc.).

### 2. Add environment variables

In Netlify Site Settings → Environment Variables → Build & Deploy → Environment:

| Variable | Value |
|---|---|
| `DB_HOST` | Your MySQL hostname |
| `DB_USER` | Your MySQL username |
| `DB_PASS` | Your MySQL password |
| `DB_NAME` | `gadgetzone` |
| `STRIPE_SECRET_KEY` | `sk_test_…` |
| `STRIPE_PUBLISHABLE_KEY` | `pk_test_…` |

### 3. Deploy

Push to Git and connect the repository to Netlify. Netlify auto-detects `netlify.toml`.

Or deploy via CLI:

```bash
cd "Full Website"
netlify deploy --prod --dir=. --functions=netlify/functions
```

The build script (`scripts/netlify-build.sh`) installs PHP 8.3 with required extensions (`mysqli`, `curl`, `gd`, `mbstring`, `xml`, `zip`, `intl`) and bundles the `php-cgi` binary + shared libraries into the functions directory.

**Limitations on Netlify vs Vercel:**
- Max function duration: 10s (Free) / 15s (Pro) — Vercel allows up to 60s
- Cold starts may be slightly slower due to PHP binary loading
- File uploads (avatars, product images) require an external blob store token

---

## License

This is a sample e-commerce project for educational purposes.

---

**Copyright 2026** — Built with ❤️ in Bangladesh
