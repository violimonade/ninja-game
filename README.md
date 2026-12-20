# Ninja Head Survival

A small, fast survival game that runs directly in your browser. Play as a ninja, throw shuriken at the approaching zombies, and see how long you can survive.

## Play

Open [the game on GitHub Pages](https://violimonade.github.io/ninja-game/) or open `index.html` in a modern browser. Choose **Play** or **New Run**, equip a weapon, then select a difficulty.

- **Shurican** throws stars across the arena. Its cards add projectile abilities such as piercing, more stars, and ricochets.
- **Katana** swings in a wide, short arc and can hit every zombie inside it. Katana cards include Swing Speed, Range, Echo for a second slash, and Stunning to immobilize enemies and stop their attacks.
- **Bow** charges while you hold the mouse button, **RT / R2**, or the touch **FIRE** button. Release to shoot. Holds of up to 0.75 seconds fire a quick shot, longer holds add damage and pierce, and a 2.25-second draw fires at full strength. Supercharge extends the draw to 3 seconds and doubles full-draw Pierce. Split sends half-damage arrows forward in a cone when an arrow hits.
- **Saber** dashes through enemies, using Pierce to limit how many it hits. The ninja is invincible during the dash. Marking increases damage from all sources to marked enemies, and X-factor adds a cross-shaped slash. Barrier deals your full damage on entry and half your damage every half-second an enemy stays in range.
- **Bomb** throws a projectile that detonates on landing. Aim at the floor with the pointer or vary stick deflection to set the distance. Bigger Bombs trades some throw speed for larger shells and 5% more bomb damage per pick. Jump adds progressively lower bounces before detonation. Fragments adds shrapnel, and Clusters replaces it with small bombs that land close to the main blast.

Shurican is available from the start. Score **150 on Normal** to unlock Katana and **1,000 on Normal** to unlock Saber. Both milestones count scores from any weapon, including local co-op team scores. Bow and Bomb come from gray weapon chests. Unlocks earned through play are saved for the active profile in the current browser. Existing Normal records also count toward the score unlocks.

- **Easy** starts with four zombies, halves enemy scaling, and spawns fewer zombies.
- **Normal** starts with eight zombies and uses standard scaling.
- **Hard** starts with eight zombies and doubles enemy scaling. Enemy strength and spawn rates ramp up faster after 1,000 kills.

### Controls

- **Computer:** Move with **W A S D** or the **arrow keys**. Click or hold in the arena to throw shuriken toward that point.
- **Touchscreen:** Drag **MOVE** farther from its center to move faster. Tap **FIRE** to auto-aim, or drag and hold it to aim and shoot automatically. The Bow fires at full charge while you aim with **FIRE**. You can also hold in the arena to fire toward that point.
- **Controller** — Move with the **left stick** or **D-pad**. Aim with the **right stick** and hold **RT / R2** to shoot. A centered aim stick targets the nearest zombie when you fire. Use **Start / Options** to pause or resume. Navigate menus with the **D-pad** or **left stick**, confirm with **A / Cross**, go back with **B / Circle**, and reroll upgrades with **X / Square**. Press a button after connecting so your browser detects the controller.

In **Settings → Controller Layout**, select an action and press the button you want to use. If the button already has an action, the two bindings swap. Choose **Save** to apply the layout or **Reset** then **Save** to restore the defaults.

On touch devices, turn off **Settings → Attack Joystick** to use an auto-aim-only **FIRE** button. Near misses nudge either control toward your thumb. Turn on **Joystick Movement** to let the sticks keep following your thumbs while held. The controls return to their saved positions when released. In **Joystick Layout**, drag the controls to move them, or select **Move**, **Attack**, or both to change their size and transparency. **Reset** restores the layout defaults, and **Save** applies your changes.

Choose **Local Co-op** from the main menu to play together on one screen. Connect and press a button on each controller you plan to use. Pick **Keyboard + Controller** for a keyboard and mouse Player 1 and a controller Player 2, or **Two Controllers** to give both ninjas a controller. Player 1 wears red and Player 2 wears blue.

Co-op starts with the same number of zombies as solo and spawns zombies at 1.25× the solo rate. Players share kills and horde milestones, equip their own weapons, and choose cards from their own decks at the same time. Browse with the controller's up and down directions or use **1–3** to pick a card with the keyboard. To revive a downed teammate, stay inside their ring for three seconds. The run ends when both players go down. Co-op has its own weapon records on the current browser.

Avoid the zombies. They follow you, drain your health when they touch you, and arrive more frequently as you defeat more of them. Game Over shows what defeated you, your run and combat stats, and any new personal best. Choose **View Cards Picked** to review the upgrades you took during the run.

On Normal and Hard, enemy strength and spawn rates build more gradually through the first 1,000 kills. The early reduction fades out by 5,000 kills. After 1,000 kills, regular spawns ramp up to 32 spawn events per second on Easy, 64 on Normal, and 128 on Hard at 10,000 kills. Hordes double those rates, and critter packs can add several zombies per spawn.

On Hard after 1,000 kills, each horde has a 25% chance to be a **Dasher Pincer**, with Dashers entering from opposite sides, and a 25% chance to be **Shielded Spitters**, with two Defenders leading each Spitter. The warning announces the horde type before it arrives.

## Chests and upgrades

Regular zombies start with up to a 1% chest drop chance and a 5% chance to drop rotten flesh. Both chances gradually fall as regular zombie spawns speed up. Active hordes halve the current chest chance. Walk over a chest to pause the game and choose one of three randomly selected cards from your weapon's deck. The number on a boosted card is the number of picks it applies. For example, a 2× first Slowness card gives 30% for the first pick and 10% for the second. Solo score upgrades begin at 10, 20, 30, and 50 kills.

In co-op, both players get a score upgrade at 10 team kills. After that, score upgrades are spaced about 25% farther apart. Regular chest drops start at up to 0.35% per kill and become rarer as co-op spawns speed up.

Each hostile kill has a **0.0001%** chance to drop a gray weapon chest on Easy, **0.001%** on Normal, and **0.005%** on Hard. Picking one up pauses the run and spins a carousel of the drop weapons you still have to unlock. The chosen weapon is available when you next select a loadout.

Upgrades have three rarities: **Common**, **Rare**, and red **Mythic** cards. Common upgrades appear most often, while Mythic upgrades are the least likely. More Projectiles and Ricochet are Mythic. Upgrades can improve damage, attack speed, projectile speed, movement speed, maximum health, health regeneration, life steal, pierce, stored burst charges, simultaneous projectiles, or ricochets. Ricochets are resolved before a projectile uses its remaining pierces.

Every weapon can pick **Charming** to turn enemies it hits into allies or **Thundering** to call down lightning for 1× damage per target. Thundering starts at a 5% chance on hit and jumps to three more enemies. Each additional pick adds 5 percentage points and one jump. **Radiance** gives Katana and Saber a 3% chance per pick to release a golden wave and heal the attacker for 10% of their max health. Katana's **Swirling** strike deals 1.5× damage.

Stars recharge over time. **Attack Speed** reduces recharge time to a minimum of 0.001 seconds, while **Burst** increases how many charged attacks you can save for later.

## Accounts and saved runs

Choose **Log In** on the main menu to sign in or create an account with a username and password. Usernames are case-insensitive. Your username appears in the lower-left corner and you can sign out through **Settings → Account**.

Use **Pause → Save & Exit** to keep your current run and its difficulty. **Continue Solo** resumes the last solo checkpoint. Selecting a difficulty for a new solo run or choosing **Restart** during a solo run discards the solo save. Each profile has one solo save slot.

Co-op has a separate save slot on the current browser. Use **Pause → Save & Exit** during co-op, then choose **Continue Co-op** on the main menu. Player 1 confirms first with **Enter** in Keyboard + Controller mode or the **bottom face button (A / Cross)** in Two Controllers mode. Player 2 then confirms with the **bottom face button** on their controller. Each player resumes with their saved fighter. Starting a new co-op run leaves the existing co-op save available until you replace it. Restarting a resumed co-op run or losing it clears that run's checkpoint.

Each weapon card shows its personal best for Easy, Normal, and Hard. Existing records and older saved runs belong to the Shurican. When signed in, your solo records and saved run sync to the same account on other devices. Guest scores and saves use the current browser's local storage.

### Firebase backend

The game uses the `ninja-head-survival-331311` Firebase project and Realtime Database in `europe-west1`. Firebase Authentication handles the passwords, and the database rules restrict each profile to its authenticated owner. The game maps usernames to internal login addresses. [Firebase password sign-in](https://firebase.google.com/docs/auth/web/password-auth) · [Realtime Database rules](https://firebase.google.com/docs/database/security)

Run these commands from the repository root to deploy changes to sign-in settings or database rules. [Firebase CLI](https://firebase.google.com/docs/cli)

```sh
npx -y firebase-tools@latest login
npx -y firebase-tools@latest deploy --only auth,database
```

To check sync on the hosted game, create an account on one device, start a solo run, and choose **Pause → Save & Exit**. Sign in with the same username and password on a second device and choose **Continue Solo**. Online checkpoint saves require a connection to Firebase.

## Install on a phone or tablet

The game is a Progressive Web App and is served over HTTPS by GitHub Pages. After opening it once, you can install it from your browser:

- **iPhone/iPad:** In Safari, tap **Share**, then **Add to Home Screen**.
- **Android:** Open the browser menu and choose **Install app** or **Add to Home screen**.

After the first load, the game files are cached for offline play. Installing it adds a home screen shortcut that opens the game in an app-like window.

## Developer notes

This is a static project. The game and styles are in `index.html`, weapon mechanics and effects are in `weapons.js`, and the Firebase client is in `accounts.js`. GitHub Actions deploys the repository to GitHub Pages when changes are pushed to `main`.

- Set `APP_VERSION` near the top of the script in `index.html` for each release. It follows **MAJOR.MINOR.PATCH** (for example, `1.0.0` to `1.0.1` for a fix, `1.1.0` for a compatible feature, or `2.0.0` for a breaking change). The version is displayed on the start screen.
- When changing `APP_VERSION`, add a patch note at the top of the dialog in `index.html` covering the changes since the previous version bump. The Pages workflow fills any missing release entries from commit messages. After committing a version bump, run `node scripts/update-patch-notes.mjs` to generate those entries locally.
- `manifest.webmanifest` and `icon.svg` provide the installable app details and home screen artwork.
- `sw.js` caches the app shell and uses the network when available, with a cached page as an offline fallback.
- The Normal high score uses `ninja-head-survival-high-score` in browser storage. Easy and Hard add `-easy` and `-hard` to the key. Account scores also include the user ID.

## License

See [LICENSE](LICENSE).
