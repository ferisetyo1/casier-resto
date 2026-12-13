# Domain docs

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root.
- **`docs/adr/`**: read ADRs that touch the area you are about to work in.

If either does not exist, proceed silently.

## File structure

```
/
├── GLOSSARY.md
├── docs/adr/
└── src/
```

## Vocabulary

Use the glossary's terms in issue titles, specs, test names, and code
identifiers. `GLOSSARY.md` in this repo is seeded (it exists from day one);
extend it when a new domain term is resolved instead of inventing synonyms.

## ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than
silently overriding it.
