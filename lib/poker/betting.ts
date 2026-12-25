import type { PokerActionType, SeatPlayer } from "../../types/poker.ts";
import type { PublicHandState } from "./hand.ts";

export type BettingPlayerStatus = "active" | "folded" | "all-in";

export interface BettingPlayer {
  readonly id: string;
  readonly seatIndex: number;
  readonly stack: number;
  readonly streetContribution: number;
  readonly handContribution: number;
  readonly status: BettingPlayerStatus;
  /** Wager amount the player had matched/faced the last time they acted. */
  readonly actedAtWager: number | null;
}

export interface BettingState {
  readonly players: readonly BettingPlayer[];
  readonly pot: number;
  readonly currentBet: number;
  readonly bigBlind: number;
  readonly lastFullRaiseSize: number;
  readonly currentActorId: string | null;
  readonly roundComplete: boolean;
  readonly handComplete: boolean;
  readonly completionReason: "sole-survivor" | null;
  readonly startingChipTotal: number;
}

export interface BettingPlayerInput {
  readonly id: string;
  readonly seatIndex: number;
  readonly stack: number;
  readonly streetContribution?: number;
  readonly handContribution?: number;
  readonly status?: SeatPlayer["status"];
}

export interface BettingRoundOptions {
  readonly players: readonly BettingPlayerInput[];
  readonly bigBlind: number;
  readonly firstActorId: string;
  /** Existing pot for mock or restored round snapshots. Fresh hands use zero. */
  readonly pot?: number;
  readonly currentBet?: number;
}

export interface HandBettingOptions {
  readonly smallBlind: number;
  readonly bigBlind: number;
}

export interface BettingActionResult {
  readonly state: BettingState;
  readonly playerId: string;
  readonly action: PokerActionType;
  readonly paid: number;
  readonly wagerTo: number;
  readonly allInKind?: "call" | "bet" | "raise";
  readonly refund: number;
  readonly roundCompleted: boolean;
  readonly handCompleted: boolean;
}

const INACTIVE_STATUSES = new Set(["sitting-out", "disconnected"]);

