import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { prisma } from "./db";
import { Role } from "@prisma/client";

const accessSecret = process.env.JWT_ACCESS_SECRET || "development-access-secret-change-me";
const refreshSecret = process.env.JWT_REFRESH_SECRET || "development-refresh-secret-change-me";
export type AuthUser = { id: string; role: Role; email: string };
declare global { namespace Express { interface Request { user?: AuthUser } } }

export function signAccess(user: AuthUser) {
  return jwt.sign(user, accessSecret, { expiresIn: `${Number(process.env.ACCESS_TOKEN_MINUTES || 15)}m` });
}
const hash = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

export async function issueRefresh(userId: string) {
  const token = jwt.sign({ sub: userId, nonce: crypto.randomUUID() }, refreshSecret, {
    expiresIn: `${Number(process.env.REFRESH_TOKEN_DAYS || 7)}d`
  });
  const decoded = jwt.decode(token) as jwt.JwtPayload;
  await prisma.refreshToken.create({
    data: { userId, tokenHash: hash(token), expiresAt: new Date((decoded.exp || 0) * 1000) }
  });
  return token;
}

export async function revokeRefresh(token: string) {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hash(token), revokedAt: null }, data: { revokedAt: new Date() }
  });
}

export async function rotateRefresh(token: string) {
  const payload = jwt.verify(token, refreshSecret) as jwt.JwtPayload;
  const record = await prisma.refreshToken.findFirst({
    where: { tokenHash: hash(token), userId: String(payload.sub), revokedAt: null, expiresAt: { gt: new Date() } },
    include: { user: true }
  });
  if (!record || !record.user.active) throw new Error("Invalid refresh session");
  await prisma.refreshToken.update({ where: { id: record.id }, data: { revokedAt: new Date() } });
  const user = record.user;
  const authUser = { id: user.id, role: user.role, email: user.email };
  return { accessToken: signAccess(authUser), refreshToken: await issueRefresh(user.id) };
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Authentication required" });
  try {
    req.user = jwt.verify(header.slice(7), accessSecret) as AuthUser;
    next();
  } catch { return res.status(401).json({ error: "Invalid or expired access token" }); }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: "Forbidden for this role" });
    next();
  };
}
