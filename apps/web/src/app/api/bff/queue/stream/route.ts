import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * BFF SSE Streaming Proxy (`/api/bff/queue/stream` -> `${BACKEND_URL}/queue/stream`).
 * Allows Azure Container Apps to keep `apps/api` on Internal-Only Ingress (zero
 * public backend exposure) and eliminates build-time `NEXT_PUBLIC_API_URL`.
 */
export async function GET(request: NextRequest) {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) {
    return NextResponse.json(
      { error: "ระบบยังไม่ได้ตั้งค่า BACKEND_URL" },
      { status: 500 },
    );
  }

  const abortController = new AbortController();
  request.signal.addEventListener("abort", () => abortController.abort(), { once: true });

  try {
    const upstream = await fetch(`${backendUrl.replace(/\/+$/, "")}/queue/stream`, {
      headers: { Accept: "text/event-stream" },
      cache: "no-store",
      signal: abortController.signal,
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: "ไม่สามารถเชื่อมต่อสตรีมเรียลไทม์ได้" },
        { status: 502 },
      );
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "ไม่สามารถเชื่อมต่อสตรีมเรียลไทม์ได้" },
      { status: 502 },
    );
  }
}
