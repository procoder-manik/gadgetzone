/**
 * PHP-CGI Gateway for Netlify Functions
 *
 * Maps incoming HTTP requests to PHP files and executes them
 * via php-cgi (bundled by scripts/netlify-build.sh).
 *
 * The php-cgi binary and its shared-library dependencies are
 * copied into this directory during the Netlify build phase.
 */
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = __dirname;       // PHP files are copied here during Netlify build
const PHP_CGI = path.join(__dirname, 'php-cgi');

/** Maps a URL file query-param to an actual project PHP file. */
function resolvePhpFile(reqFile) {
  if (!reqFile) return null;

  // Normalise: "pages/shop.php" → "pages/shop.php"
  let filePath = reqFile.replace(/^\/+/, '');

  // Strip any query string that might have leaked in
  const qIdx = filePath.indexOf('?');
  if (qIdx !== -1) filePath = filePath.substring(0, qIdx);

  const fullPath = path.join(ROOT, filePath);

  // Must be a .php file and must exist
  if (!filePath.endsWith('.php')) return null;
  if (!fs.existsSync(fullPath)) return null;

  // Block direct access to include files
  const blockedDirs = ['includes/', 'admin/layout.php', 'admin/footer.php'];
  for (const blocked of blockedDirs) {
    if (filePath.startsWith(blocked) || filePath === blocked) {
      return null;
    }
  }

  return { filePath, fullPath };
}

/** Builds a CGI environment for php-cgi. */
function buildCgiEnv(event, fullPath, queryString) {
  const headers = event.headers || {};
  const rawUrl  = event.path || '';

  const env = {
    GATEWAY_INTERFACE: 'CGI/1.1',
    SERVER_PROTOCOL:   'HTTP/1.1',
    SERVER_PORT:       '443',
    SERVER_NAME:       headers.host || 'localhost',
    HTTP_HOST:         headers.host || 'localhost',
    SCRIPT_NAME:       '/' + path.relative(ROOT, fullPath).replace(/\\/g, '/'),
    SCRIPT_FILENAME:   fullPath,
    PATH_INFO:         '',
    QUERY_STRING:      queryString,
    REQUEST_URI:       rawUrl + (queryString ? '?' + queryString : ''),
    DOCUMENT_ROOT:     ROOT,
    REQUEST_METHOD:    event.httpMethod || 'GET',
    REMOTE_ADDR:       (headers['x-forwarded-for'] || '').split(',')[0].trim() || '127.0.0.1',
    SERVER_SOFTWARE:   'Netlify Functions',
    HTTPS:             'on',
    REDIRECT_STATUS:   '200',
  };

  // Copy all HTTP headers (CGI converts dashes to underscores)
  for (const [key, value] of Object.entries(headers)) {
    const cgiKey = 'HTTP_' + key.toUpperCase().replace(/-/g, '_');
    env[cgiKey] = value;
  }

  env['CONTENT_TYPE']   = headers['content-type'] || '';
  env['CONTENT_LENGTH'] = headers['content-length'] || String(event.body ? Buffer.byteLength(event.body, event.isBase64Encoded ? 'base64' : 'utf8') : 0);

  // Make env vars available to PHP (DB credentials, Stripe keys, etc.)
  for (const [key, value] of Object.entries(process.env)) {
    if (!env[key]) env[key] = value;
  }

  return env;
}

/** Parse the body for POST requests. */
function buildPostBody(event) {
  if (!event.body) return '';

  if (event.isBase64Encoded) {
    return Buffer.from(event.body, 'base64');
  }

  // If form-urlencoded, convert to string; if JSON, keep as string
  const contentType = (event.headers && event.headers['content-type']) || '';
  if (contentType.includes('application/json')) {
    return event.body;
  }

  return event.body;
}

/** Parse CGI output into headers + body. */
function parseCgiOutput(stdout) {
  // php-cgi outputs: "Header: value\r\n... \r\n\r\nbody"
  const splitIdx = stdout.indexOf('\r\n\r\n');
  let headerText, body;

  if (splitIdx !== -1) {
    headerText = stdout.substring(0, splitIdx);
    body = stdout.substring(splitIdx + 4);
  } else {
    // Fallback: try \n\n
    const altIdx = stdout.indexOf('\n\n');
    if (altIdx !== -1) {
      headerText = stdout.substring(0, altIdx);
      body = stdout.substring(altIdx + 2);
    } else {
      headerText = '';
      body = stdout;
    }
  }

  const headers = {};
  let statusCode = 200;

  if (headerText) {
    for (const line of headerText.split('\r\n')) {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0) {
        const key = line.substring(0, colonIdx).trim();
        const val = line.substring(colonIdx + 1).trim();

        if (key.toLowerCase() === 'status') {
          statusCode = parseInt(val.split(' ')[0], 10) || 200;
        } else {
          headers[key] = val;
        }
      }
    }
  }

  return { headers, body, statusCode };
}

exports.handler = async (event, context) => {
  const reqFile = event.queryStringParameters?.file || event.path;

  const resolved = resolvePhpFile(reqFile);
  if (!resolved) {
    return {
      statusCode: 404,
      headers: { 'Content-Type': 'text/plain' },
      body: 'Not Found',
    };
  }

  const { fullPath } = resolved;

  // Build query string from remaining params (excluding 'file')
  const qs = event.queryStringParameters || {};
  const filteredQs = Object.entries(qs)
    .filter(([k]) => k !== 'file')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');

  const cgiEnv = buildCgiEnv(event, fullPath, filteredQs);
  const postBody = buildPostBody(event);

  // php-cgi needs LD_LIBRARY_PATH to find bundled shared libs
  cgiEnv.LD_LIBRARY_PATH = path.join(__dirname);
  cgiEnv.PHPRC = path.join(__dirname);
  cgiEnv.PHP_INI_DIR = path.join(__dirname);

  return new Promise((resolve) => {
    const child = execFile(
      PHP_CGI,
      ['-f', fullPath],
      {
        env:         cgiEnv,
        maxBuffer:   50 * 1024 * 1024, // 50 MB
        timeout:     10000,           // 10s (Netlify free: 10s max, Pro: 15s)
        windowsHide: true,
      },
      (error, stdout, stderr) => {
        if (error) {
          console.error('[php-cgi error]', error.message);
          console.error('[php-cgi stderr]', stderr?.toString().substring(0, 1000));
          resolve({
            statusCode: 500,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
            body: '<h1>500 Internal Server Error</h1><p>PHP execution failed. Check function logs.</p>',
          });
          return;
        }

        // php-cgi outputs stdout with CGI headers + body
        const output = stdout.toString('utf8');
        const { headers, body, statusCode } = parseCgiOutput(output);

        // Ensure Content-Type defaults to text/html
        if (!headers['Content-Type']) {
          headers['Content-Type'] = 'text/html; charset=utf-8';
        }

        resolve({
          statusCode,
          headers,
          body,
          isBase64Encoded: false,
        });
      }
    );

    // Send POST body to php-cgi stdin
    if (postBody) {
      child.stdin.write(postBody);
    }
    child.stdin.end();
  });
};
