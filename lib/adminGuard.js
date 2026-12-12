// Admin login lock: the rule in one place. The database function (supabase/patch-2026-12-12-admin-guard.sql) does the same sums;
// this copy is for the single-file app, the countdown text and the tests.
//   3 wrong tries -> 30 min lock -> 1 try -> 1 hour lock -> 1 try -> 24 hour lock -> 1 try -> 24 hours (repeats). A correct login clears all.
export const GUARD_FIRST_TRIES = 3;
export const GUARD_LOCKS_SEC = [30 * 60, 60 * 60, 24 * 3600];
export const guardFresh = () => ({ stage: 0, fails: 0, lockedUntil: 0 });
export const guardAllowed = (st) => (st.stage === 0 ? GUARD_FIRST_TRIES : 1);
export function guardStatus(st, now = Date.now()) {
  const lockedFor = Math.max(0, Math.ceil(((st.lockedUntil || 0) - now) / 1000));
  return { lockedFor, triesLeft: lockedFor > 0 ? 0 : Math.max(0, guardAllowed(st) - st.fails), stage: st.stage };
}
export function guardAttempt(st, ok, now = Date.now()) {
  if ((st.lockedUntil || 0) > now) return { ...st };                      // locked: nothing counts, nothing succeeds
  if (ok) return guardFresh();
  const fails = st.fails + 1;
  if (fails >= guardAllowed(st)) {
    const stage = st.stage + 1;
    return { stage, fails: 0, lockedUntil: now + GUARD_LOCKS_SEC[Math.min(stage, GUARD_LOCKS_SEC.length) - 1] * 1000 };
  }
  return { ...st, fails };
}
export function guardWait(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return h + " h " + String(m).padStart(2, "0") + " min";
  if (m) return m + " min " + String(s).padStart(2, "0") + " s";
  return s + " s";
}
