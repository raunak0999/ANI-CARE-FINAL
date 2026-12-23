import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Express, Request, Response, RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { and, eq, gt, lte } from "drizzle-orm";
import { z } from "zod";
import { accounts, sessions, petProfiles, reels, type SessionInfo } from "@shared/schema";
import type { connect } from "./db";

type Database = Awaited<ReturnType<typeof connect>>["db"];
const lifetime = 30 * 86400000;
const random = () => randomBytes(32).toString("hex");
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const login = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(12).max(128),
});
const derive = (password: string, salt: string) => new Promise<Buffer>((resolve, reject) => {
  scrypt(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 },
    (err, key) => err ? reject(err) : resolve(key));
});

export function route(handler: (req: Request, res: Response) => Promise<unknown>): RequestHandler {
  return (req, res, next) => { handler(req, res).catch(next); };
}

function cookie(req: Request, res: Response, name: string, token: string) {
  res.cookie(name, token, {
    httpOnly: true, sameSite: "lax", secure: req.secure || process.env.NODE_ENV === "production",
    maxAge: lifetime,
  });
}

function guest(req: Request) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)anicare=([a-f0-9]{64})(?:;|$)/)?.[1];
  return token && digest(token);
}

export function owner(req: Request, res: Response): string | undefined {
  if (res.locals.account) return res.locals.account.ownerKey;
  const key = guest(req);
  if (key || req.method !== "POST") return key;
  const token = random();
  cookie(req, res, "anicare", token);
  return digest(token);
}

export function registerAuth(app: Express, db: Database) {
  const googleClientId = process.env.GOOGLE_CLIENT_ID || null;
  app.use("/api", (req, res, next) => {
    if (req.method !== "GET" && req.headers["sec-fetch-site"] === "cross-site") {
      return res.sendStatus(403);
    }
    const token = req.headers.cookie?.match(/(?:^|;\s*)anicare_session=([a-f0-9]{64})(?:;|$)/)?.[1];
    if (!token) return next();
    const key = digest(token);
    db.select({ ownerKey: accounts.ownerKey, email: accounts.email })
      .from(sessions).innerJoin(accounts, eq(accounts.ownerKey, sessions.ownerKey))
      .where(and(eq(sessions.digest, key), gt(sessions.expiresAt, new Date())))
      .then(([account]) => {
        if (!account) {
          res.clearCookie("anicare_session");
          if (req.method !== "GET" && !req.path.startsWith("/auth/")) return res.sendStatus(401);
        }
        res.locals.account = account;
        res.locals.session = key;
        next();
      }).catch(next);
  });

  app.get("/api/auth/session", route(async (req, res) => {
    const key = !res.locals.account && guest(req);
    const hasGuestData = !!key && (
      !!(await db.select({ id: petProfiles.id }).from(petProfiles).where(eq(petProfiles.ownerHash, key)).limit(1)).length ||
      !!(await db.select({ id: reels.id }).from(reels).where(eq(reels.ownerHash, key)).limit(1)).length
    );
    res.json({ email: res.locals.account?.email ?? null, googleClientId, hasGuestData } satisfies SessionInfo);
  }));

  app.post("/api/auth/logout", route(async (_req, res) => {
    if (res.locals.session) await db.delete(sessions).where(eq(sessions.digest, res.locals.session));
    res.clearCookie("anicare_session").sendStatus(204);
  }));

  const limit = rateLimit({ windowMs: 15 * 60000, limit: 15, skipSuccessfulRequests: true,
    message: { message: "Too many attempts. Try again in 15 minutes." } });
  app.post("/api/auth/:method", limit, route(async (req, res) => {
    if (!req.is("application/json")) return res.sendStatus(415);
    if (res.locals.account) return res.status(409).json({ message: "Sign out before switching accounts." });
    const { method } = req.params;
    let ownerKey: string | undefined;
    if (method === "google") {
      if (!googleClientId) return res.status(503).json({ message: "Google sign-in is unavailable." });
      const token = z.string().max(8192).safeParse(req.body.credential);
      if (!token.success) return res.sendStatus(400);
      const result = await jwtVerify(token.data, googleKeys, {
        issuer: ["https://accounts.google.com", "accounts.google.com"], audience: googleClientId,
        algorithms: ["RS256"], requiredClaims: ["exp", "sub", "iat"],
      }).catch(() => null);
      const claims = result?.payload;
      if (!claims?.sub || claims.email_verified !== true || typeof claims.email !== "string") {
        return res.status(401).json({ message: "Google could not verify this account." });
      }
      // Never link to a password account based on an email match alone.
      await db.insert(accounts).values({ ownerKey: random(), email: claims.email.toLowerCase(),
        googleSubject: claims.sub }).onConflictDoNothing();
      const [account] = await db.select().from(accounts).where(eq(accounts.googleSubject, claims.sub));
      ownerKey = account?.ownerKey;
    } else if (method === "signup" || method === "login") {
      const input = login.safeParse(req.body);
      if (!input.success) return res.status(400).json({ message: "Enter a valid email and a 12–128 character password." });
      const { email, password } = input.data;
      if (method === "signup") {
        const salt = random();
        const hash = await derive(password, salt);
        const [account] = await db.insert(accounts).values({ ownerKey: random(), email,
          passwordHash: salt + ":" + hash.toString("hex") }).onConflictDoNothing().returning();
        ownerKey = account?.ownerKey;
      } else {
        const [account] = await db.select().from(accounts).where(eq(accounts.email, email));
        const [salt, expected] = account?.passwordHash?.split(":") ?? [random(), ""];
        const hash = await derive(password, salt);
        if (expected && timingSafeEqual(hash, Buffer.from(expected, "hex"))) ownerKey = account.ownerKey;
      }
    } else return res.sendStatus(404);

    if (!ownerKey) return res.status(401).json({ message: method === "login"
      ? "Email or password incorrect." : "Account unavailable. Try your original sign-in method." });
    const token = random();
    const previous = req.body.importGuest === true && guest(req);
    await db.transaction(async tx => {
      await tx.delete(sessions).where(lte(sessions.expiresAt, new Date()));
      await tx.insert(sessions).values({ ownerKey, digest: digest(token), expiresAt: new Date(Date.now() + lifetime) });
      if (previous) {
        await tx.update(petProfiles).set({ ownerHash: ownerKey }).where(eq(petProfiles.ownerHash, previous));
        await tx.update(reels).set({ ownerHash: ownerKey }).where(eq(reels.ownerHash, previous));
      }
    });
    if (previous) res.clearCookie("anicare");
    cookie(req, res, "anicare_session", token);
    res.sendStatus(204);
  }));
}
