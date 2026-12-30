# Iron Contrail server

## Run it on your computer
1. Install Node.js 18 or newer (nodejs.org).
2. In this folder run `npm install`, then `npm start`.
3. Open http://localhost:8080. Use a normal window and a private window to test a party.

Friends on the same Wi-Fi can open http://YOUR-COMPUTER-IP:8080.

## Put it online
1. Put this folder in a GitHub repository.
2. On a host that runs Node or Docker with WebSockets (for example Render, Railway or Fly.io), create a web service from it.
   Build command: `npm install`. Start command: `npm start`.
3. The host gives you an HTTPS address. Add your own domain there if you want one.
4. Run ONE instance only: parties are held in memory.

## Updating the game
Replace `public/index.html` with the newer game file and redeploy.

## Not included (do these before a big public launch)
- Accounts: player ID, stats, XP and Elo live in each browser and can be edited.
- Cheat protection: the server relays data; players' browsers still decide hits and scores.
- Matchmaking between strangers: players meet through parties.
- Privacy: friend lists and status are visible to everyone connected. Add accounts before launch.
- Chat moderation, blocking, reporting and a privacy policy.
- Scale: built for a small group of testers, not hundreds of players at once.
