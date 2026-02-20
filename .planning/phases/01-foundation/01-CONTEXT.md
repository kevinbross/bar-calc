# Phase 1: Foundation - Context

**Gathered:** 2026-02-20
**Status:** Ready for planning

<domain>
## Phase Boundary

Math engine, unit system, and decimal-safe arithmetic — all pure functions. No UI. The calculation engine must correctly scale ingredients, distinguish fl oz from oz wt, and normalize results into practical units. Ready to wire up in Phase 2.

</domain>

<decisions>
## Implementation Decisions

### Normalization rules
- Always step up to larger units, even when the result isn't a clean number (12 tsp → 4 tbsp, 10 tsp → 3.33 tbsp)
- Display awkward step-ups as decimals in the larger unit (3.33 tbsp), not mixed units or fractions
- Step-up applies to both directions of the chain (tsp → tbsp → cup → ...)

### Claude's Discretion
- Step-up ceiling — how far up the chain to normalize (cup vs quart vs beyond). Pick what's sensible for drink recipes
- Metric normalization — whether to apply step-up logic to metric units (ml → cl → L) or keep the original metric unit. Choose the approach that produces the most practical results
- Decimal precision / rounding rules for display

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-foundation*
*Context gathered: 2026-02-20*
