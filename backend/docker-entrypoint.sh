#!/bin/sh
set -e

if [ -z "$JWT_SECRET" ]; then
  echo "ERROR: JWT_SECRET is not set. Authentication will not work."
  exit 1
fi

echo "Waiting for database at ${DB_HOST:-db}:${DB_PORT:-5432}..."

node <<'EOF'
const net = require("net");

const host = process.env.DB_HOST || "db";
const port = parseInt(process.env.DB_PORT || "5432", 10);
const maxAttempts = 60;
const delayMs = 2000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function checkConnection() {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port }, () => {
      socket.end();
      resolve(true);
    });
    socket.on("error", reject);
    socket.setTimeout(5000, () => {
      socket.destroy();
      reject(new Error("timeout"));
    });
  });
}

(async () => {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await checkConnection();
      console.log("Database is reachable.");
      process.exit(0);
    } catch (error) {
      console.log(`Attempt ${attempt}/${maxAttempts} failed. Retrying...`);
      await sleep(delayMs);
    }
  }
  console.error("Database is not reachable.");
  process.exit(1);
})();
EOF

echo "Ensuring upload directories exist..."
mkdir -p /app/uploads/attachments
mkdir -p /app/public/uploads/temp
mkdir -p /app/public/uploads/solutions

if [ "${RUN_DB_MIGRATIONS:-true}" = "true" ]; then
  echo "Running database migrations..."
  npx sequelize-cli db:migrate --env production
fi

if [ "${RUN_DB_SEEDERS:-false}" = "true" ]; then
  echo "Running database seeders..."
  npx sequelize-cli db:seed:all --env production
fi

echo "Starting backend application..."
exec node app.js
