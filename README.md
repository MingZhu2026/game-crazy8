# Crazy Eights · Moonlit Grove

v1.0.0 · Card Game Factory v0.3.0 · RUN-0003

**[▶ Play Crazy Eights in your browser](https://mingzhu2026.github.io/game-crazy8/)** · No account or installation required.

Open index.html with a modern desktop or mobile browser. All code, graphics, and fonts are local. No build or internet connection is needed. For a stable storage origin or browsers that restrict opening local files, run the following in this directory and visit http://127.0.0.1:8348/.

    python3 -m http.server 8348 --bind 127.0.0.1

## Playing

Choose one to three opponents and set each difficulty. Deal options lets you enter a seed or set your own seat to a computer difficulty for unattended play. Leave the seed blank for fresh deals. Highlighted cards are playable. Use the hint button for advice. You can cancel the suit picker before committing an eight. Tap the stock to draw when highlighted. The menu lets you repeat the deal, and Moves displays the public history.

Completed deals automatically go into Replays in the current browser profile and origin. Use Hands there to inspect hidden information. Each replay stores the version, seed, seat settings, ordered events including private draws, and result. Playback reconstructs the deal and checks each recorded step without running a strategy. Browser storage limits and private browsing can affect persistence. The game reports unavailable storage at the end of a deal.

## Simulations and tests

Run the engine independently with Node.js. The first array entry substitutes for the human. Omit the last one or two entries to reduce the seat count.

    node -e "const e=require('./engine');console.log(JSON.stringify(e.simulate('sample',['Medium','Hard','Easy','Medium'])))" > sample.json
    node -e "const e=require('./engine');const frames=e.replay(require('./sample.json'));console.log(frames.at(-1).result)"
    node tests/engine.cjs

The browser test requires Playwright and Chromium. Start the local server above and run the following in a second terminal. Set CHROMIUM or GAME_URL to override the executable path or game URL.

    node tests/browser.cjs

Easy chooses uniformly among legal cards and suit calls. Medium favors suit support and conserves wild cards. Hard samples possible hidden hands and continuations using only the acting hand, public play history and counts. Its random stream derives from this public and personal view independently of the shuffle. Hints use the same strategy for the human. Difficulty targets against real players have not been validated.

Art and sound are generated locally by SVG, Canvas, CSS and Web Audio. Fraunces and Nunito Sans are bundled with their SIL Open Font License texts in fonts/.
