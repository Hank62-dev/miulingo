import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from "node:crypto";

// Web push by the book: the message is encrypted for one browser (RFC 8291) and signed with the app's key (RFC 8292).

export type PushKeys = { publicKey: string; privateKey: string };
export type PushDevice = { endpoint: string; p256dh: string; auth: string };

const b64 = (b: Uint8Array | string) => Buffer.from(b as string).toString("base64url");
const bytes = (s: string) => Buffer.from(s, "base64url");
const hkdf = (secret: Buffer, salt: Buffer, info: string | Buffer, length: number) => Buffer.from(hkdfSync("sha256", secret, salt, info, length));

export function makePushKeys(): PushKeys {
  const pair = createECDH("prime256v1");
  pair.generateKeys();
  // A private key that starts with zero bytes comes back shorter.
  const raw = pair.getPrivateKey();
  return { publicKey: b64(pair.getPublicKey()), privateKey: b64(Buffer.concat([Buffer.alloc(32 - raw.length), raw])) };
}

/** The body of a push, readable only by that browser. `own` (key and salt) is fresh for every message; tests fix it. */
export function encryptPush(message: string, device: Pick<PushDevice, "p256dh" | "auth">, own?: { privateKey: Buffer; salt: Buffer }): Buffer {
  const pair = createECDH("prime256v1");
  if (own) pair.setPrivateKey(own.privateKey);
  else pair.generateKeys();
  const salt = own?.salt ?? randomBytes(16);
  const theirs = bytes(device.p256dh);
  const mine = pair.getPublicKey();
  const secret = hkdf(pair.computeSecret(theirs), bytes(device.auth), Buffer.concat([Buffer.from("WebPush: info\0"), theirs, mine]), 32);
  const cipher = createCipheriv("aes-128-gcm", hkdf(secret, salt, "Content-Encoding: aes128gcm\0", 16), hkdf(secret, salt, "Content-Encoding: nonce\0", 12));
  const size = Buffer.alloc(4);
  size.writeUInt32BE(4096);
  // The 2 marks the last (and only) record.
  return Buffer.concat([salt, size, Buffer.from([mine.length]), mine, cipher.update(message, "utf8"), cipher.update(Buffer.from([2])), cipher.final(), cipher.getAuthTag()]);
}

/** Says who is sending, for one push service, for half a day. */
export function vapidHeader(endpoint: string, keys: PushKeys, contact: string, now = Date.now()): string {
  const pub = bytes(keys.publicKey);
  const key = createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)), d: keys.privateKey } });
  const claim = `${b64(JSON.stringify({ typ: "JWT", alg: "ES256" }))}.${b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 43_200, sub: contact }))}`;
  return `vapid t=${claim}.${b64(sign("sha256", Buffer.from(claim), { key, dsaEncoding: "ieee-p1363" }))}, k=${keys.publicKey}`;
}

/** "gone" means the browser unsubscribed and should be forgotten. */
export async function sendPush(device: PushDevice, message: string, keys: PushKeys, contact: string): Promise<"sent" | "gone" | "failed"> {
  const host = new URL(device.endpoint).host;
  try {
    const r = await fetch(device.endpoint, {
      method: "POST",
      headers: {
        Authorization: vapidHeader(device.endpoint, keys, contact),
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        // Kept for two hours if the phone is off; a reminder after that is only noise.
        TTL: "7200",
        Urgency: "normal",
      },
      body: new Uint8Array(encryptPush(message, device)),
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (r.ok) return "sent";
    if (r.status === 404 || r.status === 410) return "gone";
    console.error("[reminders] push refused", host, r.status, (await r.text()).slice(0, 200));
  } catch (e) {
    console.error("[reminders] push failed", host, e instanceof Error ? e.message : e);
  }
  return "failed";
}
