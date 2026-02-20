# Drink Recipe Scaler

## What This Is

A cross-platform mobile app that lets you punch in drink recipe ingredients, then instantly scale them up for any number of drinks or people. Shows results in both metric and imperial with practical, human-friendly units. Works as a quick calculator — open, scale, done.

## Core Value

Accurate ingredient scaling with practical unit display — enter a recipe, set your multiplier, get usable measurements instantly.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Enter ingredients via dropdowns (amount, unit, ingredient name)
- [ ] Built-in list of common drink ingredients (spirits, mixers, sugars, garnishes, etc.)
- [ ] User can add custom ingredients
- [ ] Scale recipe by number of drinks or number of people
- [ ] Display scaled amounts in both metric and imperial
- [ ] Normalize measurements to practical units (e.g., 2 tbsp instead of 0.125 cups)
- [ ] Support all beverage types (cocktails, coffee, smoothies, teas, mocktails)

### Out of Scope

- Recipe library / saving recipes — this is a calculator, not a cookbook
- Social sharing or community features — personal tool
- Step-by-step preparation instructions — just ingredients and amounts
- Shopping list generation — not needed for calculator use case
- User accounts / login — no persistence needed

## Context

- Personal tool for the developer's own use
- Named "mike-program" — likely for a friend or personal reference
- All beverage types, not just cocktails
- Emphasis on practical, readable measurements over raw math

## Constraints

- **Platform**: Cross-platform mobile (iOS + Android) — likely React Native or Flutter
- **Scope**: Calculator-style UX — minimal screens, fast interaction
- **Data**: Ships with pre-loaded common ingredients, user can extend

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Cross-platform mobile | Needs to work on both iOS and Android | — Pending |
| Quick calculator, not recipe library | User wants fast in-and-out usage, no persistence | — Pending |
| Dual unit system (metric + imperial) | User wants both systems displayed simultaneously | — Pending |
| Dropdown-based ingredient entry | Structured input over freeform text for accuracy | — Pending |
| Built-in + custom ingredients | Common ingredients pre-loaded, user can add their own | — Pending |

---
*Last updated: 2026-02-20 after initialization*
