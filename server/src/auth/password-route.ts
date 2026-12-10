import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { getAuthUser } from "@backend/auth/auth-server";
import { verifyAccessToken } from "./tokens";

export async function PUT(req: Request) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { currentPassword, newPassword } = body;

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Current and new password are required." },
        { status: 400 },
      );
    }

    const fullUser = await prisma.user.findUnique({
      where: { id: user.id },
    });

    if (!fullUser || fullUser.password !== currentPassword) {
      return NextResponse.json(
        { error: "Your current password is incorrect." },
        { status: 400 },
      );
    }

    const claims = await verifyAccessToken(req);
    if (!claims) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { password: newPassword } }),
      prisma.authSession.deleteMany({ where: { userId: user.id, id: { not: claims.sessionId } } }),
    ]);

    return NextResponse.json({ success: true, message: "Password updated successfully." });
  } catch (error) {
    console.error("Password update error:", error);
    return NextResponse.json(
      { error: "Failed to update password." },
      { status: 500 },
    );
  }
}
