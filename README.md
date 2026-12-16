# 🦋 Butterfly Network

A modern Minecraft server Network website built with React, TypeScript, Vite, Tailwind CSS and Supabase.

---

## 🎮 About Butterfly Network

Butterfly Network is a Minecraft server Network featuring multiple game modes and a modern web interface.

### Current Game Modes

- ☁️ SkyWars
- 🛏️ BedWars
- 🌳 Survival
- 🧱 SkyBlock

More game modes may be added in the future.

---

## 🛠️ Technologies

This project uses:

- React
- TypeScript
- Vite
- Tailwind CSS
- Supabase
- Lucide React
- Motion
- Canvas Confetti

## Minecraft server stats bridge

The Paper plugin sends live player statistics and player presence to `/api/minecraft-sync` on join and leave, and performs a full online-player sync every 40 minutes by default. Minecraft advancements sync shortly after a player earns one and are also included in periodic snapshots. The website reads the current roster from `/api/minecraft-status` and falls back to the public Minecraft status provider when the bridge has not recently checked in.

Before deploying, run `supabase-minecraft-server-players.sql` and `supabase-minecraft-advancements.sql` in the Supabase SQL editor. Both scripts are safe to rerun. Build the plugin with `.\gradlew.bat build`, then copy `build\libs\ButterflyNetworkBridge-1.3.4.jar` to the server's `plugins` folder and restart the server. In `plugins\ButterflyNetworkBridge\config.yml`, set `api.api-key` to the same secret as the website's `MINECRAFT_API_KEY`, and make sure `server-id` matches `MINECRAFT_SERVER_ID` (defaults to `main`). Run `/butterflybridge sync` once after upgrading to immediately populate the website roster for players already online.

The in-game bridge status menu includes **Send Response**, which submits the plugin version, server ID, online player count and latest API response to the separate Plugin Connection & Reports section under Admin → Leaderboard. Startup logs identify the bridge, creator and server platform.

`api.interval-seconds` controls the periodic sync interval (`2400` means 40 minutes). Existing config files are preserved on upgrade, so change that setting in the server's config if it still has an older value. Join and leave syncs can be toggled with `bridge.sync-on-join` and `bridge.sync-on-leave`.

Use `/butterflybridge` in-game to open the status menu. Its buttons can send current player stats, test the endpoint/API key/server ID with a heartbeat, and refresh the displayed result. Console and players with operator permissions can also use `/butterflybridge sync` and `/butterflybridge test`.

## AI blog assistant

The Admin → Blog page can generate researched, bilingual AI drafts and optionally publish scheduled posts. On Vercel Hobby, 24 separate daily cron jobs check the selected Bangladesh-time hour; each job runs once daily, and Hobby timing may vary by up to 59 minutes. The Admin setting controls the minimum gap between posts (1–30 days), while a database uniqueness guard limits AI generation to one post per Bangladesh calendar day. Preview mode is on by default. Turn it off to let scheduled posts publish automatically.

Run `supabase-blog-ai.sql` once in the Supabase SQL Editor. In Vercel Project Settings → Environment Variables, configure `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CRON_SECRET`. The API can use the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, or use server-side `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Never expose the service-role key or Gemini key through a `VITE_` variable. After deploying, open Admin → Blog, test Gemini using **Test Gemini API**, save the bot settings, and use **Create Draft Now** to test article creation. Review generated posts before turning off Preview mode. The `/sitemap.xml` endpoint includes published blog article URLs.

---

## 📋 Requirements

Before running the project, make sure you have installed:

- Node.js
- npm
- Git (optional, but recommended)

You can check your Node.js and npm versions with:

```bash
node -v
npm -v