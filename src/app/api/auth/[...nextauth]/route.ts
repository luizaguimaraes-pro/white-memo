import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.pathname.endsWith("/session")) {
    try {
      const user = await getCurrentUser();
      if (!user) return NextResponse.json({});
      return NextResponse.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        expires: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
      });
    } catch {
      return NextResponse.json({});
    }
  }
  return NextResponse.json({});
}

export async function POST() {
  return NextResponse.json({});
}
