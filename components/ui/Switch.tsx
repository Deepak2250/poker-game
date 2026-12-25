"use client";

import React from "react";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  icon?: React.ReactNode;
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  icon,
}: SwitchProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-start gap-2.5 min-w-0">
        {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
          {description && (
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {description}
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70 ${
          checked
            ? "border-[var(--accent-brass)]/60 bg-[var(--accent-brass)]"
            : "border-[var(--border-subtle)] bg-[var(--bg-overlay)]"
        }`}
      >
        <span
          className={`block h-4 w-4 rounded-full bg-[var(--bg-canvas)] shadow transition-transform ${
            checked ? "translate-x-5.5" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}
