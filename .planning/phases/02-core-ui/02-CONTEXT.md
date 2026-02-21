# Phase 2: Core UI - Context

**Gathered:** 2026-02-20
**Status:** Ready for planning

<domain>
## Phase Boundary

Single-screen app where users enter ingredient rows (amount, unit, name), set a "number of drinks" multiplier, and see scaled results in both metric and imperial units. Wires directly to the Phase 1 math engine (parseFraction, scaleAmount, convertUnit, normalize, formatAmount). No ingredient library, no persistence, no custom ingredients — those are later phases.

</domain>

<decisions>
## Implementation Decisions

### Claude's Discretion
User granted full discretion on all UI implementation decisions. Claude should make practical choices during research and planning for:

- **Screen layout** — arrangement of ingredient rows, scale control, and results on a single screen; density and spacing
- **Ingredient row interaction** — how adding, editing, and removing rows works; input method for amount, unit, and name fields
- **Scaled output display** — how dual-unit (metric + imperial) results appear per ingredient; fraction rendering approach (1/3 vs 0.33)
- **Empty and edge states** — fresh launch appearance, zero-ingredient state, unusual multiplier handling

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 02-core-ui*
*Context gathered: 2026-02-20*
