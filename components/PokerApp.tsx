"use client";

import React, { useState } from "react";
import {
  JoinRequest,
  PokerActionType,
  PokerRoom,
  RequestRole,
  RequestStatus,
  RoomSettings,
  SeatPlayer,
  ViewRole,
} from "@/types/poker";
import {
  ALTERNATE_BOARDS,
  AVATAR_PALETTE,
  INITIAL_JOIN_REQUESTS,
  INITIAL_ROOMS,
  MOCK_HERO_CARDS,
  MOCK_OPPONENT_HANDS,
  MOCK_USER,
  SIMULATED_APPLICANTS,
} from "@/data/mockData";
import {
  formatChips,
  formatTimeNow,
  getNextRoundStage,
  getSeatSlotMapping,
} from "@/lib/format";
import {
  applyBettingAction,
  createBettingRound,
  type BettingState,
} from "@/lib/poker/betting";
import { AppHeader } from "./AppHeader";
import { Lobby } from "./Lobby";
import { CreateRoomModal } from "./CreateRoomModal";
import { JoinRoomModal } from "./JoinRoomModal";
import { ApprovalPanel } from "./ApprovalPanel";
import { RoomSettingsModal } from "./RoomSettingsModal";
import { PokerTable } from "./PokerTable";

const FILL_NAMES = [
  "Aria Patel",
  "Caleb Wright",
  "Nora Lindqvist",
  "Mateo Silva",
  "Zoe Takahashi",
  "Felix Grant",
  "Sienna Ross",
  "Jonas Weber",
];

