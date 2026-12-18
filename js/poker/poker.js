// 酒吧五张牌：普通下注局和脱衣局共用同一套牌堆、换牌与牌型比较。
// 牌局阶段对齐 LaaB Poker：发牌 -> 逐人换牌 -> 亮牌 -> 选择/执行脱衣 -> 下一局或结束。
// 脱衣局只记录对手的虚拟衣物；玩家输牌时由 Twee 调用原版 generalStrip 真正脱衣。

const TR_POKER_STAKE = 500;
// LaaB Poker.js: POKER_CLOTH_STRIPPING_ORDER
const TR_POKER_OPPONENT_PIECES = ["外套", "鞋", "袜子", "上衣", "下装", "内裤", "手"];
const TR_POKER_AI_TRAITS = ["basic", "cautious", "wild", "cheater", "lucky"];
const TR_POKER_PHASES = [
    "menu",
    "deal",
    "draw", // 旧存档阶段，由 trPokerEnsure 迁移为 turn-select。
    "turn-select",
    "turn-done",
    "reveal",
    "strip-player",
    "round-end",
    "result",
    "ended",
];
const TR_POKER_PLAYER_SLOTS = [
    { slot: "over_upper", label: "外套" },
    { slot: "upper", label: "上衣" },
    { slot: "over_lower", label: "外裤或裙子" },
    { slot: "lower", label: "下装" },
    { slot: "legs", label: "袜子" },
    { slot: "feet", label: "鞋" },
    { slot: "under_upper", label: "上身内衣" },
    { slot: "under_lower", label: "内裤" },
];
const TR_POKER_UNDERWEAR_SLOTS = ["under_upper", "under_lower"];
// LaaB 牌型等级 1-10。
const TR_POKER_HAND_NAMES = {
    1: "高牌",
    2: "一对",
    3: "两对",
    4: "三条",
    5: "顺子",
    6: "同花",
    7: "葫芦",
    8: "四条",
    9: "同花顺",
    10: "皇家同花顺",
};

function trPokerEnsure() {
    if (!trIsPlainObject(V.tr_poker)) V.tr_poker = {};
    trEnsureFields(V.tr_poker, [
        ["phase", TR_POKER_PHASES, "menu"],
        ["mode", ["money", "strip"], "strip"],
        ["stage", "nonneg", 0],
        ["step", "nonneg", 0],
        ["currentTurnIndex", "nonneg", 0],
        ["deck", "arr", []],
        ["player", "arr", []],
        ["opponent", "arr", []],
        ["discard", "arr", []],
        ["winner", ["", "player", "opponent", "tie"], ""],
        ["endedWinner", ["", "player", "opponent"], ""],
        ["message", "str", ""],
        ["opponentClothes", "arr", []],
        ["round", "nonneg", 0],
        ["playerHandName", "str", ""],
        ["opponentHandName", "str", ""],
        ["revealed", "bool", false],
        ["lastStripped", "str", ""],
        ["lastStrippedSlot", "str", ""],
        ["aiTrait", TR_POKER_AI_TRAITS, "basic"],
        ["cheaterLuckySuccessRate", "num", 20],
        ["roundOutcome", ["", "strip", "tie"], ""],
        ["turnNewCards", "arr", []],
        ["turnSwappedCount", "nonneg", 0],
        ["turnPlayerId", ["", "player", "opponent"], ""],
        ["luckySuccess", "bool", false],
        ["cheaterSuccess", "bool", false],
        ["stripSnapshot", "obj", {}],
    ]);

    // 旧存档迁移：旧的 draw 即当前玩家换牌阶段；脱衣局的 result 即 LaaB 的 Next Round 页面。
    if (V.tr_poker.phase === "draw") {
        V.tr_poker.phase = "turn-select";
        V.tr_poker.stage = 1;
        V.tr_poker.step = 0;
        V.tr_poker.currentTurnIndex = 0;
    } else if (V.tr_poker.phase === "result" && V.tr_poker.mode === "strip") {
        V.tr_poker.phase = "round-end";
        V.tr_poker.stage = 2;
        V.tr_poker.step = 0;
        V.tr_poker.roundOutcome = V.tr_poker.winner === "tie" ? "tie" : "strip";
    } else if (V.tr_poker.phase === "strip-player" || V.tr_poker.phase === "ended") {
        V.tr_poker.stage = 2;
        V.tr_poker.step = 0;
    }

    if (V.tr_poker.currentTurnIndex > 1) V.tr_poker.currentTurnIndex = 0;
    return V.tr_poker;
}
window.trPokerEnsure = trPokerEnsure;

