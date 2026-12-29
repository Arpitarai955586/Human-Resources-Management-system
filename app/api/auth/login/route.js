import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "@/libs/prisma";
import { jsonError, normalizeEmail, sanitizeUser } from "@/libs/auth";

export async function POST(request) {
  try {
    const data = await request.json();
    const email = normalizeEmail(data.email);
    const password = data.password;

    if (!email || !password) {
      return jsonError("Email and password are required");
    }

    if (!process.env.JWT_SECRET) {
      return jsonError("Server authentication is not configured", 500);
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });

    if (!user) {
      return jsonError("Invalid email or password", 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return jsonError("Invalid email or password", 401);
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { isLoggedIn: true },
    });

    const response = NextResponse.json(
      {
        success: true,
        message: "Login successful",
        data: sanitizeUser(updatedUser),
      },
      { status: 200 }
    );

    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return jsonError("Internal server error", 500);
  }
}
