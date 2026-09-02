#!/usr/bin/env bash
# ── Netlify Build Script ──────────────────────────────────
# Installs PHP with required extensions, bundles the
# php-cgi binary + shared libraries, and copies the
# project PHP files into the functions directory so they
# are available at Lambda runtime.
set -euo pipefail

echo "▶ Installing PHP for Netlify Functions..."

# Install PHP and extensions via apt (Netlify Build Image is Ubuntu)
apt-get update -qq
apt-get install -y -qq php8.3 php8.3-cgi php8.3-mysqli php8.3-curl \
  php8.3-gd php8.3-mbstring php8.3-xml php8.3-zip php8.3-intl \
  php8.3-opcache > /dev/null 2>&1

# Locate the php-cgi binary
PHP_CGI_BIN=$(which php-cgi)
echo "  php-cgi at: $PHP_CGI_BIN"

# Copy php-cgi and its shared-library dependencies into the
# functions directory so they travel to Lambda runtime.
FUNCTIONS_DIR="netlify/functions"
mkdir -p "$FUNCTIONS_DIR"

# Copy the binary
cp "$PHP_CGI_BIN" "$FUNCTIONS_DIR/php-cgi"

# Copy shared libraries that php-cgi depends on
ldd "$PHP_CGI_BIN" | grep -oP '/\S+' | while read -r lib; do
  if [ -e "$FUNCTIONS_DIR$lib" ]; then
    continue
  fi
  mkdir -p "$FUNCTIONS_DIR$(dirname "$lib")"
  cp "$lib" "$FUNCTIONS_DIR$lib" 2>/dev/null || true
done

# Copy PHP extensions
PHP_EXT_DIR=$(php -r 'echo ini_get("extension_dir");')
if [ -d "$PHP_EXT_DIR" ]; then
  mkdir -p "$FUNCTIONS_DIR/php-ext"
  cp -r "$PHP_EXT_DIR"/* "$FUNCTIONS_DIR/php-ext/" 2>/dev/null || true
fi

# Copy PHP config
PHP_INI_DIR=$(php -r 'echo dirname(php_ini_loaded_file());')
if [ -d "$PHP_INI_DIR" ]; then
  mkdir -p "$FUNCTIONS_DIR/php-ini"
  cp "$PHP_INI_DIR"/*.ini "$FUNCTIONS_DIR/php-ini/" 2>/dev/null || true
fi

# ── Copy static assets to dist/ for Netlify publish directory ──
echo "▶ Copying static assets to dist/..."
mkdir -p dist/assets/css dist/assets/js
cp -r assets/css/* dist/assets/css/ 2>/dev/null || true
cp -r assets/js/*  dist/assets/js/  2>/dev/null || true

# Copy PHP application files into the functions directory ──
# Netlify Lambda functions only have access to their own directory
# at runtime, so the PHP files must be bundled with the function.
echo "▶ Copying PHP application files into functions directory..."
cp index.php "$FUNCTIONS_DIR/"
cp -r includes/ "$FUNCTIONS_DIR/"
cp -r pages/ "$FUNCTIONS_DIR/"
cp -r admin/ "$FUNCTIONS_DIR/"
cp -r assets/css/ assets/js/ "$FUNCTIONS_DIR/assets/" 2>/dev/null || true
cp composer.json "$FUNCTIONS_DIR/" 2>/dev/null || true
cp api/php.ini "$FUNCTIONS_DIR/php.ini" 2>/dev/null || true

echo "✓ PHP installed and bundled with function."
