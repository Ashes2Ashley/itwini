// apps/discord-gateway — command allowlist and denylist.
//
// Plain English: the Discord bot is a helper for talking to users, not a
// way to move money. It may answer status questions, share a support link,
// and raise a support ticket. It may NEVER check a balance, pay anyone out,
// hand out credit, rain, tip, or ban anyone — those are money or state
// changes, and they belong inside kodak-play's own admin area, with proper
// login and approval. Any command that is not on the allowlist, or is on the
// denylist, gets a safe refusal: a polite message and nothing else.
//
// There is no plugin loader and no dynamic code loading in this package.
// Commands are a fixed list in this file. Nothing can add a command at
// runtime, and no command can run code that was not written here.

export type CommandResult = {
  /** True only for allowlisted, read-only / ticket-raising commands. */
  allowed: boolean;
  /** The command as typed, lowercased and trimmed. */
  command: string;
  /** The safe reply to send back to the user. */
  reply: string;
};

/** Commands the bot may run. All are read-only or ticket-raising. */
export const ALLOWED_COMMANDS = ["status", "support-link", "ticket-create"] as const;

/**
 * Commands that are explicitly forbidden. This list is checked first and is
 * also enforced by tests: even if a word looks harmless, if it is here the
 * bot refuses. Money and state changes are never allowed through Discord.
 */
export const DENIED_COMMANDS = [
  "balance",
  "payout",
  "credit",
  "rain",
  "ban",
  "tip",
  "withdraw",
  "deposit",
  "settle",
  "refund",
  "grant",
  "revoke",
  "purge",
  "unban",
] as const;

const SAFE_REFUSAL =
  "I can't do that here. For anything about money, payouts, or your account, please use the support link or raise a ticket and a human will help.";

const REPLIES: Record<string, string> = {
  "status":
    "Kodak is running. For live order status, check your order page on kodakgp.com — I can only share public status here.",
  "support-link":
    "Support: https://kodakgp.com/support — please raise a ticket there and a human will help.",
  "ticket-create":
    "Ticket raised. Please describe the issue in one message and a human from support will pick it up. Do not share passwords or payment details here.",
};

/**
 * Handle one Discord command. Returns whether it is allowed and the exact
 * reply to send. Denied or unknown commands are refused safely — they are
 * never executed, never passed on to another service, and never retried.
 */
export function handleCommand(rawInput: string): CommandResult {
  const command = rawInput.trim().toLowerCase().replace(/^[!/]/, "");
  if ((DENIED_COMMANDS as readonly string[]).includes(command)) {
    return { allowed: false, command, reply: SAFE_REFUSAL };
  }
  if ((ALLOWED_COMMANDS as readonly string[]).includes(command)) {
    return { allowed: true, command, reply: REPLIES[command] ?? SAFE_REFUSAL };
  }
  return {
    allowed: false,
    command,
    reply: `I don't recognise that command. I can help with: ${ALLOWED_COMMANDS.join(", ")}. ${SAFE_REFUSAL}`,
  };
}

/** True only for commands on the allowlist. */
export function isAllowedCommand(command: string): boolean {
  return (ALLOWED_COMMANDS as readonly string[]).includes(
    command.trim().toLowerCase().replace(/^[!/]/, ""),
  );
}
