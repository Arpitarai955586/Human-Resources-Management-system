import { NextResponse } from "next/server";
import { requireAuth, sanitizeUser } from "@/libs/auth";

export async function GET() {
  const { user, error } = await requireAuth();
  if (error) return error;

  return NextResponse.json({
    success: true,
    data: sanitizeUser(user),
  });
}
