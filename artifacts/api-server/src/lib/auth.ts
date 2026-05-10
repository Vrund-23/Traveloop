import jwt from "jsonwebtoken";

const ACCESS_SECRET = process.env.SESSION_SECRET ?? "traveloop-access-secret";
const REFRESH_SECRET = (process.env.SESSION_SECRET ?? "traveloop-access-secret") + "-refresh";

export function signAccessToken(userId: number, role: string): string {
  return jwt.sign({ sub: userId, role }, ACCESS_SECRET, { expiresIn: "15m" });
}

export function signRefreshToken(userId: number): string {
  return jwt.sign({ sub: userId }, REFRESH_SECRET, { expiresIn: "7d" });
}

export function verifyAccessToken(token: string): { sub: number; role: string } {
  const payload = jwt.verify(token, ACCESS_SECRET) as unknown as { sub: number; role: string };
  return payload;
}

export function verifyRefreshToken(token: string): { sub: number } {
  const payload = jwt.verify(token, REFRESH_SECRET) as unknown as { sub: number };
  return payload;
}
