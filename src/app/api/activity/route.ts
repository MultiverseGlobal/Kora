import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import {
  listRequestsForCustomer,
  listTimelineForCustomer,
} from "@/lib/store/repository";

export async function GET() {
  try {
    const user = await requireUser();
    const [events, requests] = await Promise.all([
      listTimelineForCustomer(user.id),
      listRequestsForCustomer(user.id),
    ]);
    const requestMap = Object.fromEntries(requests.map((r) => [r.id, r.title]));
    return NextResponse.json({ events, requestMap });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
