import { NextResponse } from "next/server";
import { prisma } from "@/libs/prisma";
import { jsonError, requireAdmin, requireAuth } from "@/libs/auth";

export async function GET() {
  try {
    const { error } = await requireAuth();
    if (error) return error;

    const departments = await prisma.department.findMany({
      orderBy: { id: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: departments,
    });
  } catch (error) {
    console.error("Department list error:", error);
    return jsonError("Internal server error", 500);
  }
}

export async function POST(request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const data = await request.json();
    const name = String(data.name || "").trim();

    if (!name) {
      return jsonError("Department name is required");
    }

    const existing = await prisma.department.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });

    if (existing) {
      return jsonError("Department with this name already exists", 409);
    }

    const department = await prisma.department.create({
      data: { name },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Department created successfully",
        data: department,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Department creation error:", error);
    return jsonError("Internal server error", 500);
  }
}
