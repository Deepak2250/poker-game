import assert from "node:assert/strict";
import test from "node:test";
import {
  applyBettingAction,
  createBettingRound,
  createPreFlopBettingRound,
  getMinimumRaiseTarget,
  startNextBettingRound,
  type BettingPlayerInput,
  type BettingState,
} from "../../lib/poker/betting.ts";
import { advanceHandPhase, initializeHand } from "../../lib/poker/hand.ts";

const fixedRandomIndex = (upperExclusive: number) => Math.floor(upperExclusive * 0.41);

function inputs(stacks: readonly number[]): BettingPlayerInput[] {
  return stacks.map((stack, seatIndex) => ({
    id: `p${seatIndex}`,
    seatIndex,
    stack,
  }));
}

function freshRound(stacks = [100, 100, 100], firstActorId = "p0") {
  return createBettingRound({
    players: inputs(stacks),
    bigBlind: 10,
    firstActorId,
  });
}

function actor(state: BettingState): string {
  assert.ok(state.currentActorId);
  return state.currentActorId;
}

function assertConserved(state: BettingState, expected: number): void {
  assert.equal(
    state.pot + state.players.reduce((sum, player) => sum + player.stack, 0),
    expected,
  );
}

test("pre-flop blinds and multi-player order come from HandEngine positions", () => {
  const players = inputs([100, 100, 100, 100]);
  const hand = initializeHand(
    players.map((player) => ({
      id: player.id,
      seatIndex: player.seatIndex,
      status: "idle" as const,
      chips: player.stack,
    })),
    { randomIndex: fixedRandomIndex },
  ).getPublicState();
  const state = createPreFlopBettingRound(hand, players, { smallBlind: 5, bigBlind: 10 });

  assert.equal(hand.dealerSeatIndex, 0);
  assert.equal(state.currentActorId, "p3");
  assert.equal(state.pot, 15);
  assert.equal(state.currentBet, 10);
  assert.equal(state.players.find((player) => player.seatIndex === 1)?.streetContribution, 5);
  assert.equal(state.players.find((player) => player.seatIndex === 2)?.streetContribution, 10);

  const order: string[] = [];
  let current = state;
  for (const action of ["call", "call", "call", "check"] as const) {
    order.push(actor(current));
    current = applyBettingAction(current, actor(current), action).state;
  }
  assert.deepEqual(order, ["p3", "p0", "p1", "p2"]);
  assert.equal(current.roundComplete, true);

  const firstPostFlop = hand.players.find(
    (position) => position.seatIndex === hand.postFlopFirstToActSeatIndex,
  );
  assert.ok(firstPostFlop);
  current = startNextBettingRound(current, firstPostFlop.playerId);
  const postFlopOrder: string[] = [];
  for (const id of ["p1", "p2", "p3", "p0"]) {
    postFlopOrder.push(actor(current));
    current = applyBettingAction(current, id, "check").state;
  }
  assert.deepEqual(postFlopOrder, ["p1", "p2", "p3", "p0"]);
  assert.equal(current.roundComplete, true);
});

test("heads-up dealer posts small blind and acts first pre-flop, last post-flop", () => {
  const players = inputs([100, 100]);
  const hand = initializeHand(
    players.map((player) => ({
      id: player.id,
      seatIndex: player.seatIndex,
      status: "idle" as const,
      chips: player.stack,
    })),
    { randomIndex: fixedRandomIndex },
  );
  const publicHand = hand.getPublicState();
  const preflop = createPreFlopBettingRound(publicHand, players, {
    smallBlind: 5,
    bigBlind: 10,
  });
  assert.equal(preflop.currentActorId, "p0");
  assert.equal(preflop.players[0].streetContribution, 5);
  assert.equal(preflop.players[1].streetContribution, 10);

  const afterDealerCall = applyBettingAction(preflop, "p0", "call").state;
  const completed = applyBettingAction(afterDealerCall, "p1", "check").state;
  assert.equal(completed.roundComplete, true);
  const flopHand = advanceHandPhase(hand, "FLOP").getPublicState();
  const firstPostFlop = flopHand.players.find(
    (player) => player.seatIndex === flopHand.postFlopFirstToActSeatIndex,
  );
  assert.ok(firstPostFlop);
  const flop = startNextBettingRound(completed, firstPostFlop.playerId);
  assert.equal(flop.currentActorId, "p1");
  const afterBigBlindCheck = applyBettingAction(flop, "p1", "check").state;
  assert.equal(afterBigBlindCheck.currentActorId, "p0");
  assert.equal(applyBettingAction(afterBigBlindCheck, "p0", "check").state.roundComplete, true);
});

