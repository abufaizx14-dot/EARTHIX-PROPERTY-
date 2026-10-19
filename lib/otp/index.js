// OTP provider abstraction. Today: Supabase email OTP (6-digit code, no password), sent/verified through our own
// rate-limited API routes (/api/otp/send, /api/otp/verify).
// To add a phone provider later (e.g. MSG91): implement the same { channel, send(target), verify(target, code) } shape
// (see phoneOtpMsg91 below) and return it from getOtpProvider().
export const OTP_LENGTH = 6;
export const RESEND_SECONDS = 60;

const post = async (url, body) => {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, out };
};

export function emailOtp(supabase) {
  return {
    channel: "email",
    async send(email) {
      const r = await post("/api/otp/send", { email });
      return { error: r.ok ? null : Object.assign(new Error(r.out.error || "failed"), { status: r.status }) };
    },
    async verify(email, code) {
      const r = await post("/api/otp/verify", { email, code });
      if (!r.ok) return { error: Object.assign(new Error(r.out.error || "invalid_code"), { status: r.status }), user: null };
      await supabase.auth.setSession({ access_token: r.out.access_token, refresh_token: r.out.refresh_token });
      return { error: null, user: r.out.user };
    },
  };
}
// Contract for a future phone provider; intentionally not wired in yet.
export function phoneOtpMsg91() {
  const off = async () => ({ error: new Error("phone_otp_not_configured"), user: null });
  return { channel: "phone", send: off, verify: off };
}
export function getOtpProvider(supabase, channel = "email") { return channel === "phone" ? phoneOtpMsg91() : emailOtp(supabase); }
