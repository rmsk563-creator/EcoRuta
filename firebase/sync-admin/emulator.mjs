// A loopback-only adapter. Production must use managed credentials and a separately reviewed deployment.
import { createServer } from 'node:http';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = 'demo-ecoruta-13b';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:4399';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8480';
const app = initializeApp({ projectId });
const auth = getAuth(app);
const db = getFirestore(app);

async function finish(uid, epoch, phase) {
  const root = db.collection('syncAccounts').doc(uid);
  const finalPhase = phase === 'closing' ? 'closed' : 'active';
  let deleted = 0;
  for (let round = 0; round < 12; round++) {
    const result = await db.runTransaction(async (tx) => {
      const gate = (await tx.get(root)).data();
      if (gate?.epoch !== epoch) return null;
      if (gate.phase === finalPhase) return { done: true, count: 0 };
      if (gate.phase !== phase) return null;
      const favorites = await tx.get(root.collection('favorites').limit(50));
      const goals = await tx.get(root.collection('goals').limit(50));
      const rows = [...favorites.docs, ...goals.docs];
      for (const row of rows) tx.delete(row.ref);
      if (rows.length === 0) tx.update(root, { phase: finalPhase });
      return { done: rows.length === 0, count: rows.length };
    });
    if (!result) return null;
    deleted += result.count;
    if (result.done) return deleted;
  }
  return null;
}

createServer(async (request, response) => {
  const reply = (status, data) => {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(data));
  };
  const origin = request.headers.origin;
  if (origin && !['http://localhost:4191', 'http://127.0.0.1:4191'].includes(origin)) return reply(403, {});
  if (origin) response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Vary', 'Origin');
  if (request.url !== '/purge') return reply(404, {});
  if (request.method === 'OPTIONS') {
    response.setHeader('Access-Control-Allow-Methods', 'POST');
    response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    return reply(204, {});
  }
  if (request.method !== 'POST') return reply(405, {});
  const token = request.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return reply(401, {});
  const user = await auth.verifyIdToken(token, true).catch(() => null);
  if (!user) return reply(401, {});
  if (!user.email_verified) return reply(403, {});
  try {
    let body = '';
    for await (const chunk of request) {
      body += chunk.toString();
      if (body.length > 256) return reply(413, {});
    }
    const value = JSON.parse(body);
    if (!value || Object.keys(value).length !== 2 || !Number.isSafeInteger(value.epoch) ||
        value.epoch < 1 || !['purging', 'closing'].includes(value.phase)) return reply(400, {});
    if (value.phase === 'closing' && Date.now() / 1000 - user.auth_time > 300) return reply(403, {});
    const deleted = await finish(user.uid, value.epoch, value.phase);
    return deleted === null ? reply(409, {}) : reply(200, { deleted });
  } catch (error) {
    return reply(error instanceof SyntaxError ? 400 : 503, {});
  }
}).listen(8481, '127.0.0.1');
