"use client";

import React from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "success" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent-brass)] text-[#111316] font-semibold hover:bg-[var(--accent-brass-hover)] border border-transparent",
  secondary:
    "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-overlay)] font-medium",
  ghost:
    "bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-white/6 hover:text-[var(--text-primary)] font-medium",
  success:
    "bg-[var(--status-success)] text-white font-semibold hover:brightness-110 border border-transparent",
  danger:
    "bg-[var(--status-danger-soft)] text-[var(--status-danger-text)] border border-[var(--status-danger-border)] hover:bg-[var(--status-danger)] hover:text-white font-semibold",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-5 py-3 text-sm rounded-xl gap-2",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70 disabled:cursor-not-allowed disabled:opacity-45 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
}
