import { NextResponse } from "next/server";

import { dbSetSkip } from "@/lib/db";

export const runtime = "nodejs";

/** POST /api/plan/skip { date, slot, skip } : « je ne cuisine pas », pour ne plus être relancé. */
export async function POST(request: Request) {
  const b = await request.json().catch(() => null);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(b?.date ?? "") ||
    !["matin", "midi", "soir", "encas"].includes(b?.slot) ||
    typeof b?.skip !== "boolean"
  ) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  try {
    await dbSetSkip(b.date, b.slot, b.skip);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }
}
