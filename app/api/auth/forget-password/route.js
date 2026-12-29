import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/libs/prisma";
import { jsonError, normalizeEmail } from "@/libs/auth";

export async function POST(request) {
  try {
    const { email } = await request.json();
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail) {
      return jsonError("Email is required");
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    });

    if (!user) {
      return NextResponse.json({
        success: true,
        message:
          "If this email is registered, a password reset link has been sent.",
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiry = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpiry,
      },
    });

    const origin =
      process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    const resetLink = `${origin.replace(/\/$/, "")}/reset-password?token=${resetToken}`;

    if (process.env.NODE_ENV !== "production") {
      console.log("RESET LINK:", resetLink);
    }

    return NextResponse.json({
      success: true,
      message: "Password reset link generated successfully.",
      resetLink,
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return jsonError("Internal server error", 500);
  }
}
