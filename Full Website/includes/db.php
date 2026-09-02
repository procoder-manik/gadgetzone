<?php
// Prevent direct access
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === realpath(__FILE__)) {
    http_response_code(404); exit;
}
// ── Database connection ─────────────────────────────────────
// Reads credentials from environment variables (set in Vercel
// Project Settings → Environment Variables) with sensible
// localhost fallbacks for local development.
define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
define('DB_USER', getenv('DB_USER') ?: 'root');
define('DB_PASS', getenv('DB_PASS') ?: '');
define('DB_NAME', getenv('DB_NAME') ?: 'gadgetzone');

// ── Connect ────────────────────────────────────────────────
$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
if ($conn->connect_error) {
    die('<p style="color:red;font-family:sans-serif;padding:20px">Database connection failed: ' . $conn->connect_error . '<br>Please check your DB environment variables and ensure MySQL is running.</p>');
}
$conn->set_charset('utf8mb4');

// ── Session handler ────────────────────────────────────────
// On Vercel and Netlify the filesystem is read-only and ephemeral,
// so we use a database-backed session handler instead of PHP's
// default file-based sessions.  In local dev (XAMPP) the default
// file handler is used automatically.
$isServerless = getenv('VERCEL') === '1' || getenv('NETLIFY') === 'true';
if ($isServerless) {
    require_once __DIR__ . '/session_handler.php';
    session_set_save_handler(new DatabaseSessionHandler($conn));
}

if (session_status() === PHP_SESSION_NONE) session_start();
