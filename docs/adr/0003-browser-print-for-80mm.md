# 0003 — Browser print for 80 mm receipts and kitchen tickets

**Status:** accepted · 2026-12-13

## Context

The outlet owns an 80 mm thermal printer connected by USB or Bluetooth to the
device running the POS. Raw ESC/POS printing needs a local agent or a WebUSB
driver handshake, which cannot run on iOS and dies when the device changes.

## Decision

Render receipts and kitchen tickets as HTML/CSS pages sized with
`@page { size: 80mm auto; margin: 3mm }`, opened in a new tab, and call
`window.print()` from a user gesture. The browser's print dialog targets the OS
printer, so no agent is installed.

## Consequences

- Works on every device the outlet already has, including iPads.
- Requires the OS printer to be set up once per device; the print dialog is one
  extra tap. Users can enable "no headers" in the browser.
- No cash-drawer kick (a drawer kick needs ESC/POS). Deferred until an outlet
  asks for it; the upgrade path is a local agent on the POS device.
- Rejected: ESC/POS over WebUSB (Chrome-only, breaks on iPad), print server on a
  Raspberry Pi (extra hardware and ops for a single outlet).
