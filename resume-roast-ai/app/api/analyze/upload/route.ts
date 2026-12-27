import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 4 * 1024 * 1024;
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
        { success: false, message: "Please sign in before uploading your resume." },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const entry = formData.get("file");
    const file = entry instanceof File ? entry : null;

    if (!file) {
      return NextResponse.json(
        { success: false, message: "Please select a PDF or DOCX resume." },
        { status: 400 }
      );
    }

    const fileName = file.name.split(/[\\/]/).pop() ?? "";
    const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
    const expectedMime = MIME_TYPES[extension];

    if (!fileName || !expectedMime) {
      return NextResponse.json(
        { success: false, message: "Please upload a PDF or DOCX resume." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, message: "The resume must be 4 MB or smaller." },
        { status: 413 }
      );
    }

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
    const { error } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(path, file, {
        contentType: expectedMime,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("[RESUME UPLOAD] Supabase storage upload failed:", error);
      return NextResponse.json(
        { success: false, message: "Unable to store your resume securely. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true, path });
  } catch (error) {
    console.error("[RESUME UPLOAD] Request failed:", error);
    return NextResponse.json(
      { success: false, message: "Unable to upload your resume. Please try again." },
      { status: 500 }
    );
  }
}
