import { createPrivateKey, createPublicKey, generateKeyPairSync, sign } from 'node:crypto';
import type { Db } from '../../db/pool.js';

// VAPID (RFC 8292) proves to the push service that a message comes from our server.
export type VapidKeys = { publicKey: string; privateJwk: JsonWebKey };

const b64 = (value: string | Buffer) => Buffer.from(value).toString('base64url');

function publicKeyOf(jwk: JsonWebKey) {
  // The browser wants the raw point: 0x04, then x, then y.
  return b64(Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x!, 'base64url'), Buffer.from(jwk.y!, 'base64url')]));
}

// Made once and kept in the database, so there is nothing to configure.
export async function loadKeys(db: Db): Promise<VapidKeys> {
  const read = () => db.query('SELECT private_jwk FROM push_keys WHERE id = 1');
  let { rows } = await read();
  if (!rows[0]) {
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    await db.query('INSERT INTO push_keys (id, private_jwk) VALUES (1, $1) ON CONFLICT (id) DO NOTHING', [
      JSON.stringify(privateKey.export({ format: 'jwk' })),
    ]);
    ({ rows } = await read());
  }
  const privateJwk = JSON.parse(rows[0].private_jwk) as JsonWebKey;
  createPublicKey(createPrivateKey({ key: privateJwk, format: 'jwk' })); // fail early if it is damaged
  return { publicKey: publicKeyOf(privateJwk), privateJwk };
}

export function vapidHeader(endpoint: string, keys: VapidKeys, subject: string, now = Date.now()) {
  const header = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const claims = b64(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 3600,
    sub: subject,
  }));
  const key = createPrivateKey({ key: keys.privateJwk, format: 'jwk' });
  const signature = sign('sha256', Buffer.from(`${header}.${claims}`), { key, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${header}.${claims}.${b64(signature)}, k=${keys.publicKey}`;
}
