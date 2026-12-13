// Public Firebase web configuration for Ninja Head Survival.
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyC9yGln33jKPZLKh2Ag5iSs21LVJZtiM6w",
  authDomain: "ninja-head-survival-331311.firebaseapp.com",
  projectId: "ninja-head-survival-331311",
  appId: "1:863754470895:web:0e8e7d8e5bb15689aaa21a",
  databaseURL: "https://ninja-head-survival-331311-default-rtdb.europe-west1.firebasedatabase.app"
};

const MAX_SAVED_RUN_SIZE = 2000000;

function cloudAccountsConfigured() {
  return Object.values(FIREBASE_CONFIG).every(Boolean);
}

function accountEmail(username) {
  const name = username.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{2,23}$/.test(name)) {
    throw new Error("Use 3–24 letters, numbers, underscores, or hyphens, starting with a letter or number.");
  }
  // Firebase Auth handles the password. This reserved domain gives each username a stable login ID.
  return `${name}@ninja-head-survival.invalid`;
}

function accountErrorMessage(error) {
  switch (error.code) {
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Username or password is incorrect.";
    case "auth/email-already-in-use":
      return "That username is taken.";
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements":
      return "Choose a stronger password.";
    case "auth/too-many-requests":
      return "Too many attempts. Try again later.";
    case "auth/network-request-failed":
      return "Check your internet connection and try again.";
    case "auth/operation-not-allowed":
    case "auth/configuration-not-found":
      return "Online sign-in hasn't been enabled in Firebase yet.";
    default:
      return "Account service is unavailable. Try again later.";
  }
}

async function connectCloudAccounts({ onUser, onProgress, onDifficultyScores, onConnection }) {
  const sdk = "https://www.gstatic.com/firebasejs/13.4.0";
  const [app, authSdk, database] = await Promise.all([
    import(`${sdk}/firebase-app.js`),
    import(`${sdk}/firebase-auth.js`),
    import(`${sdk}/firebase-database.js`)
  ]);
  const firebase = app.initializeApp(FIREBASE_CONFIG);
  const auth = authSdk.getAuth(firebase);
  const db = database.getDatabase(firebase);
  const profileRef = uid => database.ref(db, `players/${uid}`);
  const difficultyScoresRef = uid => database.ref(db, `difficultyScores/${uid}`);
  let stopWatchingProfile = () => {};
  let stopWatchingDifficultyScores = () => {};
  let connected = false;

  async function updateAccountData(uid, reference, update) {
    if (!connected || auth.currentUser?.uid !== uid) {
      throw new Error("Connect to your account to save progress.");
    }
    const transaction = database.runTransaction(reference, update, { applyLocally: false });
    let timeout;
    try {
      const deadline = new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error("The server hasn't confirmed the save. Try again.")), 10000);
      });
      const result = await Promise.race([transaction, deadline]);
      return result.snapshot.val();
    } finally {
      clearTimeout(timeout);
    }
  }

  database.onValue(database.ref(db, ".info/connected"), snapshot => {
    connected = snapshot.val() === true;
    onConnection();
  });
  authSdk.onAuthStateChanged(auth, user => {
    stopWatchingProfile();
    stopWatchingDifficultyScores();
    onUser(user ? { uid: user.uid, name: user.email.split("@")[0] } : null);
    if (!user) return;
    const uid = user.uid;
    stopWatchingProfile = database.onValue(profileRef(uid), snapshot => {
      if (auth.currentUser?.uid === uid) onProgress(snapshot.val() || {});
    }, () => {
      if (auth.currentUser?.uid === uid) onProgress(null);
    });
    if (onDifficultyScores) {
      stopWatchingDifficultyScores = database.onValue(difficultyScoresRef(uid), snapshot => {
        if (auth.currentUser?.uid === uid) onDifficultyScores(snapshot.val() || {});
      }, () => {
        if (auth.currentUser?.uid === uid) onDifficultyScores(null);
      });
    }
  });

  return {
    get connected() { return connected; },
    async signIn(username, password, create) {
      const email = accountEmail(username);
      const signIn = create ? authSdk.createUserWithEmailAndPassword : authSdk.signInWithEmailAndPassword;
      try {
        await signIn(auth, email, password);
      } catch (error) {
        throw new Error(accountErrorMessage(error));
      }
    },
    signOut() { return authSdk.signOut(auth); },
    async updateProgress(uid, update) {
      return await updateAccountData(uid, profileRef(uid), current => update(current || {})) || {};
    },
    updateDifficultyHighScore(uid, mode, score) {
      const scoreRef = database.child(difficultyScoresRef(uid), mode);
      return updateAccountData(uid, scoreRef, current => Math.max(current || 0, score));
    }
  };
}