function trPokerNewDeck() {
    const deck = [];
    for (const suit of ["♠", "♥", "♦", "♣"]) {
        for (let rank = 2; rank <= 14; rank += 1) deck.push({ rank, suit });
    }
    return deck;
}
window.trPokerNewDeck = trPokerNewDeck;

function trPokerShuffle(deck) {
    const copy = deck.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}
window.trPokerShuffle = trPokerShuffle;

function trPokerRankName(rank) {
    switch (rank) {
        case 11: return "J";
        case 12: return "Q";
        case 13: return "K";
        case 14: return "A";
        default: return String(rank);
    }
}
window.trPokerRankName = trPokerRankName;

function trPokerCardText(card) {
    if (!card) return "？";
    return `${trPokerRankName(card.rank)}${card.suit}`;
}
window.trPokerCardText = trPokerCardText;

function trPokerCardsText(cards) {
    if (!Array.isArray(cards) || cards.length === 0) return "无";
    return cards.map(trPokerCardText).join("、");
}
window.trPokerCardsText = trPokerCardsText;

function trPokerDeal(deck, count) {
    const hand = [];
    for (let i = 0; i < count; i += 1) hand.push(deck.pop());
    return hand;
}
window.trPokerDeal = trPokerDeal;

function trPokerAddArousal(amount) {
    if (!Number.isFinite(V.arousal)) return;
    V.arousal = Math.min(trNum(V.arousalmax, 1000), Math.max(0, V.arousal + trNum(amount, 0)));
}
window.trPokerAddArousal = trPokerAddArousal;

function trPokerAiName(trait) {
    switch (trait) {
        case "cautious": return "谨慎的牌客";
        case "wild": return "狂野的牌客";
        case "cheater": return "出老千的牌客";
        case "lucky": return "运气很好的牌客";
        default: return "普通牌客";
    }
}
window.trPokerAiName = trPokerAiName;

const TR_POKER_LAA_SUITS = ["♥", "♦", "♣", "♠"];

function trPokerToLaaBCard(card) {
    return TR_POKER_LAA_SUITS.indexOf(card.suit) * 13 + (card.rank - 2);
}
window.trPokerToLaaBCard = trPokerToLaaBCard;

function trPokerFromLaaBCard(card) {
    return {
        rank: (card % 13) + 2,
        suit: TR_POKER_LAA_SUITS[Math.floor(card / 13)],
    };
}
window.trPokerFromLaaBCard = trPokerFromLaaBCard;

function trPokerLaabSwap(hand, cardsToSwap, deck, trait, skillCheckPassed) {
    const engine = Object.create(window.Poker.prototype);
    engine.players = [{
        id: "P",
        hand: hand.map(trPokerToLaaBCard),
        pokerTrait: trait,
    }];
    engine.deck = deck.map(trPokerToLaaBCard);
    const newCards = engine.swapCards(
        "P",
        cardsToSwap.map(trPokerToLaaBCard),
        skillCheckPassed === true,
    );
    return {
        hand: engine.players[0].hand.map(trPokerFromLaaBCard),
        deck: engine.deck.map(trPokerFromLaaBCard),
        newCards: newCards.map(trPokerFromLaaBCard),
    };
}
window.trPokerLaabSwap = trPokerLaabSwap;

