# Project Research Summary

**Project:** mike-program (Cross-platform mobile drink recipe calculator/scaler)
**Domain:** Mobile calculator app — beverages (cocktails, coffee, smoothies, teas)
**Researched:** 2026-02-20
**Confidence:** HIGH (stack), MEDIUM (features/pitfalls), HIGH (architecture)

## Executive Summary

This is a stateless, offline-first mobile calculator app built with Expo (React Native) that scales drink recipes by servings or people count. The research is consistent across all four domains: this is a well-understood problem with a narrow, clean scope. The right approach is a pure-function calculation core in TypeScript, thin React hooks as the state layer, and zero backend. Expo SDK 55 + NativeWind v4 + the `convert` npm package is the proven stack for this type of personal tool in 2026. The app should behave like a calculator, not a recipe platform — no persistence, no accounts, no server.

The single biggest differentiator in the market is covering all beverage categories (cocktails, coffee, smoothies, teas) simultaneously, while competitors focus on cocktails only. The second differentiator is showing metric and imperial output side by side rather than as a toggle. Both are achievable with low implementation complexity and no architectural constraints. The feature set for a useful v1 is small and well-defined.

The most dangerous risks are front-loaded: floating-point math in the scaling engine and the `oz` weight/volume ambiguity in the unit system must be resolved in Phase 1 before any UI is built. Both are classified as HIGH recovery cost if discovered late. Unit normalization (e.g., `16 tbsp → 1 cup`) and fraction display are also non-negotiable for the output to be practically useful — these must land in the same phase as the scaling engine, not as polish. Everything else is refinement.

## Key Findings

### Recommended Stack

Expo SDK 55 (React Native 0.83, TypeScript 5.9) is the unambiguous choice for a cross-platform mobile personal tool. New Architecture is mandatory from SDK 55 — there is no opting out, and the selected libraries are all compatible. NativeWind v4 (stable, requires Tailwind v3 and reanimated v3) provides Tailwind-style styling without runtime overhead. The `convert` npm package (v5.14.1, zero dependencies, updated weekly) handles standard unit math; bar-specific units (dashes, drops, barspoons) that `convert` doesn't cover require a ~30-line `barUnits.ts` wrapper. React `useState` with custom hooks is sufficient for all state management — no Zustand, no Redux.

See `.planning/research/STACK.md` for full version compatibility table and what NOT to use (React Native Paper has critical New Architecture bugs; `convert-units` is abandoned; NativeBase is deprecated).

**Core technologies:**
- Expo SDK 55 / React Native 0.83: App framework — TypeScript-first, zero native toolchain, iOS + Android from one codebase
- TypeScript 5.9 strict mode: Language — strict types catch unit math errors at compile time
- NativeWind v4: Styling — Tailwind utilities compiled ahead-of-time, no runtime bridge cost; requires reanimated v3 (NOT v4)
- `convert` v5.14.1: Unit conversion math — actively maintained, zero dependencies, fully typed; replaces abandoned `convert-units`
- React `useState` / custom hooks: State management — single screen, single feature, no global state needed

### Expected Features

Competitors (Cocktail Calculator Pro, MixMath, Batch Calc) all cover cocktails only, all require payment or freemium, and none scale by people — only by number of drinks. The market gap is a free, personal, multi-beverage calculator that shows both unit systems simultaneously. The built-in ingredient list breadth (covering coffee, smoothies, teas, not just spirits) is the primary competitive differentiation and requires no additional code complexity — it is a data concern, not a feature complexity concern.

See `.planning/research/FEATURES.md` for the full competitor feature matrix and anti-feature list.

**Must have (table stakes — v1):**
- Ingredient entry rows with amount, unit dropdown, ingredient picker — this IS the product
- Built-in ingredient list covering spirits, mixers, coffee, smoothies, teas — blank app is useless
- Scale by number of drinks (simple multiplier input) — core mechanic
- Dual metric + imperial output displayed simultaneously — explicit project requirement and real differentiator
- Unit normalization to practical amounts (16 tbsp → 1 cup) — raw math output is unusable
- Fraction display (1½ oz, not 1.5 oz) — expected by cooking/mixing tool users
- Add/remove ingredient rows dynamically — multi-ingredient recipes are the use case
- Offline operation — bar/kitchen environment, no network assumed

