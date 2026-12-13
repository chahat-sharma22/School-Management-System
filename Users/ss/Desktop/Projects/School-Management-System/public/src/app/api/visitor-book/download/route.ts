import { NextRequest, NextResponse } from "next/server";

// Allow only HTTP(S) URLs and optionally restrict host if desired
function isSafeUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    // Optionally restrict to a known host prefix, e.g. S3/CloudFront domain
    // if (!u.hostname.endsWith("amazonaws.com") && !u.hostname.endsWith("cloudfront.net")) return false;
    return true;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url");
  const filename = searchParams.get("filename") || "download";

  if (!url || !isSafeUrl(url)) {
    return NextResponse.json({ error: "Invalid or missing url" }, { status: 400 });
  }

  try {
    const upstream = await fetch(url, { method: "GET" });
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: `Upstream fetch failed with ${upstream.status}` }, { status: 502 });
    }

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const contentLength = upstream.headers.get("content-length") || undefined;

    return new NextResponse(upstream.body, {
      headers: {
        "Content-Type": contentType,
        ...(contentLength ? { "Content-Length": contentLength } : {}),
        "Content-Disposition": `attachment; filename="${filename.replace(/"/g, '')}"`,
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Download failed" }, { status: 500 });
  }
}