function trPokerHandScore(hand) {
    const rank = window.Poker.rankHand(hand.map(trPokerToLaaBCard));
    return {
        category: rank.rankIndex,
        name: TR_POKER_HAND_NAMES[rank.rankIndex] || rank.rankDescription,
        tiebreak: [],
        rankValue: rank.rankValue,
    };
}
window.trPokerHandScore = trPokerHandScore;

function trPokerCompareScores(a, b) {
    if (Number.isFinite(a.rankValue) && Number.isFinite(b.rankValue)) {
        return a.rankValue - b.rankValue;
    }
    if (a.category !== b.category) return a.category - b.category;
    const length = Math.max(a.tiebreak.length, b.tiebreak.length);
    for (let i = 0; i < length; i += 1) {
        const left = a.tiebreak[i] || 0;
        const right = b.tiebreak[i] || 0;
        if (left !== right) return left - right;
    }
    return 0;
}
window.trPokerCompareScores = trPokerCompareScores;

function trPokerAiDiscard(hand) {
    const poker = trPokerEnsure();
    const ids = hand.map(trPokerToLaaBCard);
    const engine = Object.create(window.Poker.prototype);
    engine.players = [{ id: "AI", hand: ids, pokerTrait: poker.aiTrait }];
    const cards = engine.decideSwapBasedOnTrait("AI");
    const discard = [];
    const used = new Set();
    for (const card of cards) {
        const index = ids.findIndex((id, i) => id === card && !used.has(i));
        if (index >= 0) {
            used.add(index);
            discard.push(index);
        }
    }
    return discard;
}
window.trPokerAiDiscard = trPokerAiDiscard;

function trPokerCheatUpgrade() {
    // LaaB: cheater/lucky special draws are handled by Poker.prototype.swapCards.
}
window.trPokerCheatUpgrade = trPokerCheatUpgrade;

function trPokerWorn(slot) {
    const worn = V.worn && V.worn[slot];
    return Boolean(worn && worn.name && worn.name !== "naked");
}
window.trPokerWorn = trPokerWorn;

function trPokerSlotBlockReason(slot) {
    if (!TR_POKER_PLAYER_SLOTS.some((item) => item.slot === slot)) return "没有这个衣物槽";
    if (!trPokerWorn(slot)) return "未穿着";

    // LaaB Poker Choose Strip:
    // 袜子要等鞋脱掉；上衣要等外套脱掉；内衣要等到其余衣物脱完。
    if (slot === "legs" && trPokerWorn("feet")) return "先脱掉鞋";
    if (slot === "upper" && trPokerWorn("over_upper")) return "先脱掉外套";
    if (slot === "lower" && trPokerWorn("over_lower")) return "先脱掉外裤或裙子";
    if (slot === "under_lower") {
        const otherClothesRemain = TR_POKER_PLAYER_SLOTS.some((item) => {
            return item.slot !== "under_lower" && trPokerWorn(item.slot);
        });
        if (otherClothesRemain) return "内裤只能最后脱";
    }
    if (slot === "under_upper") {
        const outerRemains = TR_POKER_PLAYER_SLOTS.some((item) => {
            return !TR_POKER_UNDERWEAR_SLOTS.includes(item.slot) && trPokerWorn(item.slot);
        });
        if (outerRemains) return "先脱掉其余衣物";
    }
    return "";
}
window.trPokerSlotBlockReason = trPokerSlotBlockReason;

function trPokerSlotAvailable(slot) {
    if (!trPokerWorn(slot)) return false;
    return trPokerSlotBlockReason(slot) === "";
}
window.trPokerSlotAvailable = trPokerSlotAvailable;

function trPokerPlayerSlotChoices() {
    return TR_POKER_PLAYER_SLOTS
        .filter((item) => trPokerWorn(item.slot))
        .map((item) => {
            const reason = trPokerSlotBlockReason(item.slot);
            return { ...item, available: reason === "", reason };
        });
}
window.trPokerPlayerSlotChoices = trPokerPlayerSlotChoices;

function trPokerPlayerSlots() {
    return TR_POKER_PLAYER_SLOTS.filter((item) => trPokerSlotAvailable(item.slot));
}
window.trPokerPlayerSlots = trPokerPlayerSlots;

