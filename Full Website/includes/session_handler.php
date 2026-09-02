<?php
// Prevent direct access
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === realpath(__FILE__)) {
    http_response_code(404); exit;
}
// ── Database-backed session handler ────────────────────────────
// Required for Vercel serverless functions where each invocation
// may land on a different container with a read-only filesystem.
// File-based PHP sessions do not persist across invocations.

if (!class_exists('DatabaseSessionHandler', false)) {
    class DatabaseSessionHandler implements SessionHandlerInterface
    {
        private $conn;

        public function __construct($connection)
        {
            $this->conn = $connection;
            $this->ensureTable();
        }

        private function ensureTable()
        {
            $this->conn->query(
                "CREATE TABLE IF NOT EXISTS sessions (
                    id        VARCHAR(128)  PRIMARY KEY,
                    data      TEXT          NOT NULL,
                    expires   INT           NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
            );
        }

        public function open($savePath, $sessionName)
        {
            return true;
        }

        public function close()
        {
            return true;
        }

        public function read($id)
        {
            $sid = $this->conn->real_escape_string($id);
            $res = $this->conn->query("SELECT data FROM sessions WHERE id='$sid' AND expires > " . time());
            if ($res && $row = $res->fetch_assoc()) {
                return $row['data'];
            }
            return '';
        }

        public function write($id, $data)
        {
            $sid     = $this->conn->real_escape_string($id);
            $data    = $this->conn->real_escape_string($data);
            $expires = time() + (int) ini_get('session.gc_maxlifetime');
            $this->conn->query(
                "INSERT INTO sessions (id, data, expires) VALUES ('$sid', '$data', $expires)
                 ON DUPLICATE KEY UPDATE data='$data', expires=$expires"
            );
            return true;
        }

        public function destroy($id)
        {
            $sid = $this->conn->real_escape_string($id);
            $this->conn->query("DELETE FROM sessions WHERE id='$sid'");
            return true;
        }

        public function gc($maxLifetime)
        {
            $this->conn->query("DELETE FROM sessions WHERE expires < " . time());
            return true;
        }
    }
}
