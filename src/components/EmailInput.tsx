"use client";

import { useMemo, useState } from "react";

const COMMON_DOMAINS = ["gmail.com", "outlook.com", "icloud.com", "yahoo.com"];

interface EmailInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
}

export function EmailInput({
  value,
  onChange,
  placeholder = "you@gmail.com",
  required = true,
  autoComplete = "email",
}: EmailInputProps) {
  const [focused, setFocused] = useState(false);

  const suggestions = useMemo(() => {
    const trimmed = value.trim();
    if (!trimmed) return [];

    const atIndex = trimmed.indexOf("@");
    const localPart = atIndex === -1 ? trimmed : trimmed.slice(0, atIndex);
    const typedDomain = atIndex === -1 ? "" : trimmed.slice(atIndex + 1).toLowerCase();

    if (!localPart) return [];

    const matches = COMMON_DOMAINS.filter((d) =>
      typedDomain ? d.startsWith(typedDomain) && d !== typedDomain : true
    );

    return matches.slice(0, 4).map((domain) => `${localPart}@${domain}`);
  }, [value]);

  const showDropdown = focused && suggestions.length > 0;

  return (
    <div className="relative mt-1.5">
      <input
        type="email"
        required={required}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          // Small delay so clicking a suggestion registers before closing
          setTimeout(() => setFocused(false), 140);
        }}
        placeholder={placeholder}
        className="w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm text-[#141413] focus:border-[#1B4332] focus:bg-white focus:outline-none"
      />

      {showDropdown && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-20 mt-1 overflow-hidden rounded-lg border border-[#E6E4DD] bg-white shadow-[0_8px_24px_rgba(17,17,16,0.08)]"
        >
          {suggestions.map((suggestion, idx) => (
            <button
              key={suggestion}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(suggestion);
                setFocused(false);
              }}
              className={`flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-[#F8F7F4] ${
                idx === 0 ? "font-medium text-[#141413]" : "text-[#57554E]"
              }`}
            >
              <span>{suggestion}</span>
              {idx === 0 && (
                <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-700">
                  Suggested
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
