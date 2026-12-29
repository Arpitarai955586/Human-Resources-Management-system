import { NextResponse } from "next/server";
import { prisma } from "@/libs/prisma";
import { jsonError, requireAdmin, requireAuth } from "@/libs/auth";

async function parseId(params) {
  const { id } = await params;
  const employeeId = Number.parseInt(id, 10);
  return Number.isNaN(employeeId) ? null : employeeId;
}

export async function GET(_request, { params }) {
  try {
    const { error } = await requireAuth();
    if (error) return error;

    const employeeId = await parseId(params);
    if (!employeeId) return jsonError("Invalid employee id");

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: { department: true },
    });

    if (!employee) return jsonError("Employee not found", 404);

    return NextResponse.json({ success: true, data: employee });
  } catch (error) {
    console.error("Employee GET error:", error);
    return jsonError("Internal server error", 500);
  }
}

export async function PUT(request, { params }) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const employeeId = await parseId(params);
    if (!employeeId) return jsonError("Invalid employee id");

    const data = await request.json();
    const name = String(data.name || "").trim();
    const email = String(data.email || "")
      .trim()
      .toLowerCase();
    const designation = String(data.designation || "").trim();
    const departmentId = Number(data.departmentId);

    if (!name || !email || !designation || !departmentId) {
      return jsonError("All fields are required");
    }

    const existing = await prisma.employee.findUnique({
      where: { id: employeeId },
    });
    if (!existing) return jsonError("Employee not found", 404);

    const department = await prisma.department.findUnique({
      where: { id: departmentId },
    });
    if (!department) return jsonError("Department not found", 404);

    const duplicate = await prisma.employee.findFirst({
      where: {
        email,
        NOT: { id: employeeId },
      },
    });
    if (duplicate) return jsonError("Employee with this email already exists", 409);

    const employee = await prisma.employee.update({
      where: { id: employeeId },
      data: { name, email, designation, departmentId },
      include: { department: true },
    });

    return NextResponse.json({
      success: true,
      message: "Employee updated successfully",
      data: employee,
    });
  } catch (error) {
    console.error("Employee PUT error:", error);
    return jsonError("Internal server error", 500);
  }
}

export async function DELETE(_request, { params }) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const employeeId = await parseId(params);
    if (!employeeId) return jsonError("Invalid employee id");

    const existing = await prisma.employee.findUnique({
      where: { id: employeeId },
    });
    if (!existing) return jsonError("Employee not found", 404);

    await prisma.employee.delete({ where: { id: employeeId } });

    return NextResponse.json({
      success: true,
      message: "Employee deleted successfully",
    });
  } catch (error) {
    console.error("Employee DELETE error:", error);
    return jsonError("Internal server error", 500);
  }
}
