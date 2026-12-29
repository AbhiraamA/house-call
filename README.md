# House Call

A 2D pixel-art kick return game. Catch the kickoff and take one endless return as far as you can.

- You start with 4 blockers against 6 tacklers. Past your own 30, you're on your own.
- Touchdowns don't stop the run. The next field starts right behind the end zone.
- Every 200 yards the conditions change: sunset, night, rain, snow, fall, fog, a golden helmet, a handheld look and lasers.
- Pick from 32 cities. The returner is always number 20.

The web game is in `docs/` (GitHub Pages only serves a folder with that name) and the iPhone app in `ios/` wraps the same files.

## Controls

| | Keyboard | Phone |
|---|---|---|
| Run | Arrows | Drag anywhere |
| Hurdle: the only way past a diving tackler | W | Hurdle |
| Juke: close tacklers miss, unless they're already diving | A | Juke |
| Spin: breaks a tackle, not the big guys | S | Spin |
| Stiff arm: sheds anyone beside or behind you at full speed | D | Stiff Arm |
| Pause / mute | P / M | Pause button |

Each move costs one bar. Bars refill every two seconds, and a touchdown fills them all.

## Play it on a computer

    python3 -m http.server 8000 -d docs

Then open http://localhost:8000. To put it online with GitHub Pages: Settings > Pages > Deploy from a branch > main, /docs.
From there it installs like an app (Share > Add to Home Screen on iPhone) and works offline.

## Put it on your iPhone

You need a Mac with Xcode.

1. Open `ios/App/App.xcodeproj`. Xcode downloads one package, Capacitor, the first time.
2. Click **App** in the sidebar, then **Signing & Capabilities**, and pick your Apple ID as the team.
3. Plug in your iPhone, choose it at the top, and press Run.

A free Apple ID is enough for your own phone. The App Store and TestFlight need Apple's paid developer program.

After changing anything in `docs`: `npm install` once, then `npm run sync`.

## Change it

- **Difficulty:** `difficulty()` at the top of `docs/src/game.js`
- **Team colors:** the list at the top of `docs/src/teams.js`
- **Conditions and how often they change:** `SKIES` and `EVERY` at the top of `docs/src/draw.js`

`game.js` holds the rules with no drawing in it, so it can run without a screen. That makes it testable, lets a seed
replay a run exactly, and is how the AI on the portfolio trains on it (see the `house-call-ai` project).

Font: Jersey 25, SIL Open Font License (`docs/jersey-25-license.txt`).

## Speed

`PACE` at the top of `docs/src/game.js` sets how fast the game runs on screen. 1 is the original speed, 1.4 is the current one.
It changes the pace only, not the rules, so the AI doesn't need retraining. Changing any other rule in `game.js` means it does.
