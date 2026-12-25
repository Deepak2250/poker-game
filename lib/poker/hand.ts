import type { Card, SeatPlayer } from "../../types/poker";
import {
  createDeck,
  dealCards,
  dealHoleCards,
  shuffleDeck,
  type RandomIndex,
} from "./deck.ts";

export const HAND_PHASES = [
  "WAITING",
  "INITIALIZATION",
  "BLINDS",
  "DEALING",
  "PRE_FLOP",
  "FLOP",
  "TURN",
  "RIVER",
  "SHOWDOWN",
  "PAYOUT",
  "HAND_COMPLETE",
] as const;

export type HandPhase = (typeof HAND_PHASES)[number];

type SeatedPlayer = Pick<SeatPlayer, "id" | "seatIndex" | "status" | "chips">;

export interface HandPlayerPosition {
  readonly playerId: string;
  readonly seatIndex: number;
  readonly isDealer: boolean;
  readonly isSmallBlind: boolean;
  readonly isBigBlind: boolean;
}

export interface HandInitializationOptions {
  previousDealerSeatIndex?: number;
  randomIndex?: RandomIndex;
}

interface InternalHandState {
  readonly phase: HandPhase;
  readonly phaseHistory: readonly HandPhase[];
  readonly players: readonly HandPlayerPosition[];
  readonly dealerSeatIndex: number;
  readonly smallBlindSeatIndex: number;
  readonly bigBlindSeatIndex: number;
  readonly preFlopFirstToActSeatIndex: number;
  readonly postFlopFirstToActSeatIndex: number;
  readonly privateCardsByPlayerId: ReadonlyMap<string, [Card, Card]>;
  readonly remainingDeck: readonly Card[];
  readonly burnedCards: readonly Card[];
  readonly communityCards: readonly Card[];
}

/** The only state shape intended for public table or transport data. */
export interface PublicHandState {
  readonly phase: HandPhase;
  readonly phaseHistory: readonly HandPhase[];
  readonly players: readonly HandPlayerPosition[];
  readonly dealerSeatIndex: number;
  readonly smallBlindSeatIndex: number;
  readonly bigBlindSeatIndex: number;
  readonly preFlopFirstToActSeatIndex: number;
  readonly postFlopFirstToActSeatIndex: number;
  readonly remainingDeckCount: number;
  readonly communityCards: readonly Card[];
}

const UNAVAILABLE_STATUSES = new Set(["sitting-out", "disconnected"]);

const NEXT_PHASE: Partial<Record<HandPhase, HandPhase>> = {
  PRE_FLOP: "FLOP",
  FLOP: "TURN",
  TURN: "RIVER",
  RIVER: "SHOWDOWN",
  SHOWDOWN: "PAYOUT",
  PAYOUT: "HAND_COMPLETE",
};

function getEligiblePlayers(players: readonly SeatedPlayer[]): SeatedPlayer[] {
  const availablePlayers = players
    .filter((player) => !UNAVAILABLE_STATUSES.has(player.status))
    .slice()
    .sort((left, right) => left.seatIndex - right.seatIndex);

  const seenIds = new Set<string>();
  const seenSeats = new Set<number>();
  for (const player of availablePlayers) {
    if (!player.id.trim()) {
      throw new RangeError("Eligible players must have a non-empty id.");
    }
    if (!Number.isInteger(player.seatIndex) || player.seatIndex < 0 || player.seatIndex > 9) {
      throw new RangeError("Eligible player seat indexes must be integers from 0 to 9.");
    }
    if (!Number.isFinite(player.chips) || player.chips < 0) {
      throw new RangeError("Eligible player chip stacks must be finite and non-negative.");
    }
    if (seenIds.has(player.id) || seenSeats.has(player.seatIndex)) {
      throw new RangeError("Eligible player ids and seat indexes must be unique.");
    }
    seenIds.add(player.id);
    seenSeats.add(player.seatIndex);
  }

  const eligiblePlayers = availablePlayers.filter((player) => player.chips > 0);
  if (eligiblePlayers.length < 2) {
    throw new RangeError(
      "At least two eligible seated players with chips are required.",
    );
  }

  return eligiblePlayers;
}

function nextClockwiseSeat(
  players: readonly SeatedPlayer[],
  currentSeatIndex: number,
): SeatedPlayer {
  const currentPosition = players.findIndex(
    (player) => player.seatIndex === currentSeatIndex,
  );
  if (currentPosition < 0) {
    throw new Error(`Seat ${currentSeatIndex} is not eligible for this hand.`);
  }

  return players[(currentPosition + 1) % players.length];
}

function getNextDealerSeatIndex(
  players: readonly SeatedPlayer[],
  previousDealerSeatIndex?: number,
): number {
  if (previousDealerSeatIndex === undefined) return players[0].seatIndex;
  if (
    !Number.isInteger(previousDealerSeatIndex) ||
    previousDealerSeatIndex < 0 ||
    previousDealerSeatIndex > 9
  ) {
    throw new RangeError("Previous dealer seat index must be an integer from 0 to 9.");
  }

  return (
    players.find((player) => player.seatIndex > previousDealerSeatIndex)?.seatIndex ??
    players[0].seatIndex
  );
}

function cloneCard(card: Card): Card {
  return { rank: card.rank, suit: card.suit };
}

