import crypto from "node:crypto";

/**
 * Web Push sans dépendance : charge chiffrée (RFC 8291, aes128gcm) et
 * identité du serveur signée (VAPID, RFC 8292). Marche avec iOS 16.4+ quand
 * l'appli est sur l'écran d'accueil, et avec Chrome, Edge et Firefox.
 */

export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}
export interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

const b64 = (b: Buffer) => b.toString("base64url");
const raw = (s: string) => Buffer.from(s, "base64url");

export function createVapidKeys(): VapidKeys {
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  // Le premier octet peut être nul : la clé fait toujours 32 octets.
  const d = Buffer.concat([Buffer.alloc(32), ecdh.getPrivateKey()]).subarray(-32);
  return { publicKey: b64(ecdh.getPublicKey()), privateKey: b64(d) };
}

/** `fixed` ne sert qu'aux tests (vecteur de la RFC). */
export function encrypt(
  payload: string,
  target: Pick<PushTarget, "p256dh" | "auth">,
  fixed?: { privateKey: Buffer; salt: Buffer },
): Buffer {
  const ecdh = crypto.createECDH("prime256v1");
  if (fixed) ecdh.setPrivateKey(fixed.privateKey);
  else ecdh.generateKeys();
  const salt = fixed?.salt ?? crypto.randomBytes(16);
  const theirs = raw(target.p256dh);
  const ours = ecdh.getPublicKey();
  const hkdf = (key: Buffer, s: Buffer, info: Buffer | string, n: number) =>
    Buffer.from(crypto.hkdfSync("sha256", key, s, info, n));
  const ikm = hkdf(
    ecdh.computeSecret(theirs),
    raw(target.auth),
    Buffer.concat([Buffer.from("WebPush: info\0"), theirs, ours]),
    32,
  );
  const key = hkdf(ikm, salt, "Content-Encoding: aes128gcm\0", 16);
  const nonce = hkdf(ikm, salt, "Content-Encoding: nonce\0", 12);
  const cipher = crypto.createCipheriv("aes-128-gcm", key, nonce);
  const body = Buffer.concat([cipher.update(payload, "utf8"), cipher.update(Buffer.from([2])), cipher.final()]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([ours.length]), ours, body, cipher.getAuthTag()]);
}

export function vapidHeader(endpoint: string, keys: VapidKeys, subject: string, now = Date.now()): string {
  const pub = raw(keys.publicKey);
  const key = crypto.createPrivateKey({
    format: "jwk",
    key: { kty: "EC", crv: "P-256", x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33, 65)), d: keys.privateKey },
  });
  const part = (o: object) => b64(Buffer.from(JSON.stringify(o)));
  const unsigned = `${part({ typ: "JWT", alg: "ES256" })}.${part({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 3600,
    sub: subject,
  })}`;
  const sig = crypto.sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${unsigned}.${b64(sig)}, k=${keys.publicKey}`;
}

/** Seuls les services de notification des navigateurs sont appelés, jamais une autre adresse. */
export function isPushEndpoint(endpoint: unknown): endpoint is string {
  try {
    const u = new URL(String(endpoint));
    return (
      u.protocol === "https:" &&
      !u.port &&
      String(endpoint).length < 1000 &&
      /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(u.hostname)
    );
  } catch {
    return false;
  }
}

export type PushResult = "sent" | "gone" | "failed";

export async function sendPush(
  target: PushTarget,
  message: object,
  keys: VapidKeys,
  { ttl, subject }: { ttl: number; subject: string },
): Promise<PushResult> {
  try {
    const res = await fetch(target.endpoint, {
      method: "POST",
      headers: {
        authorization: vapidHeader(target.endpoint, keys, subject),
        "content-encoding": "aes128gcm",
        "content-type": "application/octet-stream",
        ttl: String(ttl),
        urgency: "high",
      },
      body: new Uint8Array(encrypt(JSON.stringify(message), target)),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return "sent";
    if (res.status === 404 || res.status === 410) return "gone";
    console.error("[push]", res.status, (await res.text().catch(() => "")).slice(0, 200));
    return "failed";
  } catch (e) {
    console.error("[push]", e instanceof Error ? e.message : e);
    return "failed";
  }
}
