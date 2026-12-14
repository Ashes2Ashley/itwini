// apps/discord-gateway — entry point.
//
// The gateway is a least-privilege Discord adapter: it routes a fixed list
// of read-only / ticket-raising commands (see commands.ts) and refuses
// everything else. It never touches money, balances, payouts, or any other
// app state, loads no plugins, and runs no code that was not written here.
// The actual Discord connection (token, intents) is the operator's job and
// lives outside this repo — no token appears anywhere in this package.

export { handleCommand, isAllowedCommand, ALLOWED_COMMANDS, DENIED_COMMANDS } from "./commands.ts";
export type { CommandResult } from "./commands.ts";
