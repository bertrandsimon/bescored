import { NextResponse } from "next/server";
import { getNewsItem, updateNews, deleteNews } from "../../../../lib/news";
import { isChroniquesAdmin } from "../../../../lib/chroniques-auth";

function unauthorized() {
  return NextResponse.json(
    { ok: false, error: "Unauthorized" },
    { status: 401 }
  );
}

export async function GET(request, { params }) {
  try {
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get("locale") === "en" ? "en" : "fr";
    const post = await getNewsItem(params.uid, locale);
    if (!post) {
      return NextResponse.json(
        { ok: false, error: "Not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, post });
  } catch (error) {
    console.error("GET /api/news/[uid]", error);
    return NextResponse.json(
      { ok: false, error: "Unable to fetch news" },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  if (!isChroniquesAdmin()) return unauthorized();

  try {
    const payload = await request.json();
    const post = await updateNews(params.uid, payload);
    if (!post) {
      return NextResponse.json(
        { ok: false, error: "Not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, post });
  } catch (error) {
    console.error("PUT /api/news/[uid]", error);
    return NextResponse.json(
      { ok: false, error: error.message || "Unable to update news" },
      { status: 400 }
    );
  }
}

export async function DELETE(_request, { params }) {
  if (!isChroniquesAdmin()) return unauthorized();

  try {
    const deleted = await deleteNews(params.uid);
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/news/[uid]", error);
    return NextResponse.json(
      { ok: false, error: "Unable to delete news" },
      { status: 500 }
    );
  }
}
