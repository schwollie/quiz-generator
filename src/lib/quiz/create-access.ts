import { createHmac, timingSafeEqual } from "node:crypto";

const TOKEN_VERSION = "v1";
const CREATE_COOKIE = "create_access";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

type Payload = {
  v: string;
  exp: number;
};

export function getCreateAccessCookieName(): string {
  return CREATE_COOKIE;
}

export function getCreateAccessMaxAgeSeconds(): number {
  return MAX_AGE_SECONDS;
}

export function issueCreateAccessToken(now = Date.now()): string {
  const payload: Payload = {
    v: TOKEN_VERSION,
    exp: now + MAX_AGE_SECONDS * 1000,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = sign(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifyCreateAccessToken(token: string, now = Date.now()): boolean {
  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) {
    return false;
  }

  const expected = sign(encodedPayload);
  if (!safeEqual(signature, expected)) {
    return false;
  }

  const payload = parsePayload(encodedPayload);
  if (!payload || payload.v !== TOKEN_VERSION) {
    return false;
  }

  return payload.exp > now;
}

export function isValidCreateSecret(candidate: string): boolean {
  const expected = process.env.CREATE_SECRET ?? "";
  if (!expected || !candidate) {
    return false;
  }
  return safeEqual(candidate, expected);
}

function parsePayload(encodedPayload: string): Payload | null {
  try {
    const raw = Buffer.from(encodedPayload, "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as Payload;
    if (typeof parsed.exp !== "number" || typeof parsed.v !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function sign(value: string): string {
  const secret = process.env.CREATE_SECRET;
  if (!secret) {
    throw new Error("CREATE_SECRET is required.");
  }
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}