function trPokerPlayerHasClothes() {
    return TR_POKER_PLAYER_SLOTS.some((item) => trPokerWorn(item.slot));
}
window.trPokerPlayerHasClothes = trPokerPlayerHasClothes;

function trPokerOpponentHasClothes() {
    return trPokerEnsure().opponentClothes.length > 0;
}
window.trPokerOpponentHasClothes = trPokerOpponentHasClothes;

function trPokerCurrentPlayerId() {
    return trPokerEnsure().currentTurnIndex === 0 ? "player" : "opponent";
}
window.trPokerCurrentPlayerId = trPokerCurrentPlayerId;

function trPokerSelectedCardsText() {
    const poker = trPokerEnsure();
    const selected = poker.player.filter((_, index) => poker.discard[index]);
    return selected.length === 0 ? "不换牌" : selected.map(trPokerCardText).join("、");
}
window.trPokerSelectedCardsText = trPokerSelectedCardsText;

function trPokerRollTrait(trait, successRate) {
    const rate = trNum(successRate, 20);
    const roll = Math.random() * 100;
    const luckyWasSuccessful = trait === "lucky" && roll <= rate;
    const cheaterWasSuccessful = trait === "cheater" && roll <= rate;
    // 对齐 LaaB 原实现：lucky 需要判定成功；cheater 在成功率非 0 时实际必定换到作弊牌。
    const skillCheckPassed = luckyWasSuccessful || (trait === "cheater" && rate > 0);
    return { luckyWasSuccessful, cheaterWasSuccessful, skillCheckPassed };
}
window.trPokerRollTrait = trPokerRollTrait;

function trPokerBeginRound(poker) {
    poker.phase = "deal";
    poker.stage = 0;
    poker.step = 0;
    poker.currentTurnIndex = 0;
    poker.deck = trPokerShuffle(trPokerNewDeck());
    poker.player = [];
    poker.opponent = [];
    poker.discard = [false, false, false, false, false];
    poker.winner = "";
    poker.endedWinner = "";
    poker.message = "";
    poker.revealed = false;
    poker.playerHandName = "";
    poker.opponentHandName = "";
    poker.lastStripped = "";
    poker.lastStrippedSlot = "";
    poker.roundOutcome = "";
    poker.turnNewCards = [];
    poker.turnSwappedCount = 0;
    poker.turnPlayerId = "";
    poker.luckySuccess = false;
    poker.cheaterSuccess = false;
    poker.stripSnapshot = {};
}

function trPokerStart(mode) {
    const poker = trPokerEnsure();
    if (mode === "money") {
        if (trMoney() < TR_POKER_STAKE) {
            return trSetActionResult("poker.noMoney", {
                need: TR_POKER_STAKE,
                cash: trMoney(),
            });
        }
        trMoneySpend(TR_POKER_STAKE);
    }

    poker.mode = mode === "money" ? "money" : "strip";
    poker.round = trCountInt(poker.round, 0) + 1;
    poker.aiTrait = TR_POKER_AI_TRAITS[Math.floor(Math.random() * TR_POKER_AI_TRAITS.length)];
    poker.opponentClothes = poker.mode === "strip" ? TR_POKER_OPPONENT_PIECES.slice() : [];
    trPokerBeginRound(poker);
    poker.message = poker.mode === "money"
        ? "牌客收下赌注，洗好了牌。"
        : "牌客把赌注推到桌边，洗好了牌。";
    return trSetActionResult("poker.started", { mode: poker.mode });
}
window.trPokerStart = trPokerStart;

function trPokerDealRound() {
    const poker = trPokerEnsure();
    if (poker.phase !== "deal" || poker.stage !== 0) return false;
    if (poker.deck.length < 10) return false;

    poker.player = trPokerDeal(poker.deck, 5);
    poker.opponent = trPokerDeal(poker.deck, 5);
    poker.discard = [false, false, false, false, false];
    poker.stage = 1;
    poker.step = 0;
    poker.currentTurnIndex = 0;
    poker.phase = "turn-select";
    poker.message = "牌已发好。轮到你换牌。";
    return true;
}
window.trPokerDealRound = trPokerDealRound;

