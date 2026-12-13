# Crazy Eights

**L2 · Functional specification · Draft 1**

## 1. Product vision and scope

Design and build a complete playable game. Use your creative judgment for the theme, interaction design, artwork, sound and animation.

In this enhanced classic card game, race to empty your hand. A newcomer should quickly understand what they can play and why. Experienced players should enjoy deciding when to spend a wild eight and which suit will give them the best chance to finish.

- **Platform and access.** Play in desktop and mobile browsers without an account or installation. A local copy must start, finish and restart games offline with all assets and computer decisions available.
- **Players.** One human faces one to three distinguishable computer opponents. Choose each opponent's difficulty independently before the deal.
- **Experience.** Create a premium experience with sound and animation. Keep turn ownership, hand counts, the top discard, active suit and consequences of each action easy to follow even with sound off. Make a suit change unmistakable and a close finish satisfying.
- **Human control.** Let players learn the rules, review public moves, request optional intelligent advice with reasons, and play another deal. Advice may suggest a card and suit but never commits a move. The player can reconsider an eight until the suit decision is complete.

### 1.1 Difficulty and fair play

| Level | Intended experience over many heads-up games |
|---|---|
| Easy | A newcomer familiar with the rules has roughly even chances. |
| Medium | A seasoned player is evenly matched or has a slight advantage. |
| Hard | Even seasoned players rarely win, though a fortunate deal can still produce an upset. |

These are tuning goals. Choose the strategy freely. Every seat obeys identical rules and information limits. Never manipulate the deal, draws or outcomes to hit a target.

### 1.2 Reproducing and simulating games

- **Repeat a deal.** Generate or accept a shuffle seed. With the same game version and setup reproduce the exact hands, starter, opening discard and stock order. Players may choose different moves on a repeat deal.
- **Replay a game.** Save complete histories locally and reopen them offline after closing the browser. Preserve version, seed, settings, all human and computer choices, suit declarations, draws, passes and result. Recreate each game state in order without new decisions. Distinguish private replay data from public move history.
- **Run unattended.** Simulate the human seat under the same rules and information restrictions. Play through the result without prompts and produce a replayable record identifying simulated seats.

## 2. Complete game rules

### 2.1 Deal and objective

One deal is a complete game. Use one shuffled standard 52-card deck without jokers. Establish clockwise seat order. Deal one card at a time clockwise starting with the human. Choose the first player uniformly at random.

| Players | Cards each | Stock after opening discard |
|---|---|---|
| 2 | 7 | 37 |
| 3 | 5 | 36 |
| 4 | 5 | 31 |

Turn up the first remaining card to start the discard pile. If it is an eight, move it to the bottom of the remaining deck and repeat until a non-eight appears. The remaining face-down cards form the stock. The opening discard sets the active suit.

### 2.2 Playing a turn

Play exactly one legal card if possible. A non-eight is legal when it matches the active suit or the rank of the top discard. Its printed suit becomes active. An eight is always legal. Only eights have special powers. Aces are ordinary cards. No stacking, turn reversal, skips, penalties or last-card announcement.

For example, on the queen of hearts, any heart, any queen or any eight is legal. Playing the queen of clubs makes clubs active. After a completed turn, play passes clockwise unless the game has ended. An illegal action leaves the state and turn unchanged.

### 2.3 Wild eights

When playing an eight, choose any of the four suits, including the current suit. Commit the card and declaration together. The chosen suit overrides the printed one. On an eight declared spades, the next player may play any spade or another eight. A second eight replaces the declaration. A player going out on an eight wins immediately without declaring a suit.

### 2.4 Drawing and passing

If no card is legal, draw exactly one card if available. If it is playable, play it immediately on this turn, choosing a suit for an eight as usual. Otherwise keep it and end the turn. No voluntary draws or passes. If the stock is empty and no card is legal, pass without drawing. Never recycle the discard pile.

### 2.5 End of game and blocked hands

The first player to empty their hand wins immediately. Stop before another player acts. An empty stock alone does not end play.

If every player consecutively passes without drawing or playing, the game is blocked. Any draw or play resets the pass count. The player with the fewest cards remaining wins. All tied for fewest share victory. For example, blocked counts of 2, 3 and 2 yield two winners. Report the reason, winners and final counts. There is no cumulative scoring.

### 2.6 Information boundaries

Hand sizes, stock count, played cards, declared suits, turn order, draws and passes are public. Only the drawing player sees a drawn card until played. Each decision maker may use its own hand and public observations. Assistance uses the human perspective. Neither opponents nor assistance can inspect hidden cards, the shuffle seed, future stock or private replay records.
