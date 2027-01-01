"use client";

import { useState } from "react";
import { CheckSquare, Square } from "lucide-react";

interface DeliverableRendererProps {
  body: string;
}

type Block =
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "checklist"; items: { id: string; text: string; checked: boolean }[] }
  | { type: "list"; items: string[] }
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string };

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[#111110]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded bg-[#F4F2EC] px-1.5 py-0.5 font-mono text-[12px] text-[#111110]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function parseMarkdownBlocks(body: string): Block[] {
  const lines = body.split(/\r?\n/);
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }

    // Markdown Table
    if (line.startsWith("|") && i + 1 < lines.length && /^\|[\s:-]+\|/.test(lines[i + 1].trim())) {
      const headers = line
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim());
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(
          lines[i]
            .trim()
            .split("|")
            .slice(1, -1)
            .map((c) => c.trim())
        );
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Checklist items (- [ ] or - [x])
    if (/^[-*]\s+\[[ xX]\]\s+/.test(line)) {
      const items: { id: string; text: string; checked: boolean }[] = [];
      while (i < lines.length && /^[-*]\s+\[[ xX]\]\s+/.test(lines[i].trim())) {
        const cur = lines[i].trim();
        const checked = /^[-*]\s+\[[xX]\]/.test(cur);
        const text = cur.replace(/^[-*]\s+\[[ xX]\]\s+/, "");
        items.push({ id: `chk-${i}`, text, checked });
        i += 1;
      }
      blocks.push({ type: "checklist", items });
      continue;
    }

    // Bullet / numbered list
    if (/^(?:[-*]|\d+\.)\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^(?:[-*]|\d+\.)\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^(?:[-*]|\d+\.)\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "list", items });
      continue;
    }

    // Subheading
    if (/^#{1,4}\s+/.test(line)) {
      blocks.push({ type: "heading", text: line.replace(/^#{1,4}\s+/, "") });
      i += 1;
      continue;
    }

    // Paragraph
    const paraLines: string[] = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("|") &&
      !/^(?:[-*]|\d+\.)\s+/.test(lines[i].trim()) &&
      !/^#{1,4}\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: "paragraph", text: paraLines.join(" ") });
  }

  return blocks;
}

export function DeliverableRenderer({ body }: DeliverableRendererProps) {
  const blocks = parseMarkdownBlocks(body);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});

  return (
    <div className="mt-2.5 space-y-3 text-sm leading-relaxed text-slate-700">
      {blocks.map((block, bIdx) => {
        if (block.type === "heading") {
          return (
            <h4 key={bIdx} className="pt-1 font-display text-sm font-semibold text-[#111110]">
              {renderInlineFormatting(block.text)}
            </h4>
          );
        }

        if (block.type === "table") {
          return (
            <div key={bIdx} className="overflow-x-auto rounded-xl border border-[#E6E4DD]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-[#F9F8F5] font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    {block.headers.map((h, hi) => (
                      <th key={hi} className="border-b border-[#E6E4DD] px-3.5 py-2.5 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E4DD] bg-white">
                  {block.rows.map((row, ri) => (
                    <tr key={ri} className="hover:bg-[#F9F8F5]/60">
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-3.5 py-2.5 text-slate-700">
                          {renderInlineFormatting(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === "checklist") {
          return (
            <ul key={bIdx} className="space-y-1.5">
              {block.items.map((item) => {
                const isChecked = checkedMap[item.id] ?? item.checked;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setCheckedMap((prev) => ({ ...prev, [item.id]: !isChecked }))
                      }
                      className="flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1 text-left transition-colors hover:bg-[#F9F8F5]"
                    >
                      {isChecked ? (
                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span className={isChecked ? "text-slate-400 line-through" : "text-slate-700"}>
                        {renderInlineFormatting(item.text)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          );
        }

        if (block.type === "list") {
          return (
            <ul key={bIdx} className="list-disc space-y-1.5 pl-5 text-slate-700">
              {block.items.map((item, li) => (
                <li key={li}>{renderInlineFormatting(item)}</li>
              ))}
            </ul>
          );
        }

        return <p key={bIdx}>{renderInlineFormatting(block.text)}</p>;
      })}
    </div>
  );
}
