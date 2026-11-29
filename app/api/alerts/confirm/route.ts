import { confirmSubscription, getSubscription } from "@/lib/alerts";
import { originOf } from "@/lib/origin";
import type { NextRequest } from "next/server";

/** POST from the confirmation page's button. A POST, so email link scanners can't confirm on someone's behalf. */
export async function POST(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const sub = await getSubscription(q.get("id") ?? "", q.get("token") ?? "");
  const origin = originOf(request);
  if (!sub) return Response.redirect(`${origin}/alerts?status=invalid`, 303);
  await confirmSubscription(sub);
  return Response.redirect(`${origin}/alerts?status=confirmed&host=${encodeURIComponent(sub.host)}`, 303);
}
