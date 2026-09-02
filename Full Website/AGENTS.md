# AGENTS.md — Kilo Configuration for GadgetZone

## Linting & Type Checking

This is a PHP project. Use the following command to check PHP syntax:

```bash
php -l pages/*.php admin/*.php includes/*.php index.php
```

Also check the Netlify function:

```bash
node -c netlify/functions/php.js
```

## Build / Deploy

### Vercel

```bash
cd "Full Website"
vercel --prod
```

### Netlify

```bash
cd "Full Website"
netlify deploy --prod --dir=. --functions=netlify/functions
```

Or push to Git and connect the repository to Netlify — it auto-detects `netlify.toml`.

## Environment Variables

Required environment variables (see `.env.example`):

| Variable                      | Required | Description                          |
|-------------------------------|----------|--------------------------------------|
| `DB_HOST`                     | Yes      | MySQL hostname                        |
| `DB_USER`                     | Yes      | MySQL username                        |
| `DB_PASS`                     | Yes      | MySQL password                        |
| `DB_NAME`                     | Yes      | MySQL database name                   |
| `STRIPE_PUBLISHABLE_KEY`      | No       | Stripe publishable key (pk_test_…)    |
| `STRIPE_SECRET_KEY`           | No       | Stripe secret key (sk_test_…)         |
| `STRIPE_WEBHOOK_SECRET`       | No       | Stripe webhook signing secret          |
| `VERCEL_BLOB_READ_WRITE_TOKEN` | No      | For avatar/product image uploads (Vercel) |
| `NETLIFY_BLOB_READ_WRITE_TOKEN` | No     | For avatar/product image uploads (Netlify) |

## Testing

No automated test suite. Manual testing is done by visiting pages in a browser.

## Project Structure

Deploy from: `Full Website/`

- `index.php` — Home page
- `pages/` — Frontend page scripts (shop, cart, checkout, auth, account)
- `admin/` — Admin dashboard scripts
- `includes/` — Shared PHP includes (db, functions, header, footer, currency, session_handler)
- `assets/` — Static assets (CSS, JS, uploads)
- `vercel.json` — Vercel configuration
- `netlify.toml` — Netlify configuration
- `dist/index.html` — Fallback SPA redirect page for Netlify
- `dist/_redirects` — Netlify redirect rules
- `netlify/functions/php.js` — PHP-CGI gateway for Netlify
- `scripts/netlify-build.sh` — Installs PHP & bundles php-cgi binary for Netlify
- `api/php.ini` — PHP runtime configuration overrides (Vercel)
- `composer.json` — PHP version & extension declarations
