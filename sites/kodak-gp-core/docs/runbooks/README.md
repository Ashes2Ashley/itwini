# Runbooks

This folder holds the step-by-step procedures for when something goes wrong
— or when a routine job needs doing the same way every time. A runbook is
written so a tired operator at 3am can follow it without guessing.

## Runbooks to write (Phase 0–2 creates the folder; the procedures land as the systems are built)

- **Incident response** — what to do first, who to call, how to stop the
  bleeding (including the kill switch for new deposits, plays, and payout
  requests), and how to write up what happened afterwards.
- **Rollback** — how to roll application and edge artifacts back as a
  matched manifest, and how to roll a schema back only through a tested
  forward-compatible procedure. Never restore a financial database casually
  and never use a destructive schema drop as an operational shortcut.
- **Backup and restore** — how encrypted backups are taken, where the keys
  live (separate from the backups), and how a restore is rehearsed in an
  isolated environment, with reconciliation checked after the restore.
- **Key rotation** — how each secret is rotated (new secret issued, services
  updated, old secret revoked), with the date and name recorded. The
  procedure never contains a real secret value.
- **Secret exposure** — rotate first, then remove the copy, then write up
  how it happened (see `docs/architecture/ADR-004-redaction-secrets.md`).
- **Ledger mismatch** — a ledger mismatch, fairness proof failure, secret
  exposure, unauthorised callback, or policy/compliance change is an
  immediate halt condition: stop, preserve evidence, escalate.

## Rules for every runbook

- No real secrets, no real credentials, no pasteable tokens. Ever.
- Every runbook names an owner and a date it was last rehearsed.
  A runbook that has never been rehearsed is a draft, not a procedure.
- If a runbook step turns out to be wrong during a real incident, fix the
  runbook in the same week — do not leave the wrong version in place.
