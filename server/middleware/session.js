import { createSecretKey } from 'node:crypto';
import jwt from "jsonwebtoken";

const cookieName = "ledger_session";
const sessionSeconds = 8 * 60 * 60;
const issuer = "ledger";
const audience = "ledger-web";

export function createSession(secret) {
  if (typeof secret !== "string" || Buffer.byteLength(secret) < 32) {
    throw new Error(
      "Set JWT_SECRET to a random value of at least 32 bytes in server/.env.",
    );
  }
  const key = createSecretKey(Buffer.from(secret));
  const cookie = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  };
  return {
    issue(res, userId) {
      const token = jwt.sign({}, key, {
        algorithm: "HS256",
        subject: userId,
        issuer,
        audience,
        expiresIn: sessionSeconds,
      });
      res.cookie(cookieName, token, {
        ...cookie,
        maxAge: sessionSeconds * 1000,
      });
    },
    clear(res) {
      res.clearCookie(cookieName, cookie);
    },
    require(req, res, next) {
      const pair = req.headers.cookie
        ?.split(";")
        .map((item) => item.trim())
        .find((item) => item.startsWith(cookieName + "="));
      if (pair) {
        try {
          const claims = jwt.verify(pair.slice(cookieName.length + 1), key, {
            algorithms: ["HS256"],
            issuer,
            audience,
          });
          if (typeof claims.sub === "string") {
            req.userId = claims.sub;
            return next();
          }
        } catch {
          // Expired or invalid tokens require a new login.
        }
      }
      res.status(401).json({ error: "Sign in to continue." });
    },
  };
}
