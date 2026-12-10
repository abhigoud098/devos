import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@backend/prisma/client";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const token = typeof body.token === "string" ? body.token.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!token) {
      return NextResponse.json(
        { error: "Password reset token is missing." },
        { status: 400 },
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 },
      );
    }

    // Compute token hash
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    // Look up token in database
    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!resetRecord) {
      return NextResponse.json(
        { error: "Invalid or expired password reset link." },
        { status: 400 },
      );
    }

    if (resetRecord.usedAt) {
      return NextResponse.json(
        { error: "This password reset link has already been used." },
        { status: 400 },
      );
    }

    if (resetRecord.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "This password reset link has expired. Please request a new one." },
        { status: 400 },
      );
    }

    const reset = await prisma.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: resetRecord.id, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (!claimed.count) return false;

      await tx.user.update({ where: { id: resetRecord.userId }, data: { password } });
      await tx.authSession.deleteMany({ where: { userId: resetRecord.userId } });
      return true;
    });
    if (!reset) {
      return NextResponse.json({ error: "Invalid or expired password reset link." }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Password reset successfully. You can now log in.",
    });
  } catch (error) {
    console.error("POST /api/auth/reset-password error:", error);
    return NextResponse.json(
      { error: "Failed to reset password. Please try again later." },
      { status: 500 },
    );
  }
}
