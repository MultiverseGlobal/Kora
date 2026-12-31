"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MascotGuide } from "@/components/MascotGuide";
import { KoraLoading } from "@/components/KoraLoading";
import { LeadEnquiry, ServiceRequest } from "@/types/domain";

export default function DecisionsPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [enquiries, setEnquiries] = useState<LeadEnquiry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetch("/api/requests"), fetch("/api/enquiries")])
      .then(async ([reqRes, enqRes]) => {
        if (reqRes.status === 401) {
          router.push("/login");
          return;
        }
        const [reqData, enqData] = await Promise.all([
          reqRes.json(),
          enqRes.ok ? enqRes.json() : { enquiries: [] },
        ]);
        setRequests(reqData.requests ?? []);
        setEnquiries(enqData.enquiries ?? []);
        setLoading(false);
      });
  }, [router]);

  const pendingRequests = requests.filter((r) =>
    ["clarifying", "proposed"].includes(r.status)
  );
  const pendingEnquiries = enquiries.filter((e) => e.status === "pending_approval");
  const totalPending = pendingRequests.length + pendingEnquiries.length;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-10 sm:px-8">
      <MascotGuide
        state={totalPending > 0 ? "proposed" : "completed"}
        customLine={
          totalPending > 0
            ? `${totalPending} item(s) waiting for your approval or clarification before I proceed.`
            : "Nothing is blocked on your approval right now."
        }
        compact
      />

      <section>
        <h1 className="font-display text-2xl font-bold text-[#111110]">
          Decisions &amp; Approvals
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Everything waiting on your word—proposals, clarifications, and outbound reply drafts.
        </p>

        {loading ? (
          <div className="mt-6">
            <KoraLoading compact lines={["Checking what needs your word..."]} />
          </div>
        ) : totalPending === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#E6E4DD] bg-white p-8 text-center text-sm text-slate-500">
            No pending decisions.
          </div>
        ) : (
          <div className="mt-5 divide-y divide-[#E6E4DD] overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white">
            {pendingRequests.map((req) => (
              <Link
                key={req.id}
                href={`/app/requests/${req.id}`}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F9F8F5]"
              >
                <div>
                  <p className="text-sm font-semibold text-[#111110]">{req.title}</p>
                  <p className="mt-1 font-mono text-xs text-slate-500">
                    {req.status === "proposed"
                      ? "Proposal ready for approval"
                      : "Clarification needed"}
                  </p>
                </div>
                <span className="rounded-full bg-[#111110] px-3.5 py-1.5 text-xs font-semibold text-white">
                  Review &rarr;
                </span>
              </Link>
            ))}

            {pendingEnquiries.map((enq) => (
              <Link
                key={enq.id}
                href="/app/enquiries"
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F9F8F5]"
              >
                <div>
                  <p className="text-sm font-semibold text-[#111110]">
                    Reply to {enq.senderName} ({enq.priority} priority)
                  </p>
                  <p className="mt-1 font-mono text-xs text-slate-500">
                    Draft reply queued for approval
                  </p>
                </div>
                <span className="rounded-full bg-[#111110] px-3.5 py-1.5 text-xs font-semibold text-white">
                  Approve &rarr;
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
