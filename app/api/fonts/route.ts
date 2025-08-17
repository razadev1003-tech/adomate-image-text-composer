import { NextResponse } from "next/server";

export async function GET() {
  const key = process.env.GOOGLE_FONTS_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "Missing GOOGLE_FONTS_API_KEY" }, { status: 500 });
  }
  const url = `https://www.googleapis.com/webfonts/v1/webfonts?key=${key}&sort=popularity`;
  try {
    const res = await fetch(url, { cache: "force-cache" });
    if (!res.ok) {
      return NextResponse.json({ error: "Failed to fetch from Google Fonts API" }, { status: 500 });
    }
    const data = await res.json();
    const families = (data.items || []).map((f: any) => ({
      family: f.family,
      variants: f.variants,
      category: f.category
    }));
    return NextResponse.json({ families });
  } catch {
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
