/* FreshRoots Cooperative — accounts and login (customer / farmer)
   Browser-only prototype: accounts live in localStorage ("fr_users"), the session in "fr_user".
   Passwords are never stored in plain text: each account keeps a random salt and a
   stretched SHA-256 hash. A real product would do this on a server.
   Load order: i18n.js → auth.js → data.js → page script. */

/* ───────────── SHA-256 (synchronous, so it also works from file://) ───────────── */
const SHA_K = [];
const SHA_H0 = [];
(function shaConstants() {
  // first 32 bits of the fractional parts of the square / cube roots of the first primes
  const frac = (x) => ((x - Math.floor(x)) * 0x100000000) | 0;
  for (let n = 2, found = 0; found < 64; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) {
      if (n % d === 0) {
        prime = false;
        break;
      }
    }
    if (!prime) continue;
    if (found < 8) SHA_H0[found] = frac(Math.pow(n, 1 / 2));
    SHA_K[found++] = frac(Math.pow(n, 1 / 3));
  }
})();

function sha256Hex(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 0xff);

  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  let H = SHA_H0.slice();
  for (let off = 0; off < bytes.length; off += 64) {
    const w = [];
    for (let i = 0; i < 16; i++) {
      const j = off + i * 4;
      w[i] = (bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + SHA_K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    const add = [a, b, c, d, e, f, g, h];
    H = H.map((x, i) => (x + add[i]) | 0);
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

/* ───────────── accounts ───────────── */
const Auth = {
  ROUNDS: 1000,

  normEmail(email) {
    return String(email || "")
      .trim()
      .toLowerCase();
  },
  users() {
    return FRStore.get("fr_users", []) || [];
  },
  saveUsers(list) {
    FRStore.set("fr_users", list);
  },
  find(email) {
    const e = Auth.normEmail(email);
    return Auth.users().find((u) => Auth.normEmail(u.email) === e) || null;
  },

  newSalt() {
    const a = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  },
  hash(pw, salt) {
    let h = sha256Hex(salt + ":" + pw);
    for (let i = 1; i < Auth.ROUNDS; i++) h = sha256Hex(salt + h);
    return h;
  },
  /** Give a user record a fresh salt + hash (and drop any old plain-text password). */
  setPassword(user, pw) {
    user.salt = Auth.newSalt();
    user.hash = Auth.hash(pw, user.salt);
    delete user.pw;
    return user;
  },
  verify(user, pw) {
    if (!user) return false;
    if (user.hash && user.salt) return Auth.hash(pw, user.salt) === user.hash;
    return user.pw != null && user.pw === pw; // accounts saved by the old version
  },

  /** What is kept in the session: never the password hash. */
  session(user) {
    const s = { name: user.name, email: user.email, role: user.role === "farmer" ? "farmer" : "customer" };
    if (s.role === "farmer") s.farm = user.farm;
    return s;
  },

  /** Returns the session, or null if the e-mail / password is wrong. */
  login(email, pw) {
    const users = Auth.users();
    const e = Auth.normEmail(email);
    const user = users.find((u) => Auth.normEmail(u.email) === e);
    if (!Auth.verify(user, pw)) return null;
    if (!user.hash) {
      Auth.setPassword(user, pw); // upgrade an old plain-text account
      Auth.saveUsers(users);
    }
    const s = Auth.session(user);
    FRStore.set("fr_user", s);
    return s;
  },

  /** Creates an account and logs it in. Throws "exists" if the e-mail is taken. */
  register({ name, email, pw, role, farm, profile }) {
    if (Auth.find(email)) throw new Error("exists");
    const user = { name, email: Auth.normEmail(email), role: role === "farmer" ? "farmer" : "customer", profile: profile || {} };
    if (user.role === "farmer") user.farm = farm;
    Auth.setPassword(user, pw);
    const users = Auth.users();
    users.push(user);
    Auth.saveUsers(users);
    const s = Auth.session(user);
    FRStore.set("fr_user", s);
    return s;
  },

  /** The logged-in user, checked against the account list (a deleted account is logged out). */
  current() {
    const s = FRStore.get("fr_user", null);
    if (!s || !s.email) return null;
    const user = Auth.find(s.email);
    if (!user) {
      FRStore.remove("fr_user");
      return null;
    }
    const fresh = Auth.session(user);
    FRStore.set("fr_user", fresh);
    return fresh;
  },

  logout() {
    FRStore.remove("fr_user");
  },
};
