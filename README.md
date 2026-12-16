# Ninja Head Survival

A small, fast survival game that runs directly in your browser. Play as a ninja, throw shuriken at the approaching zombies, and see how long you can survive.

## Play

Open [the game on GitHub Pages](https://violimonade.github.io/ninja-game/) or open `index.html` in a modern browser. Choose **Play** or **New Run**, equip a weapon, then select a difficulty.

- **Shurican** throws stars across the arena. Its cards add projectile abilities such as piercing, more stars, and ricochets.
- **Katana** swings in a wide, short arc and can hit every zombie inside it. Katana cards include Swing Speed, Range, Echo for a second slash, and Stunning to immobilize enemies and stop their attacks.

- **Easy** starts with four zombies, halves enemy scaling, and spawns fewer zombies.
- **Normal** starts with eight zombies and uses the original scaling.
- **Hard** starts with eight zombies and doubles enemy scaling. Enemy strength and spawn rates ramp up faster after 1,000 kills.

### Controls

- **Computer:** Move with **W A S D** or the **arrow keys**. Click or hold in the arena to throw shuriken toward that point.
- **Touchscreen:** Drag **MOVE** farther from its center to move faster. Tap or hold **ATTACK** to aim at the nearest zombie, or drag it to aim along the gray line. You can also hold in the arena to fire toward that point.
- **Controller** — Move with the **left stick** or **D-pad**. Aim and fire with the **right stick**, or hold **RT / R2** to fire at the nearest enemy while the right stick is centered. Use **Start / Options** to pause or resume. Navigate menus with the **D-pad** or **left stick**, confirm with **A / Cross**, go back with **B / Circle**, and reroll upgrades with **X / Square**. Press a button after connecting so your browser detects the controller.

In **Settings → Controller Layout**, select an action and press the button you want to use. If the button already has an action, the two bindings swap. Choose **Save** to apply the layout or **Reset** then **Save** to restore the defaults.

On touch devices, use **Settings → Attack Joystick** to toggle drag aiming. With **Joystick Movement** on, a touch near **MOVE** or **ATTACK** brings the joystick to your thumb. **ATTACK** moves this way when **Attack Joystick** is also on. The joysticks follow your thumbs while held and return to their saved positions when released. In **Joystick Layout**, drag the controls to move them, or select **Move**, **Attack**, or both to change their size and transparency. **Reset** restores the layout defaults, and **Save** applies your changes.

Choose **Local Co-op** from the main menu to play together on one screen. Connect and press a button on each controller you plan to use. Pick **Keyboard + Controller** for a keyboard and mouse Player 1 and a controller Player 2, or **Two Controllers** to give both ninjas a controller. Player 1 wears red and Player 2 wears blue.

Co-op doubles zombie spawns. Players share kills and horde milestones, equip their own weapons, and choose cards from their own decks at the same time. Browse with the controller's up and down directions or use **1–3** to pick a card with the keyboard. To revive a downed teammate, stay inside their ring for three seconds. The run ends when both players go down. Co-op runs are played in one session and have their own weapon records on the current browser.

Avoid the zombies. They follow you, drain your health when they touch you, and arrive more frequently as you defeat more of them. Game Over shows what defeated you, your run and combat stats, and any new personal best. Choose **View Cards Picked** to review the upgrades you took during the run.

After 1,000 kills, regular spawns ramp up to 32 spawn events per second on Easy, 64 on Normal, and 128 on Hard at 10,000 kills. Hordes double those rates, and critter packs can add several zombies per spawn.

On Hard after 1,000 kills, each horde has a 25% chance to be a **Dasher Pincer**, with Dashers entering from opposite sides, and a 25% chance to be **Shielded Spitters**, with two Defenders leading each Spitter. The warning announces the horde type before it arrives.

## Chests and upgrades

Each defeated zombie has a 1% chance to drop a chest. Walk over the chest to pause the game and choose one of three randomly selected cards from your weapon's deck. The number on a boosted card is the number of picks it applies. For example, a 2× first Slowness card gives 30% for the first pick and 10% for the second. Regular choices are also awarded at score milestones such as 10, 25, 50, and 100.

Upgrades have three rarities: **Common**, **Rare**, and red **Mythic** cards. Common upgrades appear most often, while Mythic upgrades are the least likely. More Projectiles and Ricochet are Mythic. Upgrades can improve damage, attack speed, projectile speed, movement speed, maximum health, health regeneration, life steal, pierce, stored burst charges, simultaneous projectiles, or ricochets. Ricochets are resolved before a projectile uses its remaining pierces.

Stars recharge over time. **Attack Speed** reduces recharge time to a minimum of 0.001 seconds, while **Burst** increases how many charged attacks you can save for later.

## Accounts and saved runs

Choose **Log In** on the main menu to sign in or create an account with a username and password. Usernames are case-insensitive. Your username appears in the lower-left corner and you can sign out through **Settings → Account**.

Use **Pause → Save & Exit** to keep your current run and its difficulty. **Continue** resumes the last saved checkpoint. Selecting a difficulty for a new run or choosing **Restart** discards the current save, and game over clears the checkpoint for the run you lost. Each profile has one save slot.

Each weapon card shows its personal best for Easy, Normal, and Hard. Existing records and older saved runs belong to the Shurican. When signed in, your solo records and saved run sync to the same account on other devices. Guest scores and saves use the current browser's local storage.

### Firebase backend

The game uses the `ninja-head-survival-331311` Firebase project and Realtime Database in `europe-west1`. Firebase Authentication handles the passwords, and the database rules restrict each profile to its authenticated owner. The game maps usernames to internal login addresses. [Firebase password sign-in](https://firebase.google.com/docs/auth/web/password-auth) · [Realtime Database rules](https://firebase.google.com/docs/database/security)

Run these commands from the repository root to deploy changes to sign-in settings or database rules. [Firebase CLI](https://firebase.google.com/docs/cli)

```sh
npx -y firebase-tools@latest login
npx -y firebase-tools@latest deploy --only auth,database
```

To check sync on the hosted game, create an account on one device, start a run, and choose **Pause → Save & Exit**. Sign in with the same username and password on a second device and choose **Continue**. Online checkpoint saves require a connection to Firebase.

## Install on a phone or tablet

The game is a Progressive Web App and is served over HTTPS by GitHub Pages. After opening it once, you can install it from your browser:

- **iPhone/iPad:** In Safari, tap **Share**, then **Add to Home Screen**.
- **Android:** Open the browser menu and choose **Install app** or **Add to Home screen**.

After the first load, the game files are cached for offline play. Installing it adds a home screen shortcut that opens the game in an app-like window.

## Developer notes

This is a static project. The game and styles are in `index.html` and the Firebase client is in `accounts.js`. GitHub Actions deploys the repository to GitHub Pages when changes are pushed to `main`.

- Set `APP_VERSION` near the top of the script in `index.html` for each release. It follows **MAJOR.MINOR.PATCH** (for example, `1.0.0` to `1.0.1` for a fix, `1.1.0` for a compatible feature, or `2.0.0` for a breaking change). The version is displayed on the start screen.
- When changing `APP_VERSION`, add a patch note at the top of the dialog in `index.html` covering the changes since the previous version bump. The Pages workflow fills any missing release entries from commit messages. After committing a version bump, run `node scripts/update-patch-notes.mjs` to generate those entries locally.
- `manifest.webmanifest` and `icon.svg` provide the installable app details and home screen artwork.
- `sw.js` caches the app shell and uses the network when available, with a cached page as an offline fallback.
- The Normal high score uses `ninja-head-survival-high-score` in browser storage. Easy and Hard add `-easy` and `-hard` to the key. Account scores also include the user ID.

## License

See [LICENSE](LICENSE).
