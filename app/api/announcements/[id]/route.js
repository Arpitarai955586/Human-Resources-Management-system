import { NextResponse } from "next/server";
import { prisma } from "@/libs/prisma";
import { jsonError, requireAdmin } from "@/libs/auth";

async function parseId(params) {
  const { id } = await params;
  const announcementId = Number.parseInt(id, 10);
  return Number.isNaN(announcementId) ? null : announcementId;
}

export async function PUT(request, { params }) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const id = await parseId(params);
    if (!id) return jsonError("Invalid announcement id");

    const { title, content } = await request.json();
    if (!title?.trim() || !content?.trim()) {
      return jsonError("Title and content are required");
    }

    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) return jsonError("Announcement not found", 404);

    const announcement = await prisma.announcement.update({
      where: { id },
      data: { title: title.trim(), content: content.trim() },
    });

    return NextResponse.json({
      success: true,
      message: "Announcement updated",
      data: announcement,
    });
  } catch (error) {
    console.error("Announcement PUT error:", error);
    return jsonError("Internal server error", 500);
  }
}

export async function DELETE(_request, { params }) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const id = await parseId(params);
    if (!id) return jsonError("Invalid announcement id");

    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) return jsonError("Announcement not found", 404);

    await prisma.announcement.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "Announcement deleted" });
  } catch (error) {
    console.error("Announcement DELETE error:", error);
    return jsonError("Internal server error", 500);
  }
}
