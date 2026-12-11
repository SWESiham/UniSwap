const errorKeys = new Map<string, string>([
  ["Incorrect email or password", "account.invalidCredentials"],
  ["Email is already registered", "account.duplicate"],
  ["No account is registered with this email", "account.noAccount"],
  ["Your account is blocked", "account.blocked"],
  ["Password reset is unavailable for this account", "account.resetBlocked"],
  ["Could not send the reset email. Please try again later", "account.mailFailed"],
  ["Password reset email is not configured", "account.mailConfig"],
  ["Current password is incorrect", "account.wrongCurrent"],
]);

export function accountErrorKey(message: unknown, fallback: string) {
  return typeof message === "string" ? errorKeys.get(message) ?? fallback : fallback;
}
