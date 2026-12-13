import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/db";
import type { StaffRole } from "@/generated/prisma/enums";

export const SESSION_COOKIE = "kr_session";
const SESSION_MAX_AGE = 12 * 60 * 60;

export type Session = {
  staffId: string;
  name: string;
  role: StaffRole;
};

export type Role = StaffRole;

const HOME_BY_ROLE: Record<StaffRole, string> = {
  OWNER: "/admin",
  CASHIER: "/pos",
  KITCHEN: "/kitchen",
};

export function homeFor(role: StaffRole): string {
  return HOME_BY_ROLE[role] ?? "/pos";
}

export function hashPin(pin: string, salt = randomBytes(16).toString("hex")) {
  return { pinSalt: salt, pinHash: scryptSync(pin, salt, 64).toString("hex") };
}

export function verifyPin(
  pin: string,
  stored: { pinHash: string; pinSalt: string },
): boolean {
  if (!/^\d{4,6}$/.test(pin)) return false;
  const candidate = scryptSync(pin, stored.pinSalt, 64);
  const expected = Buffer.from(stored.pinHash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function authSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET is missing or too short (min 32 chars)");
  }
  return new TextEncoder().encode(secret);
}

async function signSession(session: Session): Promise<string> {
  return new SignJWT({ name: session.name, role: session.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.staffId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(authSecret());
}

export async function startSession(session: Session): Promise<void> {
  const token = await signSession(session);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, authSecret(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return {
      staffId: payload.sub,
      name: typeof payload.name === "string" ? payload.name : "Staf",
      role: payload.role as StaffRole,
    };
  } catch {
    return null;
  }
}

/**
 * The enforcement point for staff pages and server actions.
 * The session token is only a claim: the staff row is re-read so a
 * deactivated or role-changed account loses access immediately.
 */
export async function requireStaff(roles?: readonly StaffRole[]): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");

  const staff = await prisma.staff.findUnique({
    where: { id: session.staffId },
    select: { id: true, name: true, role: true, active: true },
  });
  if (!staff || !staff.active) redirect("/login?expired=1");
  if (roles && !roles.includes(staff.role)) redirect(homeFor(staff.role));

  return { staffId: staff.id, name: staff.name, role: staff.role };
}

/** Route-handler variant: no redirects, callers return 401/403. */
export async function apiSession(
  roles?: readonly StaffRole[],
): Promise<{ session: Session; error: null } | { session: null; error: Response }> {
  const session = await getSession();
  if (!session) {
    return { session: null, error: Response.json({ error: "unauthorized" }, { status: 401 }) };
  }
  const staff = await prisma.staff.findUnique({
    where: { id: session.staffId },
    select: { id: true, name: true, role: true, active: true },
  });
  if (!staff || !staff.active) {
    return { session: null, error: Response.json({ error: "unauthorized" }, { status: 401 }) };
  }
  if (roles && !roles.includes(staff.role)) {
    return { session: null, error: Response.json({ error: "forbidden" }, { status: 403 }) };
  }
  return {
    session: { staffId: staff.id, name: staff.name, role: staff.role },
    error: null,
  };
}

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;

export function registerPinAttempt(key: string): { allowed: boolean; retryInSec: number } {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryInSec: 0 };
  }
  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS) {
    return { allowed: false, retryInSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryInSec: 0 };
}

export function clearPinAttempts(key: string): void {
  attempts.delete(key);
}