function trPokerToggle(index) {
    const poker = trPokerEnsure();
    const i = Number(index);
    if (poker.phase !== "turn-select" || poker.currentTurnIndex !== 0) return;
    if (poker.step !== 0 || !Number.isInteger(i) || i < 0 || i >= 5) return;
    poker.discard[i] = !poker.discard[i];
}
window.trPokerToggle = trPokerToggle;

function trPokerCommitTurn() {
    const poker = trPokerEnsure();
    if (poker.phase !== "turn-select" || poker.stage !== 1 || poker.step !== 0) return false;

    const isPlayerTurn = poker.currentTurnIndex === 0;
    const hand = isPlayerTurn ? poker.player : poker.opponent;
    const trait = isPlayerTurn ? "basic" : poker.aiTrait;
    const discardIndexes = isPlayerTurn
        ? poker.discard.map((value, index) => (value ? index : -1)).filter((index) => index >= 0)
        : trPokerAiDiscard(hand);
    const cardsToSwap = discardIndexes.map((index) => hand[index]).filter(Boolean);
    const roll = isPlayerTurn
        ? { luckyWasSuccessful: false, cheaterWasSuccessful: false, skillCheckPassed: false }
        : trPokerRollTrait(trait, poker.cheaterLuckySuccessRate);
    const swap = trPokerLaabSwap(hand, cardsToSwap, poker.deck.slice(), trait, roll.skillCheckPassed);

    if (isPlayerTurn) poker.player = swap.hand;
    else poker.opponent = swap.hand;
    poker.deck = swap.deck;

    poker.turnNewCards = swap.newCards;
    poker.turnSwappedCount = cardsToSwap.length;
    poker.turnPlayerId = isPlayerTurn ? "player" : "opponent";
    poker.luckySuccess = roll.luckyWasSuccessful;
    poker.cheaterSuccess = roll.cheaterWasSuccessful;
    poker.discard = [false, false, false, false, false];
    poker.step = 1;
    poker.phase = "turn-done";
    poker.message = isPlayerTurn
        ? (cardsToSwap.length > 0 ? `你换了${cardsToSwap.length}张牌。` : "你选择不换牌。")
        : (cardsToSwap.length > 0 ? `对手换了${cardsToSwap.length}张牌。` : "对手选择不换牌。");
    return true;
}
window.trPokerCommitTurn = trPokerCommitTurn;

function trPokerReveal() {
    const poker = trPokerEnsure();
    if (poker.phase !== "turn-done") return false;

    poker.stage = 2;
    poker.step = 0;
    poker.currentTurnIndex = 0;
    poker.revealed = true;
    poker.turnNewCards = [];
    poker.luckySuccess = false;
    poker.cheaterSuccess = false;

    const playerScore = trPokerHandScore(poker.player);
    const opponentScore = trPokerHandScore(poker.opponent);
    poker.playerHandName = playerScore.name;
    poker.opponentHandName = opponentScore.name;
    const comparison = trPokerCompareScores(playerScore, opponentScore);

    if (poker.mode === "money") {
        if (comparison > 0) {
            trMoneyAdd(TR_POKER_STAKE * 2);
            poker.winner = "player";
            poker.message = "你赢了这一局，收回赌注并多赢了一倍。";
        } else if (comparison < 0) {
            poker.winner = "opponent";
            poker.message = "你输了这一局，赌注归对方。";
        } else {
            poker.winner = "tie";
            trMoneyAdd(TR_POKER_STAKE);
            poker.message = "平局，赌注退回。";
        }
        poker.phase = "result";
        return true;
    }

    if (comparison > 0) {
        poker.winner = "player";
        poker.roundOutcome = "";
        poker.message = "你赢下这一局。对手需要脱掉一件衣物。";
        poker.phase = "reveal";
    } else if (comparison < 0) {
        poker.winner = "opponent";
        poker.roundOutcome = "";
        poker.message = "你输掉这一局。你需要脱掉一件衣物。";
        poker.phase = "reveal";
    } else {
        poker.winner = "tie";
        poker.roundOutcome = "tie";
        poker.message = "平局。这一局不脱衣物，重新发牌。";
        poker.phase = "round-end";
    }
    return true;
}
window.trPokerReveal = trPokerReveal;

