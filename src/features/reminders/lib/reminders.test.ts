import { createPublicKey, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { DEFAULT_TIME, reminderMessage, REMINDER_TIMES } from "./message";
import { encryptPush, makePushKeys, vapidHeader } from "./web-push";

describe("encryptPush", () => {
  it("gives exactly the example of RFC 8291, section 5", () => {
    const body = encryptPush(
      "When I grow up, I want to be a watermelon",
      { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" },
      { privateKey: Buffer.from("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw", "base64url"), salt: Buffer.from("DGv6ra1nlYgDCS1FRnbzlw", "base64url") },
    );
    expect(body.toString("base64url")).toBe(
      "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
    );
  });
});

describe("vapidHeader", () => {
  it("is signed with the app's key for that push service only", () => {
    const keys = makePushKeys();
    expect([keys.publicKey.length, keys.privateKey.length]).toEqual([87, 43]);
    const [, jwt, k] = vapidHeader("https://fcm.googleapis.com/fcm/send/abc", keys, "https://a.test", 0).match(/^vapid t=(.+), k=(.+)$/)!;
    expect(k).toBe(keys.publicKey);
    const [head, claim, signature] = jwt.split(".");
    expect(JSON.parse(Buffer.from(claim, "base64url").toString())).toEqual({ aud: "https://fcm.googleapis.com", exp: 43_200, sub: "https://a.test" });
    const pub = Buffer.from(keys.publicKey, "base64url");
    const key = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: pub.subarray(1, 33).toString("base64url"), y: pub.subarray(33).toString("base64url") } });
    expect(verify("sha256", Buffer.from(`${head}.${claim}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url"))).toBe(true);
  });
});

describe("reminderMessage", () => {
  it("leads with the streak and what is due", () => {
    const m = reminderMessage({ streak: 5, cards: 12, mistakes: 2 });
    expect(m.title).toContain("5 ngày");
    expect(m.body).toContain("12 từ và 2 lỗi nói");
    expect(m.url).toBe("/learn/review");
  });
  it("offers the short lesson when nothing is due", () => {
    expect(reminderMessage({ streak: 0, cards: 0, mistakes: 0 })).toMatchObject({ title: "Tới giờ học với Miu rồi", url: "/learn/5-phut" });
  });
  it("offers every half hour from 5:00 to 22:30", () => {
    expect([REMINDER_TIMES[0], REMINDER_TIMES.at(-1)]).toEqual(["05:00", "22:30"]);
    expect(REMINDER_TIMES).toContain(DEFAULT_TIME);
  });
});
