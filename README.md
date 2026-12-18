<p align="center">
  <img src="icon.png" alt="Mega Pointer icon" width="128">
</p>

<h1 align="center">Mega Pointer</h1>

<p align="center"><b>Roll · Risk · Outsmart</b></p>

## About

Mega Pointer is a board game for Windows for 2 to 4 players. Roll the dice around a square board, buy power-ups, dodge bombs and fire, and take out your rivals. Play on one PC, against the computer, or online with a room code.

It is built with Electron and JavaScript.

![Main menu](menu.png)

### Features

- **Two game modes:** Sets (the most money wins) and Survival (the last player alive wins)
- **2 to 4 players**, human or CPU, with Easy, Normal and Hard levels
- **Online play** with room codes
- **A new board every game**, with the squares reshuffled
- **3D or flat board**, with several themes, sound effects and music
- **Custom players:** name, colour, icon and start corner
- **Turn timer** that rolls the dice for you when time runs out

![Loading screen](loading.png)

## How to play

1. **Set up the game.** Choose the number of players, the game mode, opponents, starting cash and number of sets.
2. **Click Start Game.**
3. **Take your turn.** Press **Roll** to move, or buy a power-up from the shop.
4. **Win.** In Sets mode, have the most money when the last set ends. In Survival mode, be the last player alive. Each player starts with 3 lives.

In Sets mode, buying a power-up ends your turn. In Survival you can still roll afterwards, except after a Jetpack flight.

![3D board](board-3d.png)

### Squares

| Square | What happens |
|---|---|
| 🎁 BPU Jackpot | Pick a free power-up |
| 🎲 Risk | Optionally start a double risk against a rival |
| 🌀 TP | Teleport to another TP square |
| 🔫 Bullet | Pick up one bullet |
| 🔥 Fire | Go back to your start (lose a life in Survival) |
| 💣 Bomb | Go back to your start (lose a life in Survival) |
| ✕ Empty | Nothing happens |
| ➜ Start | Start and respawn point |

### Power-ups

| Power-up | Cost | Effect |
|---|---|---|
| Jetpack | $300 | Fly to any square except Start or Jackpot |
| Ice is better | $300 | Freeze a player for 3 turns. Nothing can kill them while frozen |
| Big reward | $500 | +$500 on your next double risk win |
| You are going down!! | $800 | Take out any player who isn't frozen (twice per game) |
| I need a bullet | $1000 | Get one bullet |
| Another life!!! | $1000 | +1 life (Survival only) |

### Double risk and shooting

- **Double risk:** choose a rival. If you take them out first, your cash doubles. If they take you out first, you lose all your cash.
- **Shooting:** with a bullet, press **Shoot** to hit a player ahead of you on your side of the board.

![Flat board view](board-flat.png)

## Playing online

1. Enter your name and click **Create room**.
2. Share the room code with your friends.
3. They enter their name and the code, then click **Join room**.
4. The host clicks **Start game** and must keep the game open.

Online play needs an internet connection.

![Online room](online-room.png)

## Settings

Click **⚙ Settings** to change the theme, 3D view, animation speed, sound, music and turn timer.

## 💻 System requirements

| | Minimum | Recommended |
| :--- | :--- | :--- |
| **OS** | Windows 10 (64-bit) | Windows 10 or 11 (64-bit) |
| **Processor** | Dual-core 2.0 GHz (Intel Core i3 or AMD equivalent, 2015 or later) | Quad-core 2.5 GHz or faster |
| **Memory** | 4 GB RAM | 8 GB RAM |
| **Graphics** | Any DirectX 11 graphics chip with WebGL support (Intel HD 4000 or better) | Dedicated graphics card, or recent integrated graphics (Intel UHD 620 or AMD Radeon Vega) |
| **Storage** | 500 MB available space | 500 MB available space |
| **Network** | Broadband connection (needed for online play) | Broadband connection |

### Notes

- Without WebGL support, the game falls back to the flat board.
- Full 3D and Immersive views run best with a dedicated graphics card.
- A microphone is optional, for voice chat.
- On slower PCs, set **Settings → Animations → Off**, or switch the 3D view to **Flat** or **Tilt**.
