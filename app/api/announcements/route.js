import { NextResponse } from "next/server";
import { prisma } from "@/libs/prisma";
import { jsonError, requireAdmin, requireAuth } from "@/libs/auth";

export async function GET() {
  try {
    const { error } = await requireAuth();
    if (error) return error;

    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, data: announcements });
  } catch (error) {
    console.error("Announcements GET error:", error);
    return jsonError("Internal server error", 500);
  }
}

export async function POST(request) {
  try {
    const { user, error } = await requireAdmin();
    if (error) return error;

    const { title, content, postedBy } = await request.json();

    if (!title?.trim() || !content?.trim()) {
      return jsonError("Title and content are required");
    }

    const announcement = await prisma.announcement.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        postedBy: postedBy?.trim() || user.name || "Admin",
      },
    });

    return NextResponse.json(
      { success: true, message: "Announcement created", data: announcement },
      { status: 201 }
    );
  } catch (error) {
    console.error("Announcement POST error:", error);
    return jsonError("Internal server error", 500);
  }
}