function validChipAmount(amount: number, label: string): void {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer.`);
  }
}

/** Minimum total street contribution required for a full bet or raise. */
export function getMinimumRaiseTarget(
  currentBet: number,
  bigBlind: number,
  lastFullRaiseSize: number,
): number {
  return currentBet === 0 ? bigBlind : currentBet + lastFullRaiseSize;
}

function nextEligibleActor(
  players: readonly BettingPlayer[],
  afterSeatIndex: number,
  currentBet: number,
): string | null {
  const ordered = [...players].sort((left, right) => left.seatIndex - right.seatIndex);
  for (let offset = 1; offset <= ordered.length; offset += 1) {
    const seat = ordered.find((player) => player.seatIndex > afterSeatIndex) ?? ordered[0];
    const candidateIndex = (ordered.findIndex((player) => player === seat) + offset - 1) % ordered.length;
    const candidate = ordered[candidateIndex];
    if (
      candidate.status === "active" &&
      (candidate.actedAtWager === null || candidate.streetContribution < currentBet)
    ) {
      return candidate.id;
    }
  }
  return null;
}

function refundUncalledExcess(
  players: readonly BettingPlayer[],
  pot: number,
): { players: readonly BettingPlayer[]; pot: number; refund: number } {
  const ranked = [...players].sort(
    (left, right) => right.streetContribution - left.streetContribution,
  );
  const highest = ranked[0];
  const nextHighest = ranked[1]?.streetContribution ?? 0;
  if (!highest || highest.streetContribution <= nextHighest) {
    return { players, pot, refund: 0 };
  }

  const refund = highest.streetContribution - nextHighest;
  return {
    players: players.map((player) =>
      player.id === highest.id
        ? {
            ...player,
            stack: player.stack + refund,
            streetContribution: nextHighest,
            handContribution: player.handContribution - refund,
            status: player.status === "all-in" ? "active" : player.status,
          }
        : player,
    ),
    pot: pot - refund,
    refund,
  };
}

function completeRound(
  players: readonly BettingPlayer[],
  pot: number,
): { players: readonly BettingPlayer[]; pot: number; refund: number } {
  return refundUncalledExcess(players, pot);
}

function assertConserved(state: BettingState): void {
  const total = state.pot + state.players.reduce((sum, player) => sum + player.stack, 0);
  if (total !== state.startingChipTotal) {
    throw new Error(`Chip conservation failed: expected ${state.startingChipTotal}, got ${total}.`);
  }
}

/** Create a round from a table snapshot. This does not infer dealer or blind positions. */
export function createBettingRound(options: BettingRoundOptions): BettingState {
  validChipAmount(options.bigBlind, "Big blind");
  validChipAmount(options.pot ?? 0, "Pot");
  if (options.bigBlind === 0) throw new RangeError("Big blind must be greater than zero.");

  const ids = new Set<string>();
  const seats = new Set<number>();
  const players: BettingPlayer[] = options.players
    .filter((player) => !INACTIVE_STATUSES.has(player.status ?? "idle"))
    .map((player) => {
      validChipAmount(player.stack, `Stack for ${player.id}`);
      const streetContribution = player.streetContribution ?? 0;
      const handContribution = player.handContribution ?? streetContribution;
      validChipAmount(streetContribution, `Street contribution for ${player.id}`);
      validChipAmount(handContribution, `Hand contribution for ${player.id}`);
      if (handContribution < streetContribution) {
        throw new RangeError(
          `Hand contribution for ${player.id} cannot be less than its street contribution.`,
        );
      }
      if (!player.id.trim() || !Number.isInteger(player.seatIndex) || player.seatIndex < 0) {
        throw new RangeError("Betting players need a non-empty id and non-negative integer seat.");
      }
      if (ids.has(player.id) || seats.has(player.seatIndex)) {
        throw new RangeError("Betting player ids and seat indexes must be unique.");
      }
      ids.add(player.id);
      seats.add(player.seatIndex);
      const status: BettingPlayerStatus =
        player.status === "folded"
          ? "folded"
          : player.status === "all-in" || player.stack === 0
            ? "all-in"
            : "active";
      return {
        id: player.id,
        seatIndex: player.seatIndex,
        stack: player.stack,
        streetContribution,
        handContribution,
        status,
        actedAtWager: null,
      };
    });

  if (players.filter((player) => player.status !== "folded").length < 2) {
    throw new RangeError("A betting round requires at least two participating players.");
  }
  if (!ids.has(options.firstActorId) || players.find((player) => player.id === options.firstActorId)?.status !== "active") {
    throw new RangeError("The first actor must be an active seated player.");
  }

  const currentBet = options.currentBet ?? Math.max(0, ...players.map((player) => player.streetContribution));
  validChipAmount(currentBet, "Current bet");
  if (players.some((player) => player.streetContribution > currentBet)) {
    throw new RangeError("A street contribution cannot exceed the current bet.");
  }
  const pot = options.pot ?? players.reduce((sum, player) => sum + player.handContribution, 0);
  if (pot < Math.max(0, ...players.map((player) => player.handContribution))) {
    throw new RangeError("Pot cannot be smaller than an individual hand contribution.");
  }
  const state: BettingState = {
    players,
    pot,
    currentBet,
    bigBlind: options.bigBlind,
    lastFullRaiseSize: options.bigBlind,
    currentActorId: options.firstActorId,
    roundComplete: false,
    handComplete: false,
    completionReason: null,
    startingChipTotal: pot + players.reduce((sum, player) => sum + player.stack, 0),
  };
  assertConserved(state);
  return state;
}

/** Initialize pre-flop action and post blinds using positions selected by HandEngine. */
export function createPreFlopBettingRound(
  hand: PublicHandState,
  seatedPlayers: readonly BettingPlayerInput[],
  options: HandBettingOptions,
): BettingState {
  if (hand.phase !== "PRE_FLOP") throw new Error("Blinds can only be initialized for a pre-flop hand.");
  validChipAmount(options.smallBlind, "Small blind");
  validChipAmount(options.bigBlind, "Big blind");
  if (options.smallBlind <= 0 || options.bigBlind < options.smallBlind) {
    throw new RangeError("Blind amounts must be positive and big blind must be at least the small blind.");
  }

  const playerBySeat = new Map(seatedPlayers.map((player) => [player.seatIndex, player]));
  const participants = hand.players.map((position) => {
    const player = playerBySeat.get(position.seatIndex);
    if (!player || player.id !== position.playerId) {
      throw new Error(`Hand player ${position.playerId} is missing from the seated player inputs.`);
    }
    if (player.stack <= 0) {
      throw new Error(`HandEngine included zero-stack player ${player.id} in the hand.`);
    }
    // HandEngine has already decided who is eligible. Folded and all-in labels
    // from the previous hand must not carry into this fresh hand.
    return {
      ...player,
      status: "idle" as const,
      streetContribution: 0,
      handContribution: 0,
    };
  });
  const firstPosition = hand.players.find((position) => position.seatIndex === hand.preFlopFirstToActSeatIndex);
  if (!firstPosition) throw new Error("HandEngine pre-flop actor is not in the hand.");

  let state = createBettingRound({
    players: participants,
    bigBlind: options.bigBlind,
    firstActorId: firstPosition.playerId,
  });
  for (const [seatIndex, blind] of [
    [hand.smallBlindSeatIndex, options.smallBlind],
    [hand.bigBlindSeatIndex, options.bigBlind],
  ] as const) {
    const blindPlayer = state.players.find((player) => player.seatIndex === seatIndex);
    if (!blindPlayer) throw new Error(`Blind seat ${seatIndex} is not in the hand.`);
    const paid = Math.min(blindPlayer.stack, blind);
    const nextPlayers = state.players.map((player) =>
      player.id === blindPlayer.id
        ? {
            ...player,
            stack: player.stack - paid,
            streetContribution: paid,
            handContribution: paid,
            status: player.stack === paid ? "all-in" as const : player.status,
          }
        : player,
    );
    state = {
      ...state,
      players: nextPlayers,
      pot: state.pot + paid,
      currentBet: Math.max(state.currentBet, paid),
      startingChipTotal: state.startingChipTotal,
    };
  }
  // A short all-in big blind still leaves the full nominal blind to call.
  // Contributions and pot remain the chips actually posted above.
  state = { ...state, currentBet: options.bigBlind };
  if (state.players.find((player) => player.id === state.currentActorId)?.status !== "active") {
    const blockedActor = state.players.find((player) => player.id === state.currentActorId);
    if (blockedActor) {
      state = {
        ...state,
        currentActorId: nextEligibleActor(state.players, blockedActor.seatIndex, state.currentBet),
      };
    }
  }
  if (state.currentActorId === null) {
    const completed = completeRound(state.players, state.pot);
    state = {
      ...state,
      players: completed.players,
      pot: completed.pot,
      currentBet: Math.max(0, ...completed.players.map((player) => player.streetContribution)),
      roundComplete: true,
    };
  }
  assertConserved(state);
  return state;
}

/** Apply one legal action, returning a new state without mutating the input. */
export function applyBettingAction(
  state: BettingState,
  playerId: string,
  action: PokerActionType,
  raiseToAmount?: number,
): BettingActionResult {
  if (state.roundComplete || state.handComplete || state.currentActorId !== playerId) {
    throw new Error("Action is not available for this player or betting round.");
  }
  const actor = state.players.find((player) => player.id === playerId);
  if (!actor || actor.status !== "active") throw new Error("Only the active player may act.");

  const toCall = Math.max(0, state.currentBet - actor.streetContribution);
  let paid = 0;
  let wagerTo = actor.streetContribution;
  let lastFullRaiseSize = state.lastFullRaiseSize;
  let allInKind: BettingActionResult["allInKind"];
  let nextStatus: BettingPlayerStatus = actor.status;

  if (action === "fold") {
    nextStatus = "folded";
  } else if (action === "check") {
    if (toCall !== 0) throw new Error("Cannot check while facing a wager.");
  } else if (action === "call") {
    if (toCall === 0) throw new Error("There is no wager to call.");
    paid = Math.min(actor.stack, toCall);
    wagerTo += paid;
    if (paid === actor.stack) nextStatus = "all-in";
  } else if (action === "raise") {
    if (typeof raiseToAmount !== "number" || !Number.isSafeInteger(raiseToAmount)) {
      throw new RangeError("Raise target must be a safe integer.");
    }
    const target = raiseToAmount;
    if (
      actor.actedAtWager !== null &&
      state.currentBet - actor.actedAtWager < state.lastFullRaiseSize
    ) {
      throw new Error("Betting has not been reopened for this player.");
    }
    const minTarget = getMinimumRaiseTarget(
      state.currentBet,
      state.bigBlind,
      state.lastFullRaiseSize,
    );
    if (target < minTarget || target <= state.currentBet || target > actor.streetContribution + actor.stack) {
      throw new RangeError("Raise target is outside the legal raise range; use all-in for a short raise.");
    }
    paid = target - actor.streetContribution;
    wagerTo = target;
    lastFullRaiseSize = state.currentBet === 0 ? target : target - state.currentBet;
    if (paid === actor.stack) nextStatus = "all-in";
  } else {
    paid = actor.stack;
    wagerTo += paid;
    if (wagerTo <= state.currentBet) {
      allInKind = "call";
      nextStatus = "all-in";
    } else {
      if (
        actor.actedAtWager !== null &&
        state.currentBet - actor.actedAtWager < state.lastFullRaiseSize
      ) {
        throw new Error("Betting has not been reopened for this player.");
      }
      const raiseSize = state.currentBet === 0 ? wagerTo : wagerTo - state.currentBet;
      allInKind = state.currentBet === 0 ? "bet" : "raise";
      if (raiseSize >= (state.currentBet === 0 ? state.bigBlind : state.lastFullRaiseSize)) {
        lastFullRaiseSize = raiseSize;
      }
      nextStatus = "all-in";
    }
  }

  if (action !== "fold" && paid === actor.stack && actor.stack > 0) nextStatus = "all-in";
  const currentBet = Math.max(state.currentBet, wagerTo);
  const players = state.players.map((player) =>
    player.id === playerId
      ? {
          ...player,
          stack: player.stack - paid,
          streetContribution: wagerTo,
          handContribution: player.handContribution + paid,
          status: nextStatus,
          actedAtWager: action === "fold" ? player.actedAtWager : currentBet,
        }
      : player,
  );
  const activePlayers = players.filter((player) => player.status !== "folded");
  const handComplete = activePlayers.length === 1;
  const allActionablePlayersSettled = players
    .filter((player) => player.status === "active")
    .every((player) => player.actedAtWager !== null && player.streetContribution === currentBet);
  const roundComplete = handComplete || allActionablePlayersSettled;
  const nextActorId = roundComplete ? null : nextEligibleActor(players, actor.seatIndex, currentBet);
  if (!roundComplete && nextActorId === null) {
    throw new Error("Betting round has unsettled action but no eligible actor.");
  }

  let pot = state.pot + paid;
  let refund = 0;
  let finalPlayers: readonly BettingPlayer[] = players;
  if (roundComplete) {
    const completed = completeRound(players, pot);
    finalPlayers = completed.players;
    pot = completed.pot;
    refund = completed.refund;
  }

  const nextState: BettingState = {
    ...state,
    players: finalPlayers,
    pot,
    currentBet: roundComplete && refund > 0
      ? Math.max(0, ...finalPlayers.map((player) => player.streetContribution))
      : currentBet,
    lastFullRaiseSize,
    currentActorId: nextActorId,
    roundComplete,
    handComplete,
    completionReason: handComplete ? "sole-survivor" : null,
  };
  assertConserved(nextState);
  return {
    state: nextState,
    playerId,
    action,
    paid,
    wagerTo,
    allInKind,
    refund,
    roundCompleted: roundComplete,
    handCompleted: handComplete,
  };
}

/** Begin a later street only after the caller explicitly advances HandEngine. */
export function startNextBettingRound(
  state: BettingState,
  firstActorId: string,
): BettingState {
  if (!state.roundComplete || state.handComplete) {
    throw new Error("The current betting round must complete before starting another.");
  }
  const firstActor = state.players.find((player) => player.id === firstActorId);
  if (!firstActor || firstActor.status !== "active") {
    throw new Error("The next street actor must be an active player from the hand.");
  }
  const players = state.players.map((player) => ({
    ...player,
    streetContribution: 0,
    actedAtWager: null,
  }));
  const nextState: BettingState = {
    ...state,
    players,
    currentBet: 0,
    lastFullRaiseSize: state.bigBlind,
    currentActorId: firstActorId,
    roundComplete: false,
    handComplete: false,
    completionReason: null,
  };
  assertConserved(nextState);
  return nextState;
}
