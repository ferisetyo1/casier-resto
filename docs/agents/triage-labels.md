# Triage labels

| Role | Label string | Meaning |
| ---- | ------------ | ------- |
| `needs-triage` | `needs-triage` | Maintainer needs to evaluate this issue |
| `needs-info` | `needs-info` | Waiting on reporter for more information |
| `ready-for-agent` | `ready-for-agent` | Fully specified, ready for an AFK agent |
| `ready-for-human` | `ready-for-human` | Requires human implementation |
| `wontfix` | `wontfix` | Will not be actioned |

With the local-markdown tracker these appear as `Status:` lines inside ticket
files. Ticket lifecycle used here: `ready-for-agent` → `in-progress` → `done`.
