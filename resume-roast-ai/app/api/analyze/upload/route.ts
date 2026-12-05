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

    const formData = await req.formData();
    const entry = formData.get("file");

    if (!entry || typeof entry === "string") {
      return NextResponse.json(
        { success: false, message: "Resume file is missing." },
        { status: 400 }
      );
    }

    const file = entry as File;
    const fileName = file.name.split(/[\\/]/).pop() ?? "";
    const extension = fileName.split(".").pop()?.toLowerCase() ?? "";

    if (!["pdf", "docx"].includes(extension)) {
      return NextResponse.json(
        { success: false, message: "Please upload a PDF or DOCX resume." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, message: "Resume must be between 1 byte and 10 MB." },
        { status: 413 }
      );
    }

    const expectedMime = MIME_TYPES[extension];

    if (
      file.type &&
      file.type !== expectedMime &&
      file.type !== "application/octet-stream"
    ) {
      return NextResponse.json(
        { success: false, message: "The file type does not match its extension." },
        { status: 400 }
      );
    }

    const path = `${userId}/${randomUUID()}.${extension}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(path, buffer, {
        contentType: expectedMime,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("[RESUME_UPLOAD] Supabase server upload failed:", error);
      return NextResponse.json(
        { success: false, message: "Unable to upload your resume. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      path,
      fileName,
    });
  } catch (error) {
    console.error("[RESUME_UPLOAD] Upload endpoint failed:", error);
    return NextResponse.json(
      { success: false, message: "Resume upload failed. Please try again." },
      { status: 500 }
    );
  }
}
