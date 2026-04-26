import 'dotenv/config';
import net from 'node:net';

const raw = process.env.DATABASE_URL;
if (!raw) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

let host;
let port;
try {
  const url = new URL(raw);
  host = url.hostname || '127.0.0.1';
  port = url.port ? Number(url.port) : 5432;
} catch {
  console.error('DATABASE_URL could not be parsed');
  process.exit(1);
}

const deadline = Date.now() + 120_000;

function connectOnce() {
  return new Promise((resolve, reject) => {
    const s = net.createConnection({ host, port }, () => {
      s.end();
      resolve();
    });
    s.on('error', () => reject(new Error('unavailable')));
  });
}

async function main() {
  for (;;) {
    try {
      await connectOnce();
      console.log(`PostgreSQL is up at ${host}:${port}`);
      return;
    } catch {
      if (Date.now() > deadline) {
        console.error(`Timeout waiting for PostgreSQL at ${host}:${port}`);
        process.exit(1);
      }
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

await main();
