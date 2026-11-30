import { NextResponse } from "next/server";
import { isChroniquesAdmin } from "../../../../lib/chroniques-auth";
import { uploadChroniquesImage } from "../../../../lib/r2";

export const runtime = "nodejs";

function unauthorized() {
  return NextResponse.json(
    { ok: false, error: "Unauthorized" },
    { status: 401 }
  );
}

export async function POST(request) {
  if (!isChroniquesAdmin()) return unauthorized();

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || typeof file === "string") {
      return NextResponse.json(
        { ok: false, error: "No file uploaded" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!buffer.length) {
      return NextResponse.json(
        { ok: false, error: "Empty file" },
        { status: 400 }
      );
    }

    const locale = formData.get("locale") === "en" ? "en" : "fr";
    const uploaded = await uploadChroniquesImage({
      filename: `${locale}-${file.name}`,
      buffer,
      contentType: file.type,
    });

    return NextResponse.json({ ok: true, ...uploaded });
  } catch (error) {
    console.error("POST /api/chroniques/upload", error);
    const denied =
      error?.name === "AccessDenied" || error?.Code === "AccessDenied";
    return NextResponse.json(
      {
        ok: false,
        error: denied
          ? "R2 a refusé l’écriture. Le jeton API doit avoir Object Write sur le bucket."
          : error.message || "Unable to upload image",
      },
      { status: denied ? 403 : 500 }
    );
  }
}
