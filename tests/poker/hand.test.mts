import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceHandPhase,
  initializeHand,
  toPublicHandState,
  type HandPhase,
} from "../../lib/poker/hand.ts";
import type { SeatPlayer } from "../../types/poker.ts";

function player(
  seatIndex: number,
  status: SeatPlayer["status"] = "idle",
  chips = 100,
): SeatPlayer {
  return {
    id: `player-${seatIndex}`,
    name: `Player ${seatIndex}`,
    seatIndex,
    avatarColor: "#445566",
    chips,
    currentBet: 0,
    status,
  };
}

const fixedRandomIndex = (upperExclusive: number) =>
  Math.floor(upperExclusive * 0.41);
const cardKey = (card: { rank: string; suit: string }) =>
  `${card.rank}-${card.suit}`;

function advanceToRiver(hand: ReturnType<typeof initializeHand>) {
  const flop = advanceHandPhase(hand, "FLOP");
  const turn = advanceHandPhase(flop, "TURN");
  return advanceHandPhase(turn, "RIVER");
}

function completeHand(hand: ReturnType<typeof initializeHand>) {
  let currentHand = hand;
  const phases: HandPhase[] = [
    "FLOP",
    "TURN",
    "RIVER",
    "SHOWDOWN",
    "PAYOUT",
    "HAND_COMPLETE",
  ];

  for (const phase of phases) {
    currentHand = advanceHandPhase(currentHand, phase);
  }

  return currentHand;
}

test("initializes a hand with two players and records setup phases", () => {
  const hand = initializeHand([player(2), player(7)], {
    randomIndex: fixedRandomIndex,
  });
  const state = hand.getPublicState();

  assert.equal(state.phase, "PRE_FLOP");
  assert.deepEqual(state.phaseHistory, [
    "WAITING",
    "INITIALIZATION",
    "BLINDS",
    "DEALING",
    "PRE_FLOP",
  ]);
  assert.equal(state.players.length, 2);
  assert.equal(hand.getPrivateCardsForPlayer("player-2")?.length, 2);
  assert.equal(state.remainingDeckCount, 48);
});

test("rejects a hand with fewer than two eligible players", () => {
  assert.throws(() => initializeHand([player(0)]), RangeError);
  assert.throws(
    () =>
      initializeHand([
        player(0, "sitting-out"),
        player(1, "disconnected"),
      ]),
    RangeError,
  );
});

test("excludes zero-stack players and requires two players with chips", () => {
  const hand = initializeHand(
    [player(0), player(1, "idle", 0), player(2)],
    { randomIndex: fixedRandomIndex },
  );

  assert.deepEqual(
    hand.getPublicState().players.map((seat) => seat.playerId),
    ["player-0", "player-2"],
  );
  assert.equal(hand.getPrivateCardsForPlayer("player-1"), undefined);
  assert.throws(
    () => initializeHand([player(0), player(1, "idle", 0)]),
    RangeError,
  );
});

test("rotates the dealer clockwise and wraps after the last occupied seat", () => {
  const players = [player(0), player(3), player(7)];

  assert.equal(
    initializeHand(players, {
      previousDealerSeatIndex: 0,
      randomIndex: fixedRandomIndex,
    }).getPublicState().dealerSeatIndex,
    3,
  );
  assert.equal(
    initializeHand(players, {
      previousDealerSeatIndex: 7,
      randomIndex: fixedRandomIndex,
    }).getPublicState().dealerSeatIndex,
    0,
  );
});

test("assigns blinds and action order for three or more players", () => {
  const state = initializeHand(
    [player(0), player(2), player(4), player(6)],
    { randomIndex: fixedRandomIndex },
  ).getPublicState();

  assert.equal(state.dealerSeatIndex, 0);
  assert.equal(state.smallBlindSeatIndex, 2);
  assert.equal(state.bigBlindSeatIndex, 4);
  assert.equal(state.preFlopFirstToActSeatIndex, 6);
  assert.equal(state.postFlopFirstToActSeatIndex, 2);
  assert.deepEqual(
    state.players.filter((seat) => seat.isSmallBlind).map((seat) => seat.seatIndex),
    [2],
  );
  assert.deepEqual(
    state.players.filter((seat) => seat.isBigBlind).map((seat) => seat.seatIndex),
    [4],
  );
});

test("heads-up dealer is small blind and acts first pre-flop, last post-flop", () => {
  const state = initializeHand([player(2), player(7)], {
    randomIndex: fixedRandomIndex,
  }).getPublicState();

  assert.equal(state.dealerSeatIndex, 2);
  assert.equal(state.smallBlindSeatIndex, 2);
  assert.equal(state.bigBlindSeatIndex, 7);
  assert.equal(state.preFlopFirstToActSeatIndex, 2);
  assert.equal(state.postFlopFirstToActSeatIndex, 7);
});

