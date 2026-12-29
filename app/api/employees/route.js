import { NextResponse } from "next/server";
import { prisma } from "@/libs/prisma";
import { jsonError, requireAdmin } from "@/libs/auth";

export async function GET() {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const employees = await prisma.employee.findMany({
      include: { department: true },
      orderBy: { id: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: employees,
    });
  } catch (error) {
    console.error("Employee list error:", error);
    return jsonError("Internal server error", 500);
  }
}

export async function POST(request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const data = await request.json();
    const name = String(data.name || "").trim();
    const email = String(data.email || "")
      .trim()
      .toLowerCase();
    const designation = String(data.designation || "").trim();
    const departmentIdNumber = Number(data.departmentId);

    if (!name || !email || !designation || !departmentIdNumber) {
      return jsonError("All fields are required");
    }

    const department = await prisma.department.findUnique({
      where: { id: departmentIdNumber },
    });

    if (!department) {
      return jsonError(`Department with ID ${departmentIdNumber} not found`, 404);
    }

    const existingEmployee = await prisma.employee.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });

    if (existingEmployee) {
      return jsonError("Employee with this email already exists", 409);
    }

    const employee = await prisma.employee.create({
      data: {
        name,
        email,
        designation,
        departmentId: departmentIdNumber,
      },
      include: { department: true },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Employee created successfully",
        data: employee,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Employee creation error:", error);
    return jsonError("Internal server error", 500);
  }
}
