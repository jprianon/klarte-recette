import { NextResponse } from "next/server";

import { sendTest } from "@/lib/notifications";
import { isPushEndpoint } from "@/lib/web-push";

export const runtime = "nodejs";

/** POST /api/push/test { endpoint } → envoie une notification d'essai à ce téléphone. */
export async function POST(request: Request) {
  const b = await request.json().catch(() => null);
  if (!isPushEndpoint(b?.endpoint)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  try {
    const ok = await sendTest(b.endpoint);
    return NextResponse.json({ ok }, { status: ok ? 200 : 502 });
  } catch {
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }
}
