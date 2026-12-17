# Lucky Cup

A two-dice betting game. Pick **Over** or **Under** a target total, set your bet in KSh and press **Roll**. Built with React 18, TypeScript, Vite and three.js (the 3D dice).

## Getting started

```bash
npm install
npm run dev       # dev server (Vite picks a free port, usually 5173)
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build
npm run lint      # ESLint
```

Note: the dice use SHA-256. Browsers only provide the built-in hashing on `https` or `localhost`, so the game includes its own fallback for testing on a phone over `http://192.168.x.x`. Serve the real game over `https`.

## How the game works

- Two dice are rolled. **Over** wins if the total is higher than the target, **Under** if it is lower. A total equal to the target loses.
- Target is 3 to 11. Payout = `0.96 × 36 / ways to win` (96% return), so riskier picks pay more.
- Bets run from KSh 1 to KSh 500, with quick chips for 10, 20, 50 and 100.
- **Provably fair:** each round's dice come from `sha256(seed:nonce)`. The seed and hash are kept per round and shown in the round details in History.
- Balance, bet settings, sound and the last 100 rounds are saved in the browser (`localStorage`).

## Project structure

```
roll-the-dice/
├─ public/                 Static files served as-is (favicon.png)
├─ src/
│  ├─ assets/              Images bundled by Vite (lucky-cup-logo.png)
│  ├─ components/          UI
│  │  ├─ Game.tsx          Main screen: game state, roll, auto play, popups
│  │  ├─ TopBar.tsx        Logo, Over/Under, target number, payout and win-chance bars
│  │  ├─ ResultsDisplay.tsx  Row of recent results + "•••" dropdown (last 100)
│  │  ├─ Stage.tsx         The table: cup, result banner, confetti, win text
│  │  ├─ Dice3D.tsx        three.js dice: rendering and the scripted throw
│  │  ├─ BetControls.tsx   Bet amount, quick chips, Auto Play and ROLL
│  │  ├─ InfoBar.tsx       Help, how to play, sound switch, max bet, reset
│  │  ├─ Popup.tsx         Shared popup wrapper
│  │  ├─ HowToPlay.tsx     First-visit guide card
│  │  ├─ HelpPopup.tsx     Help pages
│  │  ├─ RoundHistory.tsx  History (rounds list, round details, statistics)
│  │  ├─ AutoPopup.tsx     Auto Play settings
│  │  ├─ Logo.tsx          Brand logo
│  │  └─ Icon.tsx          Small SVG arrow/plus/minus icons
│  ├─ Hooks/
│  │  └─ useSound.ts       Sound on/off and all effects (never throws)
│  ├─ Utils/
│  │  ├─ game.ts           Constants (limits, RTP), ways/multiplier/isWin, money format
│  │  ├─ fair.ts           SHA-256 (with fallback), seeds, dice from seed
│  │  ├─ save.ts           localStorage save / load / clear
│  │  ├─ sfx.ts            Synthesized sound effects (Web Audio, no audio files)
│  │  └─ type.ts           Shared types (Side, HistoryItem, AutoCfg, DieThrow, Saved)
│  ├─ styles/
│  │  ├─ variables.css     Theme colours (CSS variables)
│  │  └─ styles.css        Component styles and responsive rules
│  ├─ App.tsx              Renders <Game />
│  ├─ App.css              Page and game frame
│  ├─ index.css            Global reset and page background
│  ├─ main.tsx             Entry point (CSS import order matters, see below)
│  └─ vite-env.d.ts        Vite type definitions
├─ index.html              Page shell, title, favicon, fonts
├─ eslint.config.js        ESLint (TypeScript + React hooks)
├─ tsconfig.json
├─ vite.config.ts
└─ package.json
```

### CSS order

`main.tsx` imports `index.css`, `variables.css`, `App.css`, then `styles/styles.css`. The phone rules at the bottom of `styles.css` override earlier rules, so keep it last.

## Responsive layout

On phones (up to 560px wide) the whole game is sized to fit one screen (`100dvh`) with the balance always visible: the table takes the remaining height, and the top bar, bet panel and buttons are compact. Dice and cup sizes for phones are set in `Dice3D.tsx` (`SMALL_SIZE`) and the `.mug` rule in `styles.css`.

## Before publishing

- Serve over `https`.
- Have a lawyer check the game's look and layout, since the layout follows a commercial dice game. This is not legal advice.
- Real-money play needs a licence and a server-side game engine. This project runs entirely in the browser, so it is a front-end prototype and balances are not secure.