function trPokerAdvanceTurn() {
    const poker = trPokerEnsure();
    if (poker.phase !== "turn-done") return false;

    let nextIndex = poker.currentTurnIndex + 1;
    while (nextIndex < 2) {
        const active = nextIndex === 0 ? trPokerPlayerHasClothes() : trPokerOpponentHasClothes();
        if (active) break;
        nextIndex += 1;
    }

    if (nextIndex >= 2) return trPokerReveal();

    poker.currentTurnIndex = nextIndex;
    poker.stage = 1;
    poker.step = 0;
    poker.phase = "turn-select";
    poker.discard = [false, false, false, false, false];
    poker.turnNewCards = [];
    poker.turnSwappedCount = 0;
    poker.turnPlayerId = "";
    poker.luckySuccess = false;
    poker.cheaterSuccess = false;
    poker.message = nextIndex === 0 ? "轮到你换牌。" : "对手正在考虑换牌。";
    return true;
}
window.trPokerAdvanceTurn = trPokerAdvanceTurn;

function trPokerStripLoser() {
    const poker = trPokerEnsure();
    if (poker.phase !== "reveal" || poker.mode !== "strip") return false;

    if (poker.winner === "player") return trPokerOpponentLose();
    if (poker.winner !== "opponent") return false;

    if (!trPokerPlayerHasClothes()) {
        poker.phase = "ended";
        poker.winner = "opponent";
        poker.endedWinner = "opponent";
        poker.message = "你输了，身上已经没有可以再脱的衣物。";
        return true;
    }

    poker.stage = 2;
    poker.step = 0;
    poker.currentTurnIndex = 0;
    poker.phase = "strip-player";
    poker.message = "你输了这一局。挑一件衣物脱掉。";
    return true;
}
window.trPokerStripLoser = trPokerStripLoser;

function trPokerOpponentLose() {
    const poker = trPokerEnsure();
    if (poker.phase !== "reveal" || poker.mode !== "strip") return false;

    if (poker.opponentClothes.length === 0) {
        poker.phase = "ended";
        poker.endedWinner = "player";
        poker.winner = "player";
        poker.message = "对方已经无衣可脱。";
        return true;
    }

    const piece = poker.opponentClothes.shift();
    poker.lastStripped = piece;
    poker.lastStrippedSlot = "";
    trPokerAddArousal(40);
    if (poker.opponentClothes.length === 0) {
        poker.phase = "ended";
        poker.winner = "player";
        poker.endedWinner = "player";
        poker.message = `对方脱下了最后一件衣物：${piece}。`;
    } else {
        poker.phase = "round-end";
        poker.winner = "player";
        poker.roundOutcome = "strip";
        poker.message = `对方输掉这一局，不情愿地脱下了${piece}。`;
    }
    return true;
}
window.trPokerOpponentLose = trPokerOpponentLose;

function trPokerBeginPlayerStrip(slot) {
    const poker = trPokerEnsure();
    if (poker.phase !== "strip-player") return false;
    if (!trPokerSlotAvailable(slot)) {
        poker.message = "这件衣物现在不能脱掉。";
        return false;
    }

    const snapshot = {};
    for (const item of TR_POKER_PLAYER_SLOTS) {
        snapshot[item.slot] = trPokerWorn(item.slot);
    }
    poker.stripSnapshot = snapshot;
    return true;
}
window.trPokerBeginPlayerStrip = trPokerBeginPlayerStrip;

