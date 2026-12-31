"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/config/brand";
import { KoraLoading } from "@/components/KoraLoading";
import {
  AuditLogEntry,
  EscalationItem,
  OngoingResponsibility,
  ServiceRequest,
} from "@/types/domain";

export default function FounderConsolePage() {
  const router = useRouter();
  const [escalations, setEscalations] = useState<EscalationItem[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [responsibilities, setResponsibilities] = useState<OngoingResponsibility[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [quoteMap, setQuoteMap] = useState<Record<string, string>>({});
  const [outcomeMap, setOutcomeMap] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadFounderData() {
    const res = await fetch("/api/founder/escalations");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    if (res.status === 403) {
      setError("Founder access required. Sign in with the founder account to view this console.");
      setLoading(false);
      return;
    }
    const data = await res.json();
    setEscalations(data.escalations ?? []);
    setRequests(data.requests ?? []);
    setResponsibilities(data.responsibilities ?? []);
    setAuditLogs(data.auditLogs ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadFounderData();
  }, []);

  async function handleUpdateEscalation(
    id: string,
    status: "open" | "in_review" | "awaiting_customer" | "resolved"
  ) {
    await fetch("/api/founder/escalations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        status,
        customerReply: replyMap[id] || undefined,
        priceDisplay: quoteMap[id] || undefined,
        quotationStatus: quoteMap[id] ? "sent" : undefined,
        paymentStatus: status === "resolved" ? "paid" : undefined,
        finalOutcomeSummary: outcomeMap[id] || undefined,
      }),
    });
    setReplyMap((prev) => ({ ...prev, [id]: "" }));
    setQuoteMap((prev) => ({ ...prev, [id]: "" }));
    setOutcomeMap((prev) => ({ ...prev, [id]: "" }));
    await loadFounderData();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl p-8">
        <KoraLoading lines={["Loading escalations & active service queue..."]} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl p-10">
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
        </div>
        <Link href="/app" className="mt-4 inline-block text-sm font-medium text-[#1B4332] underline">
          Return to Customer Workspace
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4]">
      <header className="border-b border-[#141413]/10 bg-[#F8F7F4]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 text-base font-semibold tracking-tight text-[#141413]"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-sm bg-[#1B4332] font-mono text-xs text-[#F8F7F4]">
                {BRAND.monogram}
              </span>
              {BRAND.companyName}
            </Link>
            <span className="rounded-sm bg-[#141413] px-2 py-0.5 font-mono text-[11px] uppercase text-[#F8F7F4]">
              Founder Console
            </span>
          </div>
          <Link href="/app" className="text-sm font-medium text-[#57554E] hover:text-[#141413]">
            Customer View
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8">
        <section className="grid gap-px overflow-hidden rounded-lg border border-[#141413]/12 bg-[#141413]/10 sm:grid-cols-4">
          <div className="bg-white p-5">
            <p className="font-mono text-[11px] uppercase text-[#57554E]">Total Requests</p>
            <p className="mt-2 font-serif text-3xl text-[#141413]">{requests.length}</p>
          </div>
          <div className="bg-white p-5">
            <p className="font-mono text-[11px] uppercase text-[#57554E]">Open Escalations</p>
            <p className="mt-2 font-serif text-3xl text-[#9A3412]">
              {escalations.filter((e) => e.status !== "resolved").length}
            </p>
          </div>
          <div className="bg-white p-5">
            <p className="font-mono text-[11px] uppercase text-[#57554E]">Ongoing</p>
            <p className="mt-2 font-serif text-3xl text-[#141413]">{responsibilities.length}</p>
          </div>
          <div className="bg-white p-5">
            <p className="font-mono text-[11px] uppercase text-[#57554E]">Audit Events</p>
            <p className="mt-2 font-serif text-3xl text-[#141413]">{auditLogs.length}</p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-[#57554E]">
            Human-Assisted Escalation Inbox
          </h2>
          {escalations.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#141413]/20 bg-white/60 p-6 text-sm text-[#57554E]">
              No escalations in queue.
            </div>
          ) : (
            <div className="divide-y divide-[#141413]/10 rounded-lg border border-[#141413]/12 bg-white">
              {escalations.map((esc) => (
                <div key={esc.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs text-[#141413]">
                        REQ{" "}
                        <Link href={`/app/requests/${esc.requestId}`} className="underline">
                          {esc.requestId.slice(0, 8)}
                        </Link>{" "}
                        &middot; {esc.customerEmail ?? esc.customerId}
                      </p>
                      <p className="mt-1.5 text-sm text-[#57554E]">{esc.reason}</p>
                    </div>
                    <span className="rounded-sm border border-orange-200 bg-orange-50 px-2 py-0.5 font-mono text-[11px] uppercase text-orange-900">
                      {esc.status}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={quoteMap[esc.id] ?? ""}
                      onChange={(e) =>
                        setQuoteMap((prev) => ({ ...prev, [esc.id]: e.target.value }))
                      }
                      placeholder="Set quotation (e.g. $250 one-time)"
                      className="rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-1.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={outcomeMap[esc.id] ?? ""}
                      onChange={(e) =>
                        setOutcomeMap((prev) => ({ ...prev, [esc.id]: e.target.value }))
                      }
                      placeholder="Record final outcome (optional)"
                      className="rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-1.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={replyMap[esc.id] ?? ""}
                      onChange={(e) =>
                        setReplyMap((prev) => ({ ...prev, [esc.id]: e.target.value }))
                      }
                      placeholder="Send a founder update to the customer..."
                      className="flex-1 rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-1.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                    />
                    <button
                      onClick={() => handleUpdateEscalation(esc.id, "in_review")}
                      className="rounded-md border border-[#141413]/20 px-3 py-1.5 text-xs font-medium hover:bg-[#F1EFEA]"
                    >
                      In Review
                    </button>
                    <button
                      onClick={() => handleUpdateEscalation(esc.id, "resolved")}
                      className="rounded-md bg-[#1B4332] px-3 py-1.5 text-xs font-medium text-[#F8F7F4] hover:bg-[#143326]"
                    >
                      Resolve &amp; Send
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[#141413]/12 bg-white p-6">
          <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-[#57554E]">
            Immutable Audit Log
          </h2>
          {auditLogs.length === 0 ? (
            <p className="mt-3 text-sm text-[#57554E]">No audit events recorded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-[#141413]/10 text-[#57554E]">
                    <th className="py-2 pr-4">TIME</th>
                    <th className="py-2 pr-4">ACTION</th>
                    <th className="py-2 pr-4">ACTOR</th>
                    <th className="py-2">ENTITY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141413]/10">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-4 text-[#57554E]">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2 pr-4 font-medium text-[#141413]">{log.action}</td>
                      <td className="py-2 pr-4 text-[#57554E]">{log.actorRole}</td>
                      <td className="py-2 text-[#57554E]">
                        {log.entityType}:{log.entityId.slice(0, 8)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
