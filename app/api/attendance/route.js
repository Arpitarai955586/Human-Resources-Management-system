import { NextResponse } from "next/server";
import { prisma } from "@/libs/prisma";
import { jsonError, localDateString, requireAuth } from "@/libs/auth";

export async function GET(request) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const requestedUserId = Number.parseInt(searchParams.get("userId") || "0", 10);
    const date = searchParams.get("date");

    const userId =
      user.role === "ADMIN" && requestedUserId ? requestedUserId : user.id;

    if (user.role !== "ADMIN" && requestedUserId && requestedUserId !== user.id) {
      return jsonError("You can only view your own attendance", 403);
    }

    const where = { userId };
    if (date) where.date = date;

    const records = await prisma.attendance.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: records });
  } catch (error) {
    console.error("Attendance GET error:", error);
    return jsonError("Internal server error", 500);
  }
}

export async function POST(request) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const action = body.action;
    const requestedUserId = Number.parseInt(body.userId || user.id, 10);

    if (!action) {
      return jsonError("action is required");
    }

    if (user.role !== "ADMIN" && requestedUserId !== user.id) {
      return jsonError("You can only update your own attendance", 403);
    }

    const today =
      typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
        ? body.date
        : localDateString();
    const now = new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    let record = await prisma.attendance.findFirst({
      where: { userId: requestedUserId, date: today },
    });

    if (action === "clockIn") {
      if (record) {
        return jsonError("Already clocked in today", 409);
      }
      record = await prisma.attendance.create({
        data: {
          userId: requestedUserId,
          date: today,
          clockIn: now,
          status: "PRESENT",
        },
      });
      return NextResponse.json({
        success: true,
        message: `Clocked in at ${now}`,
        data: record,
      });
    }

    if (action === "clockOut") {
      if (!record) {
        return jsonError("You haven't clocked in today");
      }
      if (record.clockOut) {
        return jsonError("Already clocked out today", 409);
      }
      record = await prisma.attendance.update({
        where: { id: record.id },
        data: { clockOut: now },
      });
      return NextResponse.json({
        success: true,
        message: `Clocked out at ${now}`,
        data: record,
      });
    }

    return jsonError("Invalid action");
  } catch (error) {
    console.error("Attendance POST error:", error);
    return jsonError("Internal server error", 500);
  }
}
