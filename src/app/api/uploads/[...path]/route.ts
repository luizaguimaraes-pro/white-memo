import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { existsSync, statSync, createReadStream } from "node:fs";
import { resolveLocalFile } from "@/lib/storage/local-media-resolver";
import { parseHttpRange } from "@/lib/storage/range-parser";

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".bmp": "image/bmp",
  ".tiff": "image/tiff",
  ".tif": "image/tiff",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  if (!segments || segments.length === 0) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const relativePath = segments.join("/");
  let fullPath = resolveLocalFile(relativePath);

  if (!fullPath) {
    const filename = segments[segments.length - 1];
    fullPath = resolveLocalFile(filename);
  }

  if (!fullPath || !existsSync(fullPath)) {
    return new NextResponse("File Not Found", { status: 404 });
  }

  try {
    const stat = statSync(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    const headers: Record<string, string> = {
      "Accept-Ranges": "bytes",
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Cross-Origin-Resource-Policy": "cross-origin",
      "Cache-Control": "public, max-age=31536000, immutable",
    };

    if (contentType.includes("pdf")) {
      headers["Content-Disposition"] = "inline";
    }
    if (contentType === "image/svg+xml") {
      headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
    }

    const rangeHeader = request.headers.get("range");
    const rangeResult = parseHttpRange(rangeHeader, stat.size);

    if (rangeResult.type === "unsatisfiable") {
      headers["Content-Range"] = `bytes */${stat.size}`;
      return new NextResponse("Faixa solicitada não satisfatória.", {
        status: 416,
        headers,
      });
    }

    if (rangeResult.type === "range") {
      const { start, end, chunkSize } = rangeResult.range;
      const fileStream = createReadStream(fullPath, { start, end });
      const streamWithToWeb = fileStream as unknown as { toWeb?: () => BodyInit };
      const webStream: BodyInit = streamWithToWeb.toWeb
        ? streamWithToWeb.toWeb()
        : (createReadStream(fullPath, { start, end }) as unknown as BodyInit);

      headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
      headers["Content-Length"] = chunkSize.toString();

      return new NextResponse(webStream, {
        status: 206,
        headers,
      });
    }

    headers["Content-Length"] = stat.size.toString();
    const fileStream = createReadStream(fullPath);
    const streamWithToWeb = fileStream as unknown as { toWeb?: () => BodyInit };
    const webStream: BodyInit = streamWithToWeb.toWeb
      ? streamWithToWeb.toWeb()
      : (createReadStream(fullPath) as unknown as BodyInit);

    return new NextResponse(webStream, {
      status: 200,
      headers,
    });
  } catch (err) {
    console.error("Error serving upload:", err);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function HEAD(
  _request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  if (!segments || segments.length === 0) {
    return new NextResponse(null, { status: 404 });
  }

  const relativePath = segments.join("/");
  let fullPath = resolveLocalFile(relativePath);

  if (!fullPath) {
    const filename = segments[segments.length - 1];
    fullPath = resolveLocalFile(filename);
  }

  if (!fullPath || !existsSync(fullPath)) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const stat = statSync(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    return new NextResponse(null, {
      status: 200,
      headers: {
        "Content-Length": stat.size.toString(),
        "Accept-Ranges": "bytes",
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("Error serving upload HEAD:", err);
    return new NextResponse(null, { status: 500 });
  }
}
