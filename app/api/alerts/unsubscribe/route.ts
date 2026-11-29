import { deleteSubscription, getSubscription } from "@/lib/alerts";
import { originOf } from "@/lib/origin";
import type { NextRequest } from "next/server";

/**
 * POST from the unsubscribe page's button, or a mail client's one-click unsubscribe (RFC 8058),
 * which posts "List-Unsubscribe=One-Click" and expects a plain 200.
 */
export async function POST(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const sub = await getSubscription(q.get("id") ?? "", q.get("token") ?? "");
  if (sub) await deleteSubscription(sub);
  const body = await request.text().catch(() => "");
  if (body.includes("List-Unsubscribe=One-Click")) return new Response(sub ? "Unsubscribed" : "Not found", { status: sub ? 200 : 404 });
  const origin = originOf(request);
  return Response.redirect(sub ? `${origin}/alerts?status=unsubscribed&host=${encodeURIComponent(sub.host)}` : `${origin}/alerts?status=invalid`, 303);
}
