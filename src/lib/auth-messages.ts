// Turns Supabase Auth errors into plain words that say what happened and what to do next.
// Never confirm whether an email has an account (no account enumeration).

export function authMessage(error: { code?: string; message?: string; status?: number } | null | undefined): string {
  if (!error) return "";
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();

  if (code === "invalid_credentials" || msg.includes("invalid login credentials")) {
    return "That email and password don't match. Check both and try again.";
  }
  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) {
    return "Confirm your email first: open the link we sent you, then sign in.";
  }
  if (code === "weak_password" || msg.includes("password should be")) {
    return "Choose a longer password: at least 10 characters.";
  }
  if (code === "captcha_failed" || msg.includes("captcha")) {
    return "We couldn't confirm you're human. Wait for the check to finish, then try again.";
  }
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit" || error.status === 429) {
    return "Too many tries in a short time. Wait a minute, then try again.";
  }
  if (code === "user_already_exists" || code === "email_exists") {
    // Shown only where it can't leak (signup returns a fake success instead in most configs).
    return "Check your inbox: if this email is new to us, a confirmation link is on its way.";
  }
  if (code === "otp_expired" || msg.includes("expired")) {
    return "That link has expired. Sign up or sign in again and we'll send a fresh one.";
  }
  if (code === "validation_failed" || msg.includes("invalid email")) {
    return "That doesn't look like an email address. Check it and try again.";
  }
  return "Something went wrong on our side. Try again in a moment.";
}