test("rejects invalid participants, out-of-turn actions, illegal checks and raises", () => {
  assert.throws(
    () => createBettingRound({ players: inputs([100]), bigBlind: 10, firstActorId: "p0" }),
    /at least two/,
  );
  const state = createBettingRound({
    players: inputs([100, 100, 100]),
    bigBlind: 10,
    firstActorId: "p0",
    currentBet: 10,
  });
  assert.throws(() => applyBettingAction(state, "p1", "check"), /not available/);
  assert.throws(() => applyBettingAction(state, "p0", "check"), /facing a wager/);
  assert.throws(() => applyBettingAction(state, "p0", "raise", 5), RangeError);
  assert.throws(() => applyBettingAction(freshRound(), "p0", "call"), /no wager/);
});

test("check and call advance clockwise until every active player matches", () => {
  let state = freshRound([100, 100, 100], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  assert.equal(state.currentActorId, "p1");
  state = applyBettingAction(state, "p1", "call").state;
  assert.equal(state.currentActorId, "p2");
  state = applyBettingAction(state, "p2", "call").state;
  assert.equal(state.roundComplete, true);
  assert.equal(state.handComplete, false);
  assert.equal(state.pot, 60);
});

test("folding to one player completes the hand and returns only uncalled excess", () => {
  let state = freshRound([100, 100], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  const result = applyBettingAction(state, "p1", "fold");
  assert.equal(result.handCompleted, true);
  assert.equal(result.state.completionReason, "sole-survivor");
  assert.equal(result.refund, 20);
  assert.equal(result.state.pot, 0);
  assert.equal(result.state.players.find((player) => player.id === "p0")?.stack, 100);
  assert.equal(result.state.players.find((player) => player.id === "p0")?.handContribution, 0);
});

test("matched contributions are not refunded", () => {
  let state = freshRound([100, 100], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  const result = applyBettingAction(state, "p1", "call");
  assert.equal(result.refund, 0);
  assert.equal(result.state.pot, 40);
  assert.equal(result.state.roundComplete, true);
});

test("refunds only current-street excess and ignores prior-street matched chips", () => {
  let state = createBettingRound({
    players: [
      { id: "p0", seatIndex: 0, stack: 100, streetContribution: 40, handContribution: 140 },
      { id: "p1", seatIndex: 1, stack: 0, streetContribution: 20, handContribution: 100, status: "all-in" },
      { id: "p2", seatIndex: 2, stack: 100, handContribution: 20 },
    ],
    bigBlind: 10,
    firstActorId: "p0",
    pot: 260,
    currentBet: 40,
  });
  state = applyBettingAction(state, "p0", "check").state;
  const result = applyBettingAction(state, "p2", "fold");
  assert.equal(result.refund, 20);
  assert.equal(result.state.players.find((player) => player.id === "p0")?.handContribution, 120);
  assert.equal(result.state.players.find((player) => player.id === "p0")?.stack, 120);
  assert.equal(result.state.pot, 240);
  assertConserved(result.state, 460);
});

test("all-in calls, opening bets and full raises are distinguished", () => {
  let state = freshRound([100, 5, 100], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  const call = applyBettingAction(state, "p1", "all-in");
  assert.equal(call.allInKind, "call");
  assert.equal(call.paid, 5);
  assert.equal(call.state.players.find((player) => player.id === "p1")?.status, "all-in");
  assert.throws(() => applyBettingAction(call.state, "p1", "fold"), /not available/);

  let opening = freshRound([5, 100], "p0");
  const shortOpening = applyBettingAction(opening, "p0", "all-in");
  assert.equal(shortOpening.allInKind, "bet");
  assert.equal(shortOpening.state.currentBet, 5);
  assert.equal(shortOpening.state.lastFullRaiseSize, 10);
  opening = applyBettingAction(freshRound([100, 100], "p0"), "p0", "all-in").state;
  assert.equal(opening.currentBet, 100);
  assert.equal(opening.lastFullRaiseSize, 100);
});

test("under-minimum all-in raises are allowed but do not change full-raise size", () => {
  let state = freshRound([100, 35, 100], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  state = applyBettingAction(state, "p1", "all-in").state;
  assert.equal(state.currentBet, 35);
  assert.equal(state.lastFullRaiseSize, 20);
  assert.equal(state.currentActorId, "p2");
  assert.throws(() => applyBettingAction(state, "p2", "raise", 50), /legal raise range/);
});

test("cumulative short all-ins reopen raising at exactly a full raise increment", () => {
  let state = freshRound([100, 100, 35, 40], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  state = applyBettingAction(state, "p1", "call").state;
  state = applyBettingAction(state, "p2", "all-in").state;
  state = applyBettingAction(state, "p3", "all-in").state;
  assert.equal(state.currentBet, 40);
  assert.equal(state.lastFullRaiseSize, 20);
  assert.equal(state.currentActorId, "p0");
  state = applyBettingAction(state, "p0", "raise", 60).state;
  assert.equal(state.currentBet, 60);
  assert.equal(state.lastFullRaiseSize, 20);
});

test("cumulative short all-ins below a full raise do not reopen raising", () => {
  let state = freshRound([100, 100, 30, 35], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  state = applyBettingAction(state, "p1", "call").state;
  state = applyBettingAction(state, "p2", "all-in").state;
  state = applyBettingAction(state, "p3", "all-in").state;
  assert.equal(state.currentBet, 35);
  assert.equal(state.currentActorId, "p0");
  assert.equal(getMinimumRaiseTarget(state.currentBet, state.bigBlind, state.lastFullRaiseSize), 55);
  assert.throws(() => applyBettingAction(state, "p0", "raise", 55), /not been reopened/);
  assert.equal(applyBettingAction(state, "p0", "call").state.currentActorId, "p1");
});

test("closed raise rights reject both explicit raises and all-in raises", () => {
  let state = freshRound([100, 100, 30, 35], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  state = applyBettingAction(state, "p1", "call").state;
  state = applyBettingAction(state, "p2", "all-in").state;
  state = applyBettingAction(state, "p3", "all-in").state;
  assert.equal(state.currentActorId, "p0");
  assert.equal(state.currentBet - (state.players[0].actedAtWager ?? 0), 15);

  const beforeRejectedActions = structuredClone(state);
  assert.throws(() => applyBettingAction(state, "p0", "raise", 55), /not been reopened/);
  assert.throws(() => applyBettingAction(state, "p0", "all-in"), /not been reopened/);
  assert.deepEqual(state, beforeRejectedActions);
});

test("a player with closed raise rights may still go all-in to call", () => {
  let state = freshRound([35, 100, 30, 35], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  state = applyBettingAction(state, "p1", "call").state;
  state = applyBettingAction(state, "p2", "all-in").state;
  state = applyBettingAction(state, "p3", "all-in").state;
  assert.equal(state.currentActorId, "p0");
  assert.equal(state.currentBet - (state.players[0].actedAtWager ?? 0), 15);

  const call = applyBettingAction(state, "p0", "all-in");
  assert.equal(call.allInKind, "call");
  assert.equal(call.wagerTo, 35);
  assert.equal(call.state.currentBet, 35);
  assert.equal(call.state.players[0].status, "all-in");
});

test("an all-in raise is allowed when cumulative short raises reopen action", () => {
  let state = freshRound([100, 100, 35, 40], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  state = applyBettingAction(state, "p1", "call").state;
  state = applyBettingAction(state, "p2", "all-in").state;
  state = applyBettingAction(state, "p3", "all-in").state;
  assert.equal(state.currentActorId, "p0");

  const raised = applyBettingAction(state, "p0", "all-in");
  assert.equal(raised.allInKind, "raise");
  assert.equal(raised.state.currentBet, 100);
  assert.equal(raised.state.lastFullRaiseSize, 60);
  assertConserved(raised.state, 275);
});

test("minimum raise target follows a full raise increment larger than the big blind", () => {
  let state = createBettingRound({
    players: [
      { id: "p0", seatIndex: 0, stack: 500 },
      { id: "p1", seatIndex: 1, stack: 500, streetContribution: 10, handContribution: 10 },
    ],
    bigBlind: 10,
    firstActorId: "p0",
    pot: 10,
    currentBet: 10,
  });
  state = applyBettingAction(state, "p0", "raise", 40).state;

  assert.equal(state.lastFullRaiseSize, 30);
  assert.equal(getMinimumRaiseTarget(state.currentBet, state.bigBlind, state.lastFullRaiseSize), 70);
});

test("a player who has not acted may raise after a short all-in", () => {
  let state = freshRound([100, 35, 100], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  state = applyBettingAction(state, "p1", "all-in").state;
  const result = applyBettingAction(state, "p2", "raise", 55);
  assert.equal(result.state.currentBet, 55);
});

test("round completion distinguishes all-in runouts and keeps street advancement explicit", () => {
  let state = freshRound([30, 30, 100], "p0");
  state = applyBettingAction(state, "p0", "all-in").state;
  state = applyBettingAction(state, "p1", "all-in").state;
  state = applyBettingAction(state, "p2", "call").state;
  assert.equal(state.roundComplete, true);
  assert.equal(state.handComplete, false);
  assert.throws(() => startNextBettingRound(state, "p0"), /active player/);
  const next = startNextBettingRound(state, "p2");
  assert.equal(next.currentBet, 0);
  assert.equal(next.roundComplete, false);
  assert.equal(next.players.find((player) => player.id === "p2")?.streetContribution, 0);
  assert.equal(next.players.find((player) => player.id === "p2")?.handContribution, 30);
});

test("when every remaining player is all-in, the round ends without ending the hand", () => {
  let state = freshRound([30, 30], "p0");
  state = applyBettingAction(state, "p0", "all-in").state;
  const result = applyBettingAction(state, "p1", "all-in");
  assert.equal(result.state.roundComplete, true);
  assert.equal(result.state.handComplete, false);
  assert.equal(result.state.currentActorId, null);
  assert.throws(() => applyBettingAction(result.state, "p0", "check"), /not available/);
  assert.equal(result.state.pot, 60);
});

test("one live stack must respond to an all-in wager and can end the hand by folding", () => {
  let state = freshRound([25, 100], "p0");
  state = applyBettingAction(state, "p0", "all-in").state;
  assert.equal(state.currentActorId, "p1");
  const folded = applyBettingAction(state, "p1", "fold");
  assert.equal(folded.handCompleted, true);
  assert.equal(folded.state.players.find((player) => player.id === "p0")?.stack, 25);
  assert.equal(folded.state.pot, 0);
});

test("blind posting and action preserve chips, including short blind all-ins", () => {
  const players: BettingPlayerInput[] = [
    { id: "p0", seatIndex: 0, stack: 100 },
    { id: "p1", seatIndex: 1, stack: 4 },
    { id: "p2", seatIndex: 2, stack: 100 },
  ];
  const hand = initializeHand(
    players.map((player) => ({
      id: player.id,
      seatIndex: player.seatIndex,
      status: "idle" as const,
      chips: player.stack,
    })),
    { randomIndex: fixedRandomIndex },
  ).getPublicState();
  const state = createPreFlopBettingRound(hand, players, { smallBlind: 5, bigBlind: 10 });
  assertConserved(state, 204);
  assert.equal(state.players.find((player) => player.id === "p1")?.status, "all-in");
  assertConserved(applyBettingAction(state, actor(state), "call").state, 204);
});

test("a short all-in big blind still sets the nominal pre-flop call and raise amounts", () => {
  const players: BettingPlayerInput[] = [
    { id: "p0", seatIndex: 0, stack: 100 },
    { id: "p1", seatIndex: 1, stack: 100 },
    { id: "p2", seatIndex: 2, stack: 6 },
    { id: "p3", seatIndex: 3, stack: 100 },
  ];
  const hand = initializeHand(
    players.map((player) => ({
      id: player.id,
      seatIndex: player.seatIndex,
      status: "idle" as const,
      chips: player.stack,
    })),
    { randomIndex: fixedRandomIndex },
  ).getPublicState();
  const state = createPreFlopBettingRound(hand, players, { smallBlind: 5, bigBlind: 10 });

  assert.equal(state.currentActorId, "p3");
  assert.equal(state.currentBet, 10);
  assert.equal(state.pot, 11);
  assert.equal(state.players.find((player) => player.id === "p2")?.streetContribution, 6);
  assert.equal(state.players.find((player) => player.id === "p2")?.status, "all-in");
  assert.equal(applyBettingAction(state, "p3", "call").paid, 10);
  assert.throws(() => applyBettingAction(state, "p3", "raise", 19), /legal raise range/);
  const raised = applyBettingAction(state, "p3", "raise", 20).state;
  assert.equal(raised.currentBet, 20);
  assertConserved(raised, 306);
});

test("a player who cannot cover a short big blind's nominal call goes all-in for their stack", () => {
  const players: BettingPlayerInput[] = [
    { id: "p0", seatIndex: 0, stack: 100 },
    { id: "p1", seatIndex: 1, stack: 100 },
    { id: "p2", seatIndex: 2, stack: 6 },
    { id: "p3", seatIndex: 3, stack: 7 },
  ];
  const hand = initializeHand(
    players.map((player) => ({
      id: player.id,
      seatIndex: player.seatIndex,
      status: "idle" as const,
      chips: player.stack,
    })),
    { randomIndex: fixedRandomIndex },
  ).getPublicState();
  const state = createPreFlopBettingRound(hand, players, { smallBlind: 5, bigBlind: 10 });
  const result = applyBettingAction(state, "p3", "call");

  assert.equal(result.paid, 7);
  assert.equal(result.state.currentBet, 10);
  assert.equal(result.state.players.find((player) => player.id === "p3")?.streetContribution, 7);
  assert.equal(result.state.players.find((player) => player.id === "p3")?.status, "all-in");
  assert.equal(result.state.pot, 18);
  assertConserved(result.state, 213);
});

test("short small and big blinds both post actual chips while the table faces the nominal big blind", () => {
  const players: BettingPlayerInput[] = [
    { id: "p0", seatIndex: 0, stack: 100 },
    { id: "p1", seatIndex: 1, stack: 3 },
    { id: "p2", seatIndex: 2, stack: 6 },
    { id: "p3", seatIndex: 3, stack: 100 },
  ];
  const hand = initializeHand(
    players.map((player) => ({
      id: player.id,
      seatIndex: player.seatIndex,
      status: "idle" as const,
      chips: player.stack,
    })),
    { randomIndex: fixedRandomIndex },
  ).getPublicState();
  const state = createPreFlopBettingRound(hand, players, { smallBlind: 5, bigBlind: 10 });

  assert.equal(state.currentBet, 10);
  assert.equal(state.pot, 9);
  assert.equal(state.currentActorId, "p3");
  const called = applyBettingAction(state, "p3", "call");
  assert.equal(called.paid, 10);
  assert.equal(called.state.currentBet, 10);
  assert.equal(called.state.pot, 19);
  assertConserved(called.state, 209);
  assert.equal(called.state.currentActorId, "p0");
});

test("fresh hand initialization resets folded and stale all-in states but excludes zero stacks", () => {
  const players: BettingPlayerInput[] = [
    { id: "p0", seatIndex: 0, stack: 100, status: "folded" },
    { id: "p1", seatIndex: 1, stack: 100, status: "all-in" },
    { id: "p2", seatIndex: 2, stack: 100, status: "called" },
    { id: "p3", seatIndex: 3, stack: 0, status: "all-in" },
  ];
  const hand = initializeHand(
    players.map((player) => ({
      id: player.id,
      seatIndex: player.seatIndex,
      status: player.status === "folded" ? "folded" as const : "idle" as const,
      chips: player.stack,
    })),
    { randomIndex: fixedRandomIndex },
  ).getPublicState();
  const state = createPreFlopBettingRound(hand, players, { smallBlind: 5, bigBlind: 10 });

  assert.deepEqual(hand.players.map((player) => player.playerId), ["p0", "p1", "p2"]);
  assert.equal(state.players.some((player) => player.id === "p3"), false);
  assert.equal(state.players.find((player) => player.id === "p0")?.status, "active");
  assert.equal(state.players.find((player) => player.id === "p1")?.status, "active");
  assert.equal(state.currentActorId, "p0");
});

test("rejects hand contribution below street contribution without mutating input", () => {
  const playerInputs: BettingPlayerInput[] = [
    { id: "p0", seatIndex: 0, stack: 100, streetContribution: 20, handContribution: 10 },
    { id: "p1", seatIndex: 1, stack: 100 },
  ];
  const before = structuredClone(playerInputs);

  assert.throws(
    () => createBettingRound({ players: playerInputs, bigBlind: 10, firstActorId: "p0" }),
    /cannot be less than its street contribution/,
  );
  assert.deepEqual(playerInputs, before);
});

test("blind-only all-in runouts refund an unmatched blind excess", () => {
  const players: BettingPlayerInput[] = [
    { id: "p0", seatIndex: 0, stack: 4 },
    { id: "p1", seatIndex: 1, stack: 6 },
  ];
  const hand = initializeHand(
    players.map((player) => ({
      id: player.id,
      seatIndex: player.seatIndex,
      status: "idle" as const,
      chips: player.stack,
    })),
    { randomIndex: fixedRandomIndex },
  ).getPublicState();
  const state = createPreFlopBettingRound(hand, players, { smallBlind: 5, bigBlind: 10 });
  assert.equal(state.roundComplete, true);
  assert.equal(state.currentActorId, null);
  assert.equal(state.pot, 8);
  assert.equal(state.players.find((player) => player.id === "p1")?.stack, 2);
  assertConserved(state, 10);
});

test("new streets preserve hand contributions and reset street contributions", () => {
  let state = freshRound([100, 100], "p0");
  state = applyBettingAction(state, "p0", "raise", 20).state;
  state = applyBettingAction(state, "p1", "call").state;
  const next = startNextBettingRound(state, "p1");
  assert.equal(next.players[0].streetContribution, 0);
  assert.equal(next.players[1].streetContribution, 0);
  assert.equal(next.players[0].handContribution, 20);
  assert.equal(next.players[1].handContribution, 20);
  assert.equal(next.pot, 40);
  assertConserved(next, 200);
});

test("actions return new state and rejected actions leave the prior state untouched", () => {
  const original = freshRound();
  const originalSnapshot = structuredClone(original);
  assert.throws(() => applyBettingAction(original, "p0", "raise", 5));
  assert.deepEqual(original, originalSnapshot);
  const result = applyBettingAction(original, "p0", "raise", 20);
  assert.notEqual(result.state, original);
  assert.equal(original.players[0].stack, 100);
  assert.equal(result.state.players[0].stack, 80);
});

test("chip conservation holds through blinds, bets, calls, raises, all-ins and refunds", () => {
  let state = freshRound([100, 100, 100]);
  const total = 300;
  state = applyBettingAction(state, "p0", "raise", 20).state;
  assertConserved(state, total);
  state = applyBettingAction(state, "p1", "call").state;
  assertConserved(state, total);
  state = applyBettingAction(state, "p2", "all-in").state;
  assertConserved(state, total);
  const fold = applyBettingAction(state, "p0", "fold");
  assertConserved(fold.state, total);
});
