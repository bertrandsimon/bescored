import { NextResponse } from "next/server";
import { getNews, listNewsRaw, createNews } from "../../../lib/news";
import { isChroniquesAdmin } from "../../../lib/chroniques-auth";

function unauthorized() {
  return NextResponse.json(
    { ok: false, error: "Unauthorized" },
    { status: 401 }
  );
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get("locale") === "en" ? "en" : "fr";
    const raw = searchParams.get("raw") === "1";

    if (raw) {
      if (!isChroniquesAdmin()) return unauthorized();
      const posts = await listNewsRaw();
      return NextResponse.json({ ok: true, count: posts.length, posts });
    }

    const posts = await getNews(locale);
    return NextResponse.json({ ok: true, count: posts.length, posts });
  } catch (error) {
    console.error("GET /api/news", error);
    return NextResponse.json(
      { ok: false, error: "Unable to fetch news" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  if (!isChroniquesAdmin()) return unauthorized();

  try {
    const payload = await request.json();
    const post = await createNews(payload);
    return NextResponse.json({ ok: true, post });
  } catch (error) {
    console.error("POST /api/news", error);
    return NextResponse.json(
      { ok: false, error: error.message || "Unable to create news" },
      { status: 400 }
    );
  }
}
