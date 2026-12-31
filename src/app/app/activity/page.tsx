"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/config/brand";
import { KoraLoading } from "@/components/KoraLoading";
import { RequestTimelineEvent } from "@/types/domain";

export default function ActivityPage() {
  const router = useRouter();
  const [events, setEvents] = useState<RequestTimelineEvent[]>([]);
  const [requestMap, setRequestMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/activity")
      .then((res) => {
        if (res.status === 401) {
          router.push("/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setEvents(data.events ?? []);
          setRequestMap(data.requestMap ?? {});
        }
        setLoading(false);
      });
  }, [router]);

  return (
    <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
        <h1 className="font-display text-2xl font-bold text-slate-900">Activity History</h1>
        <p className="mt-1 text-sm text-slate-600">
          Chronological record of every request, approval, execution, and verification check.
        </p>

        {loading ? (
          <div className="mt-6">
            <KoraLoading compact lines={["Gathering your activity log..."]} />
          </div>
        ) : events.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No activity recorded yet.
          </div>
        ) : (
          <div className="mt-6 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {events.map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{ev.label}</p>
                  {ev.detail && <p className="mt-0.5 text-xs text-slate-600">{ev.detail}</p>}
                  <Link
                    href={`/app/requests/${ev.requestId}`}
                    className="mt-1 inline-block font-mono text-[11px] text-teal-700 hover:underline"
                  >
                    {requestMap[ev.requestId] ?? ev.requestId.slice(0, 8)}
                  </Link>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  {new Date(ev.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </main>
  );
}