export function PokerApp() {
  const [profile] = useState(MOCK_USER);
  const [rooms, setRooms] = useState<PokerRoom[]>(INITIAL_ROOMS);
  const [bettingStates, setBettingStates] = useState<Record<string, BettingState>>({});
  const [requests, setRequests] = useState<JoinRequest[]>(INITIAL_JOIN_REQUESTS);

  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [viewRole, setViewRole] = useState<ViewRole>("owner");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [joinModalState, setJoinModalState] = useState<{
    open: boolean;
    code?: string;
    room?: PokerRoom;
  }>({ open: false });
  const [isApprovalsOpen, setIsApprovalsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [simIndex, setSimIndex] = useState(0);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? null;

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  const updateRoom = (
    roomId: string,
    updater: (room: PokerRoom) => PokerRoom
  ) => {
    setRooms((prev) => prev.map((r) => (r.id === roomId ? updater(r) : r)));
  };

  const handleCreateRoom = (
    settings: RoomSettings,
    inviteCode: string
  ): PokerRoom => {
    const heroSeat: SeatPlayer = {
      seatIndex: 0,
      id: profile.id,
      name: profile.name,
      avatarColor: profile.avatarColor,
      chips: settings.startingChips,
      currentBet: 0,
      status: "idle",
      isHero: true,
      isDealer: true,
      cards: MOCK_HERO_CARDS,
      cardsRevealed: true,
    };

    const newRoom: PokerRoom = {
      ...settings,
      id: `room-${Date.now()}`,
      inviteCode,
      hostName: profile.name,
      isOwner: true,
      status: "waiting",
      playerCount: 1,
      spectatorCount: 0,
      roundStage: "waiting",
      handNumber: 1,
      pot: 0,
      currentBet: 0,
      activeSeatIndex: 0,
      seats: [heroSeat],
      communityCards: [],
      actionLog: [
        {
          id: `log-${Date.now()}`,
          timestamp: "Just now",
          actor: profile.name,
          message: `created "${settings.name}" (${inviteCode})`,
          tone: "brass",
        },
      ],
    };

    setRooms((prev) => [newRoom, ...prev]);
    showToast(`Room "${settings.name}" created · Code ${inviteCode}`);
    return newRoom;
  };

  const handleEnterRoom = (room: PokerRoom, preferredRole?: RequestRole) => {
    setActiveRoomId(room.id);
    if (preferredRole === "spectator") {
      setViewRole("spectator");
    } else if (room.isOwner) {
      setViewRole("owner");
    } else if (room.playerCount >= room.maxPlayers && room.allowSpectators) {
      setViewRole("spectator");
    } else {
      setViewRole("player");
    }
  };

  const handleSubmitJoinRequest = (payload: {
    room: PokerRoom;
    role: RequestRole;
    requestedBuyIn?: number;
    note: string;
    status: RequestStatus;
  }) => {
    const newReq: JoinRequest = {
      id: `req-${Date.now()}`,
      roomId: payload.room.id,
      roomName: payload.room.name,
      playerName: profile.name,
      handle: profile.handle,
      avatarColor: profile.avatarColor,
      role: payload.role,
      requestedBuyIn: payload.requestedBuyIn,
      note: payload.note || undefined,
      status: payload.status,
      createdAt: formatTimeNow(),
      isOwnRequest: true,
    };

    setRequests((prev) => [newReq, ...prev]);
    showToast(
      payload.status === "approved"
        ? `Joined ${payload.room.name} (${payload.role})`
        : `Join request sent to ${payload.room.hostName}`
    );
  };

  const handleDecideRequest = (
    requestId: string,
    decision: "approved" | "rejected"
  ) => {
    const targetReq = requests.find((r) => r.id === requestId);
    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: decision } : r))
    );

    if (!targetReq) return;

    if (decision === "approved") {
      updateRoom(targetReq.roomId, (room) => {
        if (targetReq.role === "spectator") {
          return {
            ...room,
            spectatorCount: room.spectatorCount + 1,
            actionLog: [
              ...room.actionLog,
              {
                id: `log-${Date.now()}`,
                timestamp: "Just now",
                actor: "Host",
                message: `approved ${targetReq.playerName} as spectator`,
                tone: "emerald",
              },
            ],
          };
        }

        const alreadySeated = room.seats.some(
          (s) => s.name === targetReq.playerName
        );
        if (alreadySeated) return room;

        const slots = getSeatSlotMapping(room.maxPlayers);
        const openSlot = slots.find(
          (idx) => !room.seats.some((s) => s.seatIndex === idx)
        );
        if (openSlot === undefined) return room;

        const newSeat: SeatPlayer = {
          seatIndex: openSlot,
          id: `approved-${Date.now()}`,
          name: targetReq.playerName,
          avatarColor: targetReq.avatarColor,
          chips: targetReq.requestedBuyIn ?? room.startingChips,
          currentBet: 0,
          status: "idle",
          cards: MOCK_OPPONENT_HANDS[openSlot % MOCK_OPPONENT_HANDS.length],
        };

        const nextSeats = [...room.seats, newSeat];
        return {
          ...room,
          seats: nextSeats,
          playerCount: nextSeats.length,
          status: nextSeats.length >= room.maxPlayers ? "full" : room.status,
          actionLog: [
            ...room.actionLog,
            {
              id: `log-${Date.now()}`,
              timestamp: "Just now",
              actor: "Host",
              message: `seated ${targetReq.playerName} at Seat ${openSlot + 1}`,
              tone: "emerald",
            },
          ],
        };
      });
      showToast(`Approved ${targetReq.playerName} (${targetReq.role})`);
    } else {
      showToast(`Rejected ${targetReq.playerName}'s request`);
    }
  };

  const handleSimulateIncomingRequest = () => {
    if (!activeRoom) return;
    const sample = SIMULATED_APPLICANTS[simIndex % SIMULATED_APPLICANTS.length];
    setSimIndex((i) => i + 1);

    const newReq: JoinRequest = {
      id: `req-sim-${Date.now()}`,
      roomId: activeRoom.id,
      roomName: activeRoom.name,
      playerName: sample.name,
      handle: sample.handle,
      avatarColor: sample.avatarColor,
      role:
        sample.role === "player" && activeRoom.playerCount >= activeRoom.maxPlayers
          ? "spectator"
          : sample.role,
      requestedBuyIn:
        sample.role === "player" ? activeRoom.minBuyIn : undefined,
      note: sample.note,
      status: "pending",
      createdAt: "Just now",
    };

    setRequests((prev) => [newReq, ...prev]);
    showToast(`New ${newReq.role} request from ${sample.name}`);
  };

  const findNextActiveSeat = (
    seats: SeatPlayer[],
    currentSeatIndex: number | null
  ): number | null => {
    const eligible = seats
      .filter((s) => s.status !== "folded" && s.status !== "sitting-out")
      .sort((a, b) => a.seatIndex - b.seatIndex);
    if (eligible.length === 0) return seats[0]?.seatIndex ?? null;
    if (currentSeatIndex === null) return eligible[0].seatIndex;
    const pos = eligible.findIndex((s) => s.seatIndex > currentSeatIndex);
    return pos === -1 ? eligible[0].seatIndex : eligible[pos].seatIndex;
  };

  const handlePlayerAction = (
    action: PokerActionType,
    raiseToAmount?: number
  ) => {
    if (!activeRoom) return;
    const bettingState = bettingStates[activeRoom.id];
    const actorId = bettingState
      ? bettingState.currentActorId
      : activeRoom.seats.find((seat) => seat.seatIndex === activeRoom.activeSeatIndex)?.id;
    if (!actorId) {
      if (bettingState?.roundComplete) showToast("The betting round is complete.");
      return;
    }

    try {
      // Seeded room snapshots omit earlier actions and raise-right history.
      // This is a local demo continuation, not an authoritative mid-hand state.
      const currentState = bettingState ?? createBettingRound({
        players: activeRoom.seats.map((seat) => ({
          id: seat.id,
          seatIndex: seat.seatIndex,
          stack: seat.chips,
          streetContribution: seat.currentBet,
          handContribution: seat.currentBet,
          status: seat.status,
        })),
        bigBlind: activeRoom.bigBlind,
        firstActorId: actorId,
        pot: activeRoom.pot,
        currentBet: activeRoom.currentBet,
      });
      const result = applyBettingAction(currentState, actorId, action, raiseToAmount);
      const actor = activeRoom.seats.find((seat) => seat.id === actorId);
      if (!actor) return;
      const actionWord = action === "all-in"
        ? `went all-in to ${formatChips(result.wagerTo)}`
        : action === "raise"
          ? `raised to ${formatChips(result.wagerTo)}`
          : action === "call"
            ? `called ${formatChips(result.paid)}`
            : action === "check"
              ? "checked"
              : "folded";
      const logTone: "default" | "brass" | "emerald" | "crimson" | "muted" =
        action === "fold" ? "muted" : action === "raise" ? "brass" : action === "all-in" ? "crimson" : "emerald";

      if (!bettingState) {
        showToast("Mock snapshot: earlier actions and raise rights are unknown.");
      }

      setBettingStates((previous) => ({ ...previous, [activeRoom.id]: result.state }));
      updateRoom(activeRoom.id, (room) => ({
        ...room,
        status: room.status === "waiting" ? "live" : room.status,
        roundStage: room.roundStage === "waiting" ? "preflop" : room.roundStage,
        pot: result.state.pot,
        currentBet: result.state.currentBet,
        seats: room.seats.map((seat) => {
          const nextPlayer = result.state.players.find((player) => player.id === seat.id);
          if (!nextPlayer) return seat;
          const isActor = seat.id === actorId;
          const status: SeatPlayer["status"] = nextPlayer.status === "folded"
            ? "folded"
            : nextPlayer.status === "all-in"
              ? "all-in"
              : isActor && action === "check"
                ? "checked"
                : isActor && action === "call"
                  ? "called"
                  : isActor && (action === "raise" || action === "all-in")
                    ? "raised"
                    : seat.status === "all-in"
                      ? "idle"
                      : seat.status;
          return {
            ...seat,
            chips: nextPlayer.stack,
            currentBet: nextPlayer.streetContribution,
            status,
            lastActionLabel: isActor
              ? action === "fold"
                ? "Fold"
                : action === "check"
                  ? "Check"
                  : action === "call"
                    ? `Call ${formatChips(nextPlayer.streetContribution)}`
                    : nextPlayer.status === "all-in"
                      ? "All-In"
                      : `${action === "raise" ? "Raise" : "All-In"} ${formatChips(nextPlayer.streetContribution)}`
              : seat.lastActionLabel,
          };
        }),
        activeSeatIndex: result.state.currentActorId === null
          ? null
          : result.state.players.find((player) => player.id === result.state.currentActorId)?.seatIndex ?? null,
        actionLog: [
          ...room.actionLog,
          ...(!bettingState
            ? [{
                id: `log-mock-history-${Date.now()}`,
                timestamp: "Just now",
                actor: "Table",
                message: "Local mock snapshot started; prior action and raise-right history is unavailable.",
                tone: "muted" as const,
              }]
            : []),
          {
            id: `log-${Date.now()}`,
            timestamp: "Just now",
            actor: actor.isHero ? "You" : actor.name,
            message: actionWord,
            tone: logTone,
          },
          ...(result.refund > 0
            ? [{
                id: `log-refund-${Date.now()}`,
                timestamp: "Just now",
                actor: "Table",
                message: `returned ${formatChips(result.refund)} unmatched chips`,
                tone: "muted" as const,
              }]
            : []),
        ],
      }));
    } catch (error) {
      showToast(error instanceof Error ? error.message : "That action is not legal now.");
    }
  };

  const handleAdvanceTurn = () => {
    if (!activeRoom) return;
    const bettingState = bettingStates[activeRoom.id];
    if (bettingState) {
      updateRoom(activeRoom.id, (room) => ({
        ...room,
        activeSeatIndex: bettingState.currentActorId === null
          ? null
          : bettingState.players.find((player) => player.id === bettingState.currentActorId)?.seatIndex ?? null,
      }));
      return;
    }
    updateRoom(activeRoom.id, (room) => ({
      ...room,
      activeSeatIndex: findNextActiveSeat(room.seats, room.activeSeatIndex),
    }));
  };

  const handleAdvanceRound = () => {
    if (!activeRoom) return;
    const bettingState = bettingStates[activeRoom.id];
    if (bettingState && !bettingState.roundComplete) {
      showToast("Finish the betting round before advancing the street.");
      return;
    }
    if (bettingState?.handComplete) {
      showToast("This hand is complete.");
      return;
    }
    if (bettingState) {
      setBettingStates((previous) => {
        const next = { ...previous };
        delete next[activeRoom.id];
        return next;
      });
    }
    updateRoom(activeRoom.id, (room) => {
      const nextStage = getNextRoundStage(room.roundStage);
      const board = ALTERNATE_BOARDS[room.handNumber % ALTERNATE_BOARDS.length];

      if (nextStage === "preflop") {
        // Start a brand-new mock hand
        const nextHandNumber = room.handNumber + 1;
        const resetSeats = room.seats.map((s) => ({
          ...s,
          currentBet: s.isSmallBlind
            ? room.smallBlind
            : s.isBigBlind
              ? room.bigBlind
              : 0,
          status: s.status === "sitting-out" ? ("sitting-out" as const) : ("idle" as const),
          lastActionLabel: undefined,
        }));
        return {
          ...room,
          status: "live",
          roundStage: "preflop",
          handNumber: nextHandNumber,
          pot: room.smallBlind + room.bigBlind,
          currentBet: room.bigBlind,
          communityCards: [],
          seats: resetSeats,
          activeSeatIndex: resetSeats[0]?.seatIndex ?? 0,
          actionLog: [
            ...room.actionLog,
            {
              id: `log-${Date.now()}`,
              timestamp: "Just now",
              actor: "Dealer",
              message: `Hand #${nextHandNumber} dealt · Blinds ${room.smallBlind}/${room.bigBlind}`,
              tone: "brass",
            },
          ],
        };
      }

      const nextCommunity =
        nextStage === "flop"
          ? board.slice(0, 3)
          : nextStage === "turn"
            ? board.slice(0, 4)
            : board.slice(0, 5);

      return {
        ...room,
        status: "live",
        roundStage: nextStage,
        currentBet: nextStage === "showdown" ? room.currentBet : 0,
        communityCards: nextCommunity,
        seats:
          nextStage === "showdown"
            ? room.seats
            : room.seats.map((s) => ({
                ...s,
                currentBet: 0,
                status:
                  s.status === "folded" ||
                  s.status === "all-in" ||
                  s.status === "sitting-out"
                    ? s.status
                    : "idle",
                lastActionLabel:
                  s.status === "folded" || s.status === "all-in"
                    ? s.lastActionLabel
                    : undefined,
              })),
        actionLog: [
          ...room.actionLog,
          {
            id: `log-${Date.now()}`,
            timestamp: "Just now",
            actor: "Dealer",
            message:
              nextStage === "showdown"
                ? `Showdown · Pot of ${formatChips(room.pot)}`
                : `Advanced to ${nextStage.toUpperCase()}`,
            tone: "brass",
          },
        ],
      };
    });
  };

  const handleFillEmptySeat = (seatIndex: number) => {
    if (!activeRoom) return;
    if (activeRoom.seats.some((s) => s.seatIndex === seatIndex)) return;

    const name =
      FILL_NAMES[
        (activeRoom.seats.length + seatIndex) % FILL_NAMES.length
      ];
    const newSeat: SeatPlayer = {
      seatIndex,
      id: `mock-${Date.now()}`,
      name,
      avatarColor:
        AVATAR_PALETTE[(activeRoom.seats.length + seatIndex) % AVATAR_PALETTE.length],
      chips: activeRoom.startingChips,
      currentBet: 0,
      status: "idle",
      cards: MOCK_OPPONENT_HANDS[seatIndex % MOCK_OPPONENT_HANDS.length],
    };

    updateRoom(activeRoom.id, (room) => {
      const nextSeats = [...room.seats, newSeat];
      return {
        ...room,
        seats: nextSeats,
        playerCount: nextSeats.length,
        status: nextSeats.length >= room.maxPlayers ? "full" : room.status,
        actionLog: [
          ...room.actionLog,
          {
            id: `log-${Date.now()}`,
            timestamp: "Just now",
            actor: "Table",
            message: `${name} took Seat ${seatIndex + 1} (mock player)`,
            tone: "muted",
          },
        ],
      };
    });
    showToast(`${name} joined Seat ${seatIndex + 1}`);
  };

  const handleSaveRoomSettings = (
    updates: Partial<RoomSettings> & {
      inviteCode: string;
      status: PokerRoom["status"];
    }
  ) => {
    if (!activeRoom) return;
    updateRoom(activeRoom.id, (room) => ({
      ...room,
      ...updates,
      actionLog: [
        ...room.actionLog,
        {
          id: `log-${Date.now()}`,
          timestamp: "Just now",
          actor: "Host",
          message: "updated room settings",
          tone: "muted",
        },
      ],
    }));
    showToast("Room settings updated");
  };

  const ownerPendingCount = requests.filter(
    (r) =>
      r.status === "pending" &&
      rooms.some((room) => room.id === r.roomId && room.isOwner)
  ).length;

  const activeRoomRequests = activeRoom
    ? requests.filter((r) => r.roomId === activeRoom.id)
    : [];

  const activeRoomPendingCount = activeRoomRequests.filter(
    (r) => r.status === "pending"
  ).length;

  const ownRequests = requests.filter((r) => r.isOwnRequest);

  const modalOpen =
    isCreateOpen ||
    joinModalState.open ||
    isApprovalsOpen ||
    isSettingsOpen;

  return (
    <div className="flex min-h-dvh flex-col">
      {!activeRoom && (
        <AppHeader
          profile={profile}
          onLogoClick={() => setActiveRoomId(null)}
        />
      )}

      {activeRoom ? (
        <PokerTable
          room={activeRoom}
          viewRole={viewRole}
          pendingRequestsCount={activeRoomPendingCount}
          lastFullRaiseSize={bettingStates[activeRoom.id]?.lastFullRaiseSize ?? activeRoom.bigBlind}
          disableShortcuts={modalOpen}
          onChangeViewRole={setViewRole}
          onAction={handlePlayerAction}
          onAdvanceTurn={handleAdvanceTurn}
          onAdvanceRound={handleAdvanceRound}
          onSelectActiveSeat={(seatIndex) => {
            const bettingState = bettingStates[activeRoom.id];
            if (bettingState) {
              updateRoom(activeRoom.id, (room) => ({
                ...room,
                activeSeatIndex: bettingState.currentActorId === null
                  ? null
                  : bettingState.players.find(
                      (player) => player.id === bettingState.currentActorId,
                    )?.seatIndex ?? null,
              }));
              return;
            }
            updateRoom(activeRoom.id, (room) => ({ ...room, activeSeatIndex: seatIndex }));
          }}
          onFillEmptySeat={handleFillEmptySeat}
          onOpenApprovals={() => setIsApprovalsOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onLeaveRoom={() => {
            setActiveRoomId(null);
            setIsApprovalsOpen(false);
            setIsSettingsOpen(false);
            showToast("Returned to private lobby");
          }}
        />
      ) : (
        <Lobby
          rooms={rooms}
          ownRequests={ownRequests}
          pendingOwnerApprovalsCount={ownerPendingCount}
          onOpenCreateRoom={() => setIsCreateOpen(true)}
          onOpenJoinModal={(code, room) =>
            setJoinModalState({ open: true, code, room })
          }
          onEnterRoom={(room) => handleEnterRoom(room)}
        />
      )}

      {/* Modals & Drawers */}
      <CreateRoomModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreateRoom={handleCreateRoom}
        onEnterCreatedRoom={(room) => handleEnterRoom(room)}
      />

      {joinModalState.open && (
        <JoinRoomModal
          key={`${joinModalState.room?.id ?? "custom"}-${joinModalState.code ?? ""}`}
          isOpen={joinModalState.open}
          rooms={rooms}
          initialCode={joinModalState.code}
          initialRoom={joinModalState.room}
          userBalance={profile.chipBalance}
          onClose={() => setJoinModalState({ open: false })}
          onSubmitRequest={handleSubmitJoinRequest}
          onEnterRoom={(room, role) => handleEnterRoom(room, role)}
        />
      )}

      {activeRoom && (
        <>
          <ApprovalPanel
            isOpen={isApprovalsOpen}
            room={activeRoom}
            requests={activeRoomRequests}
            onClose={() => setIsApprovalsOpen(false)}
            onDecide={handleDecideRequest}
            onSimulateIncoming={handleSimulateIncomingRequest}
          />
          {isSettingsOpen && (
            <RoomSettingsModal
              key={`${activeRoom.id}-${activeRoom.inviteCode}`}
              isOpen={isSettingsOpen}
              room={activeRoom}
              onClose={() => setIsSettingsOpen(false)}
              onSave={handleSaveRoomSettings}
            />
          )}
        </>
      )}

      {/* Top-right Toast (never obstructs bottom betting controls) */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-up fixed top-16 right-4 z-[60] max-w-sm rounded-xl border border-[var(--accent-brass-border)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] shadow-[0_12px_28px_rgba(0,0,0,0.55)]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
