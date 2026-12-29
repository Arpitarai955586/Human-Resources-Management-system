import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/libs/prisma";

export function verifyToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

export function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    isLoggedIn: user.isLoggedIn,
  };
}

export function jsonError(message, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function getAuthUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token || !process.env.JWT_SECRET) return null;

  const decoded = verifyToken(token);
  if (!decoded?.userId) return null;

  return prisma.user.findUnique({
    where: { id: decoded.userId },
  });
}

export async function requireAuth() {
  const user = await getAuthUser();
  if (!user) {
    return { user: null, error: jsonError("Please sign in to continue", 401) };
  }
  return { user, error: null };
}

export async function requireAdmin() {
  const { user, error } = await requireAuth();
  if (error) return { user: null, error };
  if (user.role !== "ADMIN") {
    return { user: null, error: jsonError("Admin access required", 403) };
  }
  return { user, error: null };
}

export function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
