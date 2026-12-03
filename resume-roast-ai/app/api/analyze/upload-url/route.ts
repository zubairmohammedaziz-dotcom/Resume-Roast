import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const BUCKET = "resume-uploads";

const MIME_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please sign in again." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const fileName = String(body.fileName ?? "").split(/[\\/]/).pop() ?? "";
    const fileSize = Number(body.fileSize);
    const extension = fileName.split(".").pop()?.toLowerCase() ?? "";

    if (!["pdf", "docx"].includes(extension)) {
      return NextResponse.json(
        { success: false, message: "Please upload a PDF or DOCX resume." },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(fileSize) ||
      fileSize <= 0 ||
      fileSize > MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        { success: false, message: "Your resume must be between 1 byte and 10 MB." },
        { status: 413 }
      );
    }

    const expectedMime = MIME_TYPES[extension];
    const suppliedMime = String(body.mimeType ?? "");

    if (
      suppliedMime &&
      suppliedMime !== expectedMime &&
      suppliedMime !== "application/octet-stream"
    ) {
      return NextResponse.json(
        { success: false, message: "The file type does not match its extension." },
        { status: 400 }
      );
    }

    const path = `${userId}/${randomUUID()}.${extension}`;

    const { data, error } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUploadUrl(path);

    if (error || !data?.token) {
      console.error("[UPLOAD URL] Supabase error:", error);
      return NextResponse.json(
        { success: false, message: "Unable to prepare the secure upload. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      path,
      token: data.token,
      mimeType: expectedMime,
    });
  } catch (error) {
    console.error("[UPLOAD URL] Request failed:", error);
    return NextResponse.json(
      { success: false, message: "Unable to prepare the upload." },
      { status: 500 }
    );
  }
}
