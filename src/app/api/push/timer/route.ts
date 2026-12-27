import { NextResponse } from "next/server";

import { removeTimer, saveTimer } from "@/lib/notifications";
import { isPushEndpoint } from "@/lib/web-push";

export const runtime = "nodejs";

const KEY = /^[\w:-]{1,120}$/;

/** POST { endpoint, key, end, body, url } : prévenir ce téléphone à la fin du minuteur. */
export async function POST(request: Request) {
  const b = await request.json().catch(() => null);
  const end = Number(b?.end);
  const url = typeof b?.url === "string" && b.url.startsWith("/recettes") ? b.url.slice(0, 300) : "/recettes";
  if (!isPushEndpoint(b?.endpoint) || !KEY.test(b?.key ?? "") || !(end > Date.now() - 60_000 && end < Date.now() + 86400_000)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  try {
    await saveTimer(b.endpoint, b.key, end, String(b.body ?? "").slice(0, 200), url);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const b = await request.json().catch(() => null);
  if (!isPushEndpoint(b?.endpoint) || !KEY.test(b?.key ?? "")) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  try {
    await removeTimer(b.endpoint, b.key);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }
}