function trPokerPlayerStripped(slot) {
    const poker = trPokerEnsure();
    if (poker.phase !== "strip-player") return false;

    const labelOf = (outer) => {
        const item = TR_POKER_PLAYER_SLOTS.find((entry) => entry.slot === outer);
        return item ? item.label : outer;
    };
    const before = trIsPlainObject(poker.stripSnapshot) && Object.keys(poker.stripSnapshot).length > 0
        ? poker.stripSnapshot
        : null;
    const removedSlots = [];
    if (before) {
        for (const item of TR_POKER_PLAYER_SLOTS) {
            if (before[item.slot] === true && !trPokerWorn(item.slot)) removedSlots.push(item.slot);
        }
    } else if (!trPokerWorn(slot)) {
        // 兼容没有经过 trPokerBeginPlayerStrip 的旧调用。
        removedSlots.push(slot);
    }
    poker.stripSnapshot = {};

    if (removedSlots.length === 0) {
        poker.message = `这件${labelOf(slot)}现在脱不下来。`;
        return false;
    }

    const labels = removedSlots.map(labelOf).join("、");
    poker.lastStripped = labels;
    poker.lastStrippedSlot = slot;
    trPokerAddArousal(120);

    if (!trPokerPlayerHasClothes()) {
        poker.phase = "ended";
        poker.winner = "opponent";
        poker.endedWinner = "opponent";
        poker.message = `你脱下了最后的${labels}。`;
    } else {
        poker.phase = "round-end";
        poker.winner = "opponent";
        poker.roundOutcome = "strip";
        poker.message = `你输掉这一局，脱下了${labels}。`;
    }
    return true;
}
window.trPokerPlayerStripped = trPokerPlayerStripped;

function trPokerNextHand() {
    const poker = trPokerEnsure();
    if (poker.phase !== "round-end" || poker.mode !== "strip") return false;

    if (!trPokerOpponentHasClothes()) {
        poker.phase = "ended";
        poker.winner = "player";
        poker.endedWinner = "player";
        poker.message = "对方已经无衣可脱。";
        return false;
    }

    poker.round = trCountInt(poker.round, 0) + 1;
    trPokerBeginRound(poker);
    poker.message = "新的一局。牌已洗好，准备发牌。";
    return true;
}
window.trPokerNextHand = trPokerNextHand;

function trPokerReset() {
    const poker = trPokerEnsure();
    poker.phase = "menu";
    poker.mode = "strip";
    poker.stage = 0;
    poker.step = 0;
    poker.currentTurnIndex = 0;
    poker.deck = [];
    poker.player = [];
    poker.opponent = [];
    poker.discard = [];
    poker.winner = "";
    poker.endedWinner = "";
    poker.message = "";
    poker.playerHandName = "";
    poker.opponentHandName = "";
    poker.revealed = false;
    poker.opponentClothes = [];
    poker.round = 0;
    poker.lastStripped = "";
    poker.lastStrippedSlot = "";
    poker.aiTrait = "basic";
    poker.cheaterLuckySuccessRate = 20;
    poker.roundOutcome = "";
    poker.turnNewCards = [];
    poker.turnSwappedCount = 0;
    poker.turnPlayerId = "";
    poker.luckySuccess = false;
    poker.cheaterSuccess = false;
    poker.stripSnapshot = {};
}
window.trPokerReset = trPokerReset;

function trPokerOpponentClothesText() {
    const poker = trPokerEnsure();
    if (poker.opponentClothes.length === 0) return "已经不剩衣物";
    return poker.opponentClothes.join("、");
}
window.trPokerOpponentClothesText = trPokerOpponentClothesText;

function trCardGameSolitaire() {
    if (Number.isFinite(V.stress)) {
        V.stress = Math.max(0, V.stress - 5);
    }
    return trSetActionResult("cardgame.solitaire");
}
window.trCardGameSolitaire = trCardGameSolitaire;

function trCardGameHouse() {
    if (Number.isFinite(V.stress)) {
        V.stress = Math.max(0, V.stress - 5);
    }
    return trSetActionResult("cardgame.house");
}
window.trCardGameHouse = trCardGameHouse;
