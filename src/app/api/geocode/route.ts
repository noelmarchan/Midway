import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query) {
    return NextResponse.json({ error: "An address is required." }, { status: 400 });
  }

  const endpoint = process.env.NOMINATIM_API_URL ?? "https://nominatim.openstreetmap.org";
  const url = new URL("/search", endpoint);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Midway/1.0 (room location fallback)",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return NextResponse.json({ error: "Address search is unavailable." }, { status: 502 });
  }

  const results = await response.json() as Array<{ lat: string; lon: string; display_name: string }>;
  const match = results[0];

  if (!match) {
    return NextResponse.json({ error: "Address not found." }, { status: 404 });
  }

  return NextResponse.json({
    latitude: Number(match.lat),
    longitude: Number(match.lon),
    displayName: match.display_name,
  });
}
