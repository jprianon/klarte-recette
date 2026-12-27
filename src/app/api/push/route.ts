import { NextResponse } from "next/server";

import { hasDb } from "@/lib/db";
import { removeSubscription, savePrefs, saveSubscription, vapidKeys } from "@/lib/notifications";
import { isPushEndpoint } from "@/lib/web-push";

/**
 * GET    /api/push  → { publicKey }
 * POST   /api/push  → { prefs }   corps : l'abonnement du navigateur
 * PATCH  /api/push               corps : { endpoint, prefs }
 * DELETE /api/push               corps : { endpoint }
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bad = () => NextResponse.json({ error: "bad_request" }, { status: 400 });
const fail = (e: unknown) => {
  console.error("[api/push]", e);
  return NextResponse.json({ error: "db_error" }, { status: 500 });
};

export async function GET() {
  if (!hasDb()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  try {
    return NextResponse.json({ publicKey: (await vapidKeys()).publicKey });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(request: Request) {
  const s = await request.json().catch(() => null);
  const p256dh = s?.keys?.p256dh;
  const auth = s?.keys?.auth;
  const size = (v: unknown) => (typeof v === "string" ? Buffer.from(v, "base64url").length : 0);
  if (!isPushEndpoint(s?.endpoint) || size(p256dh) !== 65 || size(auth) !== 16) return bad();
  try {
    return NextResponse.json({ prefs: await saveSubscription({ endpoint: s.endpoint, p256dh, auth }) });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(request: Request) {
  const b = await request.json().catch(() => null);
  if (!isPushEndpoint(b?.endpoint)) return bad();
  try {
    const ok = await savePrefs(b.endpoint, b.prefs);
    return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(request: Request) {
  const b = await request.json().catch(() => null);
  if (!isPushEndpoint(b?.endpoint)) return bad();
  try {
    await removeSubscription(b.endpoint);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
