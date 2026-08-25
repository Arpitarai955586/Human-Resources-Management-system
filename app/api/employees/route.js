import { NextResponse } from "next/server";
import { prisma } from "@/libs/prisma";

export async function GET() {
  try {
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

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const data = await request.json();

    const { name, email, designation, departmentId } = data;

    // Validation
    if (!name || !email || !designation || !departmentId) {
      return NextResponse.json(
        {
          success: false,
          message: "All fields are required",
        },
        { status: 400 }
      );
    }

    const departmentIdNumber = Number(departmentId);

    if (isNaN(departmentIdNumber)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid departmentId",
        },
        { status: 400 }
      );
    }

    // Check department exists
    const department = await prisma.department.findUnique({
      where: {
        id: departmentIdNumber,
      },
    });

    if (!department) {
      return NextResponse.json(
        {
          success: false,
          message: `Department with ID ${departmentIdNumber} not found`,
        },
        { status: 404 }
      );
    }

    // Check duplicate email
    const existingEmployee = await prisma.employee.findUnique({
      where: {
        email,
      },
    });

    if (existingEmployee) {
      return NextResponse.json(
        {
          success: false,
          message: "Employee with this email already exists",
        },
        { status: 409 }
      );
    }

    // Create employee
    const employee = await prisma.employee.create({
      data: {
        name,
        email,
        designation,
        departmentId: departmentIdNumber,
      },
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

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
        error: error.message,
      },
      { status: 500 }
    );
  }
}