**Should have (competitive — v1.x):**
- Custom ingredient entry (local, no sync) — users encounter gaps in built-in list immediately
- Scale by number of people mode — natural framing for party planning; low complexity
- Non-scalable ingredient flag (garnish mode) — bartenders will notice garnish scaling is wrong
- Drinks-per-person ratio config — pairs with people mode

**Defer (v2+):**
- Category-organized ingredient picker — only needed when list grows beyond ~50 items
- Ingredient search/filter — same trigger
- Recipe import from text paste — nice DX feature but complex and unreliable

**Anti-features (do not build):**
- Recipe save/library, user accounts, cloud sync, ABV calculator, social sharing, step-by-step instructions, shopping list, nutritional info — all transform the calculator into a different product category

### Architecture Approach

This is a fully client-side app with no backend, no API calls, and no external dependencies at runtime. The architecture has three layers: a pure-function calculation core in `lib/` (no React imports), custom hooks that own state and delegate math to `lib/`, and thin React Native components that render hook data. This separation makes the scaling logic trivially unit-testable without component mounting.

The project structure is a single `features/recipe-builder/` folder (the app is one screen doing one thing), `lib/` for pure functions (`scaler.ts`, `converter.ts`, `ingredients.ts`), `components/ui/` for shared primitives, and `constants/` for unit definitions and theme. Static ingredient data lives as a typed TypeScript array in `lib/ingredients.ts` — no database, no fetching.

See `.planning/research/ARCHITECTURE.md` for the full component diagram, data flow diagrams, and anti-patterns.

**Major components:**
1. `lib/scaler.ts` + `lib/converter.ts` — pure functions: scaling math and unit conversion/normalization; no React; unit-testable in isolation
2. `useRecipe` hook — owns ingredient list state; delegates all math to lib/; single source of truth
3. `RecipeBuilderScreen` — root layout; composes all components; thin orchestrator with no business logic
4. `IngredientRow` / `IngredientPicker` — ingredient input UI; communicates only via props and hook callbacks
5. `ResultDisplay` + `ScalerControls` — output and multiplier UI; reads from useRecipe hook

**Build order (from architecture):** lib/ functions first → primitive UI components → hooks → IngredientRow → ScalerControls + ResultDisplay → IngredientPicker → RecipeBuilderScreen. Build the math core before any UI exists.

### Critical Pitfalls

The pitfalls research identified 4 critical issues and 2 UX pitfalls that block usability. Three of the critical pitfalls must be resolved in Phase 1 before the UI exists — recovery cost is HIGH if discovered late.

See `.planning/research/PITFALLS.md` for recovery strategies and the "Looks Done But Isn't" checklist.

1. **Floating-point arithmetic in scaling engine** — use `decimal.js` (or equivalent) for all scaling math; never raw JS `*` on floats; snap output to practical fractions. HIGH recovery cost if missed. Must be in Phase 1.
2. **`oz` ambiguity (weight vs. volume)** — define `fl oz` and `oz wt` as distinct units in the data model from day one. A single `oz` entry produces silent, invisible wrong conversions. HIGH recovery cost if missed. Must be in Phase 1.
3. **Unit normalization not applied after scaling** — build a mandatory normalization pass in the scaling pipeline (≥3 tsp → tbsp, ≥16 tbsp → cups, ≥1000 ml → L). This is the difference between a usable and unusable result. Must land in Phase 1/2, not as polish.
4. **Bitters/aromatics do not scale linearly** — expose a per-ingredient "non-linear" flag or display a warning when dashes/bitters are scaled by large factors. MEDIUM recovery cost; can be added in Phase 2 without architectural change.

## Implications for Roadmap

Based on the combined research, the dependency graph is clear: the math core must come before the UI, the unit system must be defined before any ingredient data is populated, and the normalization pipeline must be built before the results display is finalized. This produces a natural 3-phase structure.

### Phase 1: Foundation — Math Core and Unit System

**Rationale:** The architecture research explicitly dictates building `lib/` before any UI. The pitfalls research identifies three Phase 1 blockers (float precision, oz ambiguity, normalization) with HIGH recovery cost if deferred. Building the math core first means every subsequent phase stands on a tested foundation.

**Delivers:** A fully tested, headless calculation engine. No UI yet — but the entire business logic is correct, tested, and provably sound. Anyone can verify `scale(1/3 oz, 3x) === 1 fl oz` before a single component is written.

**Addresses (from FEATURES.md):** Unit system (metric + imperial + bar units), scaling math, unit normalization, fraction display logic — all as pure functions.

**Avoids (from PITFALLS.md):** Float data model (use decimal.js from start), oz ambiguity (define fl oz vs oz wt in constants/units.ts), normalization gap (build normalizer as part of scaler pipeline).

**Flags for research-phase:** No — standard TypeScript pure function patterns, well-documented. No phase research needed.

### Phase 2: Core UI — Ingredient Entry and Scaling Output

**Rationale:** With a tested math core, Phase 2 wires it to a working UI. The build order from ARCHITECTURE.md (primitive components → hooks → IngredientRow → ScalerControls → ResultDisplay) provides the exact sequence. This phase produces an app that is minimally usable for the core mechanic.

**Delivers:** A working single-screen app. User can enter ingredients, set a scale factor, and see normalized dual-unit output. This is the MVP — everything from the v1 "Launch With" list except the ingredient picker.

**Addresses (from FEATURES.md):** Dynamic ingredient rows, scale by drinks multiplier, dual metric+imperial simultaneous display, offline operation, fraction display, add/remove rows.

**Uses (from STACK.md):** Expo SDK 55, NativeWind v4, `convert` npm package, react-native-reanimated v3, @react-native-picker/picker.

**Avoids (from PITFALLS.md):** iOS decimal keyboard bug (use `keyboardType="decimal-pad"`), Android picker inconsistency (test on physical devices), performance trap of unmemorized scaling recalculation (wrap in useMemo from the start).

**Flags for research-phase:** No — patterns are established; picker behavior on iOS vs. Android is documented in PITFALLS.md.

### Phase 3: Ingredient Data and Picker

**Rationale:** The ingredient picker is the most UX-complex component and depends on the data layer being stable. Deferring it to Phase 3 means the data model (categories, default units, IDs) is locked before the UI is built against it. The FEATURES.md research warns that "retrofitting categories later is painful" — this phase must include category metadata in the data model even if the category-organized picker UI is deferred to v2.

**Delivers:** A fully functional v1. The built-in ingredient list covers cocktails, coffee, smoothies, teas, and mocktails. The IngredientPicker component is complete with search. The app is ready for personal daily use.

**Addresses (from FEATURES.md):** Built-in ingredient list (all beverage categories), ingredient picker with search, all-beverage coverage (primary market differentiator vs. cocktail-only competitors).

**Avoids (from PITFALLS.md):** Flat array without metadata (include category, defaultUnit, and scalingFlag fields from the start), case-sensitivity in ingredient lookup (normalize to lowercase before matching).

**Flags for research-phase:** No — data population is straightforward. The data model structure is defined in ARCHITECTURE.md. Writing ~100 ingredient records is content work, not research.

### Phase 4: v1.x Enhancements — People Mode and Garnish Handling

**Rationale:** These are the P2 features from FEATURES.md — high value, low complexity, and safe to add once the core is proven. The non-scalable ingredient flag (garnish mode) is specifically called out in PITFALLS.md as a medium-recovery-cost issue if discovered in user testing; addressing it in Phase 4 prevents that outcome.

**Delivers:** A complete v1.x release. Scale by people, drinks-per-person ratio, custom ingredient entry, and non-scalable garnish handling. The app is now meaningfully differentiated from every competitor.

**Addresses (from FEATURES.md):** Custom ingredient entry, scale by people mode, drinks-per-person ratio config, non-scalable ingredient flag.

**Avoids (from PITFALLS.md):** Bitters linear scaling warning (can be added as additive warning banner without architectural change, LOW recovery cost).

**Flags for research-phase:** No — all are additive features on a stable foundation. Standard patterns.

### Phase Ordering Rationale

- **Math before UI:** The architecture research (build order section) and pitfalls research (float precision, oz ambiguity — both HIGH recovery cost) both independently mandate this order. It is the most important dependency.
- **Unit system in Phase 1:** Cannot add ingredients or write conversion logic until `fl oz` vs `oz wt` is resolved in `constants/units.ts`. This is a foundation-level decision that ripples through everything.
- **Ingredient data in Phase 3, not Phase 2:** The picker is the most UX-complex component. Building it last (when the data model is stable and the hook/state layer is tested) avoids rework. The FEATURES.md dependency graph confirms this.
- **v1.x features in Phase 4:** Custom ingredients and people mode are P2 by research — genuinely valuable but not blocking the core mechanic. Keeping them out of Phase 2/3 keeps those phases focused.

### Research Flags

Phases with standard patterns (skip research-phase — deep research not needed):
- **Phase 1:** Pure TypeScript function patterns and decimal arithmetic are well-documented. The pitfalls research already identified the specific risks. No external API integration.
- **Phase 2:** Expo/React Native component patterns are official-documentation-level confidence. Keyboard type behavior and picker inconsistency documented in PITFALLS.md.
- **Phase 3:** Ingredient data is content, not engineering. Data model is specified in ARCHITECTURE.md.
- **Phase 4:** All features are additive on stable foundation. No new architectural concerns.

No phase requires a `/gsd:research-phase` call. All research was completed upfront and the domain is well-understood.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Expo SDK 55 sourced from official changelog; `convert` vs `convert-units` verified via npm; React Native Paper bug verified from GitHub issue #4454. All version compatibility entries sourced from official docs. |
| Features | MEDIUM | Competitor features verified from live App Store listings and live web app. User pain points from App Store reviews are LOW confidence (anecdotal). The anti-feature list is well-reasoned but not empirically validated. |
| Architecture | HIGH | Pure function/hook separation is established React best practice sourced from official React docs and multiple community standards. Component responsibilities and build order are straightforward for this scope. |
| Pitfalls | MEDIUM | Float precision and oz ambiguity sourced from production bug reports (HIGH). Bitters non-linear scaling sourced from practitioner sources (MEDIUM). iOS keyboard behavior from official Expo docs (HIGH). |

**Overall confidence:** HIGH

### Gaps to Address

- **Bar-specific unit coverage in `convert` package:** The STACK.md research flags that dashes, drops, and barspoons may not be in the `convert` npm package. The fallback is a `barUnits.ts` wrapper (~30 lines). Verify during Phase 1 implementation and write the wrapper if needed. Low risk either way.
- **Fraction rendering for thirds (1/3, 2/3):** PITFALLS.md flags that fraction renderers often approximate `0.333` instead of displaying named fractions. Validate during Phase 1 when implementing the fraction display function. The fix is algorithmic, not architectural.
- **`@react-native-picker/picker` visual inconsistency:** iOS renders a spinning wheel, Android renders a modal dialog. Plan for this in Phase 2 layout design. May require platform-specific styling or a custom dropdown component.
- **Ingredient list completeness:** The v1 built-in list must cover cocktails, coffee, smoothies, teas, and mocktails. This is a content gap, not a research gap — the list needs to be authored during Phase 3. Estimated ~80-120 ingredients to cover the categories meaningfully.

## Sources

### Primary (HIGH confidence)
- https://expo.dev/changelog/sdk-55-beta — SDK 55 features, New Architecture mandatory, Legacy Architecture removed
- https://docs.expo.dev/guides/new-architecture/ — New Architecture always-on from SDK 55
- https://www.npmjs.com/package/convert — `convert` v5.14.1, zero dependencies, actively maintained
- https://github.com/callstack/react-native-paper/issues/4454 — React Native Paper New Architecture blockers
- https://www.nativewind.dev/docs/getting-started/installation — NativeWind v4 install, Tailwind v3 requirement
- https://react.dev/learn/reusing-logic-with-custom-hooks — custom hook patterns (official)
- https://reactnative.dev/docs/performance — re-render and JS thread pitfalls (official)
- https://docs.expo.dev/versions/latest/sdk/picker/ — iOS/Android picker inconsistency (official)
- https://github.com/mealie-recipes/mealie/issues/3830 — float display bug in production recipe scaler

### Secondary (MEDIUM confidence)
- https://apps.apple.com/us/app/cocktail-calculator-pro/id6751190590 — competitor feature analysis
- https://apps.apple.com/us/app/mixmath-cocktail-calculator/id6751429902 — competitor feature analysis
- https://www.batchcalc.com/ — competitor feature analysis (live product)
- https://jeffreymorgenthaler.com/the-batch-cocktail-calculator/ — bitters non-linear scaling guidance
- https://expo.dev/blog/expo-app-folder-structure-best-practices — folder structure patterns
- https://starter.obytes.com/getting-started/project-structure/ — community standard project structure
- https://reactnative.dev/blog/2025/12/10/react-native-0.83 — RN 0.83 release notes

### Tertiary (LOW confidence)
- Google Play / App Store reviews — user pain point anecdotes (needs validation with actual users)
- https://www.luciq.ai/blog/flutter-vs-react-native-guide — Flutter vs RN comparison (editorial)

---
*Research completed: 2026-02-20*
*Ready for roadmap: yes*