test("deals two private cards to each eligible player by player id", () => {
  const hand = initializeHand(
    [
      player(0),
      player(2, "folded"),
      player(4, "sitting-out"),
      player(6),
    ],
    { randomIndex: fixedRandomIndex },
  );

  for (const playerId of ["player-0", "player-2", "player-6"]) {
    assert.equal(hand.getPrivateCardsForPlayer(playerId)?.length, 2);
  }
  assert.equal(hand.getPrivateCardsForPlayer("player-4"), undefined);
  assert.deepEqual(
    hand.getPublicState().players.map((seat) => seat.playerId),
    ["player-0", "player-2", "player-6"],
  );
});

test("deals a flop, turn, and river with one burn card before each street", () => {
  const initial = initializeHand([player(1), player(5)], {
    randomIndex: fixedRandomIndex,
  });
  const flop = advanceHandPhase(initial, "FLOP").getPublicState();
  const turn = advanceHandPhase(
    advanceHandPhase(initial, "FLOP"),
    "TURN",
  ).getPublicState();
  const river = advanceToRiver(initial).getPublicState();

  assert.equal(flop.communityCards.length, 3);
  assert.equal(flop.remainingDeckCount, 44);
  assert.equal(turn.communityCards.length, 4);
  assert.equal(turn.remainingDeckCount, 42);
  assert.equal(river.communityCards.length, 5);
  assert.equal(river.remainingDeckCount, 40);
  assert.deepEqual(river.phaseHistory.slice(-3), ["FLOP", "TURN", "RIVER"]);
});

test("private and community cards do not duplicate across a hand", () => {
  const hand = advanceToRiver(
    initializeHand(
      [player(0), player(2), player(4), player(6), player(8)],
      { randomIndex: fixedRandomIndex },
    ),
  );
  const privateCards = [0, 2, 4, 6, 8].flatMap(
    (seatIndex) => hand.getPrivateCardsForPlayer(`player-${seatIndex}`) ?? [],
  );
  const communityCards = hand.getPublicState().communityCards;
  const dealtCards = [...privateCards, ...communityCards];

  assert.equal(privateCards.length, 10);
  assert.equal(communityCards.length, 5);
  assert.equal(new Set(dealtCards.map(cardKey)).size, dealtCards.length);
});

test("session and public snapshots do not expose internal cards or deck", () => {
  const hand = initializeHand([player(0), player(5)], {
    randomIndex: fixedRandomIndex,
  });
  const publicState = toPublicHandState(hand);
  const serializedSession = JSON.stringify(hand);
  const serializedPublicState = JSON.stringify(publicState);

  assert.equal(serializedSession, "{}");
  assert.equal(serializedPublicState.includes("privateCardsByPlayerId"), false);
  assert.equal(serializedPublicState.includes("remainingDeck\""), false);
  assert.equal(serializedPublicState.includes("burnedCards"), false);
});

test("snapshots and private-card results are copies", () => {
  const hand = advanceHandPhase(
    initializeHand([player(0), player(5)], {
      randomIndex: fixedRandomIndex,
    }),
    "FLOP",
  );
  const publicState = hand.getPublicState();
  const originalPublicState = hand.getPublicState();
  const privateCards = hand.getPrivateCardsForPlayer("player-0");
  assert.ok(privateCards);
  const originalPrivateCards = privateCards.map((card) => ({ ...card }));

  publicState.communityCards[0].rank = "A";
  (publicState.players[0] as { seatIndex: number }).seatIndex = 9;
  privateCards[0].rank = privateCards[0].rank === "A" ? "K" : "A";

  assert.deepEqual(hand.getPublicState(), originalPublicState);
  assert.deepEqual(hand.getPrivateCardsForPlayer("player-0"), originalPrivateCards);
});

test("rejects skipped, repeated, and post-completion phase transitions", () => {
  const hand = initializeHand([player(0), player(5)], {
    randomIndex: fixedRandomIndex,
  });
  const completed = completeHand(hand);

  assert.equal(completed.getPublicState().phase, "HAND_COMPLETE");
  assert.throws(
    () => advanceHandPhase(hand, "TURN"),
    /Invalid hand phase transition/,
  );
  assert.throws(
    () => advanceHandPhase(completed, "HAND_COMPLETE"),
    /Invalid hand phase transition/,
  );
});

test("a new hand resets board and burns while rotating the dealer", () => {
  const firstHand = initializeHand(
    [player(0), player(3), player(7)],
    { randomIndex: fixedRandomIndex },
  );
  const completedFirstHand = completeHand(firstHand);
  const nextHand = initializeHand(
    [player(0), player(3), player(7)],
    {
      previousDealerSeatIndex: completedFirstHand.getPublicState().dealerSeatIndex,
      randomIndex: fixedRandomIndex,
    },
  );
  const firstState = completedFirstHand.getPublicState();
  const nextState = nextHand.getPublicState();

  assert.equal(firstState.communityCards.length, 5);
  assert.equal(firstState.remainingDeckCount, 38);
  assert.equal(nextState.phase, "PRE_FLOP");
  assert.equal(nextState.dealerSeatIndex, 3);
  assert.equal(nextState.communityCards.length, 0);
  assert.equal(nextState.remainingDeckCount, 46);
  assert.deepEqual(nextState.phaseHistory, [
    "WAITING",
    "INITIALIZATION",
    "BLINDS",
    "DEALING",
    "PRE_FLOP",
  ]);
});
