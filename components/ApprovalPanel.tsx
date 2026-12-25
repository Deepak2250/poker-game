"use client";

import React, { useEffect, useState } from "react";
import { JoinRequest, PokerRoom, RequestStatus } from "@/types/poker";
import { formatChips, getInitials } from "@/lib/format";
import { Button } from "./ui/Button";
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  EyeIcon,
  PlusIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "./Icons";

interface ApprovalPanelProps {
  isOpen: boolean;
  room: PokerRoom;
  requests: JoinRequest[];
  onClose: () => void;
  onDecide: (requestId: string, status: "approved" | "rejected") => void;
  onSimulateIncoming: () => void;
}

export function ApprovalPanel({
  isOpen,
  room,
  requests,
  onClose,
  onDecide,
  onSimulateIncoming,
}: ApprovalPanelProps) {
  const [filter, setFilter] = useState<"all" | RequestStatus>("pending");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const approvedCount = requests.filter((r) => r.status === "approved").length;
  const rejectedCount = requests.filter((r) => r.status === "rejected").length;
  const visibleRequests =
    filter === "all" ? requests : requests.filter((r) => r.status === filter);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(room.inviteCode);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Room admission approvals"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-brass-border)] bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]">
              <ShieldCheckIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                Entry approvals
              </h2>
              <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                {room.playerCount}/{room.maxPlayers} seats occupied
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close approvals panel"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Invite share strip */}
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Room invite code
              </p>
              <p className="mt-0.5 font-mono text-base font-semibold tracking-wider text-[var(--accent-brass)]">
                {room.inviteCode}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleCopyInvite}>
                {copied ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5 text-[var(--status-success-text)]" />
                    Copied
                  </>
                ) : (
                  <>
                    <CopyIcon className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onSimulateIncoming}
                title="Add a mock join request"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Demo
              </Button>
            </div>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 border-b border-[var(--border-subtle)] px-5 py-2.5">
          {(
            [
              { id: "pending", label: `Pending (${pendingCount})` },
              { id: "approved", label: `Approved (${approvedCount})` },
              { id: "rejected", label: `Rejected (${rejectedCount})` },
              { id: "all", label: `All (${requests.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                filter === tab.id
                  ? "bg-[var(--bg-overlay)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Request Cards */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {visibleRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-12 text-center">
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                No {filter === "all" ? "" : filter} requests
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Click &ldquo;Demo&rdquo; above to simulate a new join request.
              </p>
            </div>
          ) : (
            visibleRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-xs font-semibold text-white"
                      style={{ backgroundColor: req.avatarColor }}
                    >
                      {getInitials(req.playerName)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {req.playerName}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {req.handle} · {req.createdAt}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                      req.role === "player"
                        ? "border-[var(--accent-brass-border)] bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]"
                        : "border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]"
                    }`}
                  >
                    {req.role === "player" ? (
                      <UsersIcon className="h-3 w-3" />
                    ) : (
                      <EyeIcon className="h-3 w-3" />
                    )}
                    {req.role}
                  </span>
                </div>

                {req.requestedBuyIn && (
                  <p className="mt-3 text-xs text-[var(--text-secondary)]">
                    Buy-in request:{" "}
                    <span className="font-mono font-semibold text-[var(--accent-brass)] tabular-nums">
                      {formatChips(req.requestedBuyIn)} chips
                    </span>
                  </p>
                )}

                {req.note && (
                  <p className="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                    &ldquo;{req.note}&rdquo;
                  </p>
                )}

                <div className="mt-3.5 flex items-center gap-2">
                  {req.status === "pending" ? (
                    <>
                      <Button
                        variant="danger"
                        size="sm"
                        className="flex-1"
                        onClick={() => onDecide(req.id, "rejected")}
                      >
                        <CloseIcon className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                      <Button
                        variant="success"
                        size="sm"
                        className="flex-1"
                        onClick={() => onDecide(req.id, "approved")}
                      >
                        <CheckIcon className="h-3.5 w-3.5" />
                        Approve
                      </Button>
                    </>
                  ) : (
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                          req.status === "approved"
                            ? "border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]"
                            : "border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger-text)]"
                        }`}
                      >
                        {req.status}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onDecide(
                            req.id,
                            req.status === "approved" ? "rejected" : "approved"
                          )
                        }
                        className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        Mark as{" "}
                        {req.status === "approved" ? "rejected" : "approved"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