function createPublicSnapshot(state: InternalHandState): PublicHandState {
  return {
    phase: state.phase,
    phaseHistory: [...state.phaseHistory],
    players: state.players.map((player) => ({ ...player })),
    dealerSeatIndex: state.dealerSeatIndex,
    smallBlindSeatIndex: state.smallBlindSeatIndex,
    bigBlindSeatIndex: state.bigBlindSeatIndex,
    preFlopFirstToActSeatIndex: state.preFlopFirstToActSeatIndex,
    postFlopFirstToActSeatIndex: state.postFlopFirstToActSeatIndex,
    remainingDeckCount: state.remainingDeck.length,
    communityCards: state.communityCards.map(cloneCard),
  };
}

function advanceInternalState(
  hand: InternalHandState,
  targetPhase: HandPhase,
): InternalHandState {
  const expectedPhase = NEXT_PHASE[hand.phase];
  if (targetPhase !== expectedPhase) {
    throw new Error(
      `Invalid hand phase transition from ${hand.phase} to ${targetPhase}.`,
    );
  }

  if (targetPhase !== "FLOP" && targetPhase !== "TURN" && targetPhase !== "RIVER") {
    return {
      ...hand,
      phase: targetPhase,
      phaseHistory: [...hand.phaseHistory, targetPhase],
    };
  }

  const communityCardCount = targetPhase === "FLOP" ? 3 : 1;
  const { dealtCards, remainingDeck } = dealCards(
    hand.remainingDeck,
    communityCardCount + 1,
  );
  const [burnCard, ...communityCards] = dealtCards;

  return {
    ...hand,
    phase: targetPhase,
    phaseHistory: [...hand.phaseHistory, targetPhase],
    remainingDeck,
    burnedCards: [...hand.burnedCards, burnCard],
    communityCards: [...hand.communityCards, ...communityCards],
  };
}

/**
 * Opaque hand session. Internal cards and the draw pile use runtime-private
 * storage and are never part of a serializable public game-state object.
 */
export class HandEngine {
  readonly #state: InternalHandState;

  private constructor(state: InternalHandState) {
    this.#state = state;
  }

  static initialize(
    seatedPlayers: readonly SeatedPlayer[],
    options: HandInitializationOptions = {},
  ): HandEngine {
    const eligiblePlayers = getEligiblePlayers(seatedPlayers);
    const dealerSeatIndex = getNextDealerSeatIndex(
      eligiblePlayers,
      options.previousDealerSeatIndex,
    );

    const smallBlindSeatIndex =
      eligiblePlayers.length === 2
        ? dealerSeatIndex
        : nextClockwiseSeat(eligiblePlayers, dealerSeatIndex).seatIndex;
    const bigBlindSeatIndex = nextClockwiseSeat(
      eligiblePlayers,
      smallBlindSeatIndex,
    ).seatIndex;
    const preFlopFirstToActSeatIndex =
      eligiblePlayers.length === 2
        ? dealerSeatIndex
        : nextClockwiseSeat(eligiblePlayers, bigBlindSeatIndex).seatIndex;
    const postFlopFirstToActSeatIndex = nextClockwiseSeat(
      eligiblePlayers,
      dealerSeatIndex,
    ).seatIndex;

    const deck = shuffleDeck(createDeck(), options.randomIndex);
    const { hands, remainingDeck } = dealHoleCards(deck, eligiblePlayers.length);
    const privateCardsByPlayerId = new Map<string, [Card, Card]>();
    eligiblePlayers.forEach((player, index) => {
      privateCardsByPlayerId.set(player.id, hands[index]);
    });

    const players = eligiblePlayers.map((player) => ({
      playerId: player.id,
      seatIndex: player.seatIndex,
      isDealer: player.seatIndex === dealerSeatIndex,
      isSmallBlind: player.seatIndex === smallBlindSeatIndex,
      isBigBlind: player.seatIndex === bigBlindSeatIndex,
    }));

    const state: InternalHandState = {
      phase: "PRE_FLOP",
      phaseHistory: [
        "WAITING",
        "INITIALIZATION",
        "BLINDS",
        "DEALING",
        "PRE_FLOP",
      ],
      players,
      dealerSeatIndex,
      smallBlindSeatIndex,
      bigBlindSeatIndex,
      preFlopFirstToActSeatIndex,
      postFlopFirstToActSeatIndex,
      privateCardsByPlayerId,
      remainingDeck,
      burnedCards: [],
      communityCards: [],
    };

    return new HandEngine(state);
  }

  getPublicState(): PublicHandState {
    return createPublicSnapshot(this.#state);
  }

  /** Return a copy for trusted engine/server use; not part of public state. */
  getPrivateCardsForPlayer(playerId: string): [Card, Card] | undefined {
    const cards = this.#state.privateCardsByPlayerId.get(playerId);
    return cards ? [cloneCard(cards[0]), cloneCard(cards[1])] : undefined;
  }

  advanceToPhase(targetPhase: HandPhase): HandEngine {
    return new HandEngine(advanceInternalState(this.#state, targetPhase));
  }
}

export function initializeHand(
  seatedPlayers: readonly SeatedPlayer[],
  options: HandInitializationOptions = {},
): HandEngine {
  return HandEngine.initialize(seatedPlayers, options);
}

/** Explicitly request one next phase; no betting round is completed for callers. */
export function advanceHandPhase(
  hand: HandEngine,
  targetPhase: HandPhase,
): HandEngine {
  return hand.advanceToPhase(targetPhase);
}

export function toPublicHandState(hand: HandEngine): PublicHandState {
  return hand.getPublicState();
}
