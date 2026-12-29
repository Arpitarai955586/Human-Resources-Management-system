import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/libs/prisma";
import { jsonError, normalizeEmail, sanitizeUser } from "@/libs/auth";

const ALLOWED_ROLES = new Set(["EMPLOYEE", "MANAGER", "ADMIN"]);

export async function POST(request) {
  try {
    const data = await request.json();
    const name = String(data.name || "").trim();
    const email = normalizeEmail(data.email);
    const password = data.password;
    const requestedRole = String(data.role || "EMPLOYEE").toUpperCase();
    const role = ALLOWED_ROLES.has(requestedRole) ? requestedRole : "EMPLOYEE";

    if (!name || !email || !password) {
      return jsonError("Name, email and password are required");
    }

    if (password.length < 6) {
      return jsonError("Password must be at least 6 characters");
    }

    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });

    if (existingUser) {
      return jsonError("User with this email already exists", 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "User registered successfully",
        data: sanitizeUser(user),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return jsonError("Internal server error", 500);
  }
}
