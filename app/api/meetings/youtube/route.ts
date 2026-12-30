import { NextResponse } from "next/server";

import { normalizeMeetingSlug } from "../../../lib/meetings";
import { getAuthenticatedContext } from "../../../lib/supabase/access";
import { canStreamToYoutube, normalizeStreamKey, startYoutubeLive, stopYoutubeLive } from "../../../lib/youtube-live";

const fail = (code: string, status: number) => NextResponse.json({ code }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const context = await getAuthenticatedContext();
  if (!context) return fail("auth", 401);
  if (!context.isAdmin && (context.profile?.approval_status !== "approved" || !context.profile.tenant_id)) return fail("forbidden", 403);
  const apiKey = process.env.DAILY_API_KEY;
  if (!apiKey) return fail("unavailable", 503);

  let body: { action?: unknown; streamKey?: unknown; participantsInformed?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return fail("invalid", 400);
  }
  if (body?.action !== "start" && body?.action !== "stop") return fail("invalid", 400);

  let tenantId = context.profile?.tenant_id || "";
  if (!tenantId) {
    const { data } = await context.supabase.rpc("get_prospector_daily_quota");
    tenantId = String((Array.isArray(data) ? data[0] : data)?.tenant_id || "");
  }
  if (!tenantId) return fail("forbidden", 403);
  const [{ data: tenant }, { data: membership }] = await Promise.all([
    context.supabase.from("tenants").select("slug").eq("id", tenantId).maybeSingle<{ slug: string }>(),
    context.supabase.from("tenant_members").select("role").eq("tenant_id", tenantId).eq("user_id", context.claims.sub).maybeSingle<{ role: string }>(),
  ]);
  const slug = normalizeMeetingSlug(String(tenant?.slug || tenantId));
  if (!canStreamToYoutube(slug, context.isAdmin, membership?.role)) return fail("forbidden", 403);

  const roomName = `prife-${slug}`;
  if (body.action === "stop") {
    const failure = await stopYoutubeLive(apiKey, roomName);
    return failure ? fail(failure, 502) : NextResponse.json({ ok: true });
  }

  const streamKey = normalizeStreamKey(body.streamKey);
  if (!streamKey) return fail("key", 400);
  if (body.participantsInformed !== true) return fail("consent", 400);
  const failure = await startYoutubeLive(apiKey, roomName, streamKey);
  return failure ? fail(failure, 502) : NextResponse.json({ ok: true });
}
