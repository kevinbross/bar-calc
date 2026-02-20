# Pitfalls Research

**Domain:** Cross-platform mobile drink recipe calculator/scaler
**Researched:** 2026-02-20
**Confidence:** MEDIUM — core math and UX pitfalls are well-documented across community sources and verified against multiple independent bartending/culinary resources; React Native specifics verified against official docs and GitHub issues.

---

## Critical Pitfalls

### Pitfall 1: Floating Point Arithmetic Produces Unreadable Output

**What goes wrong:**
Scaling a recipe multiplies ingredient quantities using standard JavaScript floating-point math, producing outputs like `0.600000000000001 tbsp` or `2.3333333 oz`. This is not a display bug — it is a data model bug. The underlying number is wrong before display even happens.

**Why it happens:**
Developers reach for `ingredient.amount * scaleFactor` because it seems correct. It produces the right magnitude but an unusable precision. The issue is compounded when ingredients start as fractions (e.g., `1/3 oz`) that must be parsed to floats before math, then converted back for display.

**How to avoid:**
Use a decimal arithmetic library (e.g., `decimal.js`) for all scaling math — never raw JavaScript `*`. After computation, snap results to a set of practical kitchen fractions (1/8, 1/4, 1/3, 1/2, 2/3, 3/4) or sensible decimal places (tenths for grams/ml). Never display a number with more than 2 significant decimal places to the user.

**Warning signs:**
- Any ingredient quantity stored as a float in state
- Scaling math written as `qty * factor` without a decimal library
- Display component showing raw numbers without a formatting step

**Phase to address:**
Data model and scaling engine — before any UI work is done on ingredient display. Retrofitting display-level fixes onto a float-based data model is a trap; the fix must be in the calculation layer.

---

### Pitfall 2: "oz" Ambiguity — Weight vs. Volume

**What goes wrong:**
The unit label `oz` appears in both fluid ounces (volume) and weight ounces (mass). They are not interchangeable. 1 cup of flour weighs ~4.5 oz by weight but is 8 fl oz by volume. An ingredient list that mixes both interpretations under a single `oz` label will produce silently wrong conversions — no error is thrown, the numbers just lie.

**Why it happens:**
Developers building a unit dropdown naturally write one entry labeled `oz`. Users add ingredients in both weight-oz (a spirit measured by pour weight) and volume-oz (standard cocktail jigger measurements). The app conflates them.

**How to avoid:**
Distinguish `fl oz` (volume) and `oz` (weight) as separate units in the data model from day one. In the UI, label them explicitly: `fl oz` and `oz wt`. For a drink recipe calculator, most liquid ingredients use `fl oz`; the unit should default to `fl oz` not generic `oz`. Never allow unit conversion between volume and weight without an explicit density table.

**Warning signs:**
- A single `oz` option in the unit dropdown
- Any conversion logic that treats `oz` as both weight and volume
- No explicit `fl oz` label in the unit list

**Phase to address:**
Unit system design — the very first phase that defines units. Cannot be patched later without a data migration.

---

### Pitfall 3: Bitters and Strongly Aromatic Ingredients Do Not Scale Linearly

**What goes wrong:**
The app scales every ingredient by the same multiplier. For most ingredients (spirits, juice, syrup) this is correct. For bitters, aromatic tinctures, and highly concentrated flavoring agents, it is wrong. A batch of 10 cocktails does not need 10x the bitters — it needs roughly 5x, because aromatic compounds intensify and integrate over time in a batch. Apps that apply naive linear scaling will produce batches that are undrinkably bitter.

**Why it happens:**
Linear scaling is the obvious, safe default. Non-linear ingredient behavior is domain knowledge that developers without bartending experience do not know to handle.

**How to avoid:**
Either (a) expose a "non-linear" flag per ingredient so the user can manually manage these, or (b) clearly display a warning when the calculated batch includes bitters/dashes-unit ingredients at high scale factors. The warning should read something like: "Bitters and aromatics may not scale linearly — taste and adjust." Do not silently compute and display a potentially wrong value as authoritative.

**Warning signs:**
- No ingredient-type concept in the data model (all ingredients treated identically)
- No warnings on scale results for small-unit/concentrated ingredients
- Bitters listed in `dashes` and multiplied by a 10x factor without caveat

**Phase to address:**
Scaling engine and ingredient data model. The flag or warning mechanism should be built when the ingredient data model is designed, before the UI is completed.

---

### Pitfall 4: Unit Normalization Not Applied After Scaling

**What goes wrong:**
A recipe calls for 2 tbsp of lemon juice. Scaled to 8 servings, the result is 16 tbsp — which is 1 cup, but the app displays `16 tbsp`. The user must mentally convert. At larger scales this becomes worse: `192 tsp` instead of `4 cups`. The app is technically correct but practically useless.

**Why it happens:**
Normalization is an afterthought. Developers implement scaling math, see the numbers are correct, and ship. Converting `48 tsp → 1 cup` requires a unit hierarchy lookup that feels like scope creep.

**How to avoid:**
Build a unit normalization pass as a mandatory final step in the scaling pipeline. After computing `scaledAmount`, run it through a normalizer that upgrades to the next practical unit when a threshold is crossed: `≥3 tsp → tbsp`, `≥16 tbsp → cups`, `≥4 cups → quarts`, `≥1000 ml → L`. This normalizer is not optional — it is the difference between a usable and unusable output.

**Warning signs:**
- Scaling results displayed in the same unit as the input with no normalization step
- Test cases that don't include large scale factors (e.g., 10x, 20x)
- No unit hierarchy table in the codebase

**Phase to address:**
Scaling engine. Must be built before the results display UI is finalized.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Store ingredient quantities as raw JS floats | No extra library needed | Floating point display errors throughout the app, hard to fix without data migration | Never — use a decimal-safe representation from the start |
| Single `oz` unit for both weight and volume | Simpler dropdown | Silent wrong conversions that are invisible to the user | Never for a unit-conversion tool |
| Skip unit normalization, display raw scaled value | Saves a few hours of work | Unusable output at scale factors >3x | Never — normalization is core to the tool's purpose |
| Hardcode the built-in ingredient list as a flat array | Fast to build | Cannot add metadata (non-linear flag, density, default unit) without a rewrite | Only acceptable in a throwaway prototype |
| Use React state only (no memoization) for live scaling recalculation | Simple code | Input lag on older Android devices with many ingredients | Acceptable in MVP, but budget time to add `useMemo` if lag appears |

---

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| iOS numeric keyboard | Using `type="number"` or `keyboardType="number-pad"` which may not show decimal point on iOS | Use `keyboardType="decimal-pad"` in React Native; test on a real device, not Simulator, where keyboard behavior differs |
| Android numeric keyboard | `keyboardType="numeric"` shows a decimal point on some Android versions but not all | Always test on a physical Android device; fallback to a custom numeric input if platform inconsistency appears |
| `@react-native-picker/picker` | Assuming iOS and Android produce visually identical picker UIs | They do not — iOS renders an inline spinning wheel, Android opens a modal dialog. Plan for this in layout; test both |
| AsyncStorage (if any state is ever persisted) | Writing complex nested objects directly | Serialize/deserialize explicitly; nested object mutations do not trigger updates |

---

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Recomputing all scaled quantities on every keystroke without memoization | Sluggish input on Android mid-range devices | Wrap scaling computation in `useMemo`, debounce the multiplier input | With 10+ ingredients on an older Android device |
| Re-rendering entire ingredient list on any state change | Visible lag when adding/removing ingredients | Memoize individual ingredient row components with `React.memo` | With 15+ ingredients in the list |
| Parsing the built-in ingredient list from a large JSON on every render | Slow app launch or screen transitions | Load and memoize the ingredient list once at app start (module-level constant or context) | Not a concern at small list sizes; becomes noticeable at 500+ items |

---

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Trusting raw user input for ingredient names without length limits | Very long strings break layout on older devices | Cap ingredient name length at 80 characters in input validation |
| Accepting any numeric value for amount without range validation | A user entering `999999` servings produces nonsensical output | Cap scale factor input (e.g., max 200 servings); display a sensible maximum |
| Storing custom ingredients without sanitizing before display | XSS risk is low in React Native (no browser DOM), but component rendering errors are possible with unexpected characters | Strip or escape special characters on input if rendering in a WebView component at any point |

Security risk is LOW for this domain — it is a local calculator with no network calls and no user accounts. Standard input validation is sufficient.

---

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Displaying scaled quantities as long decimals (e.g., `2.6666 tbsp`) | User cannot measure this with any kitchen tool | Snap to nearest practical fraction or convert to next unit (e.g., `2 tbsp + 2 tsp`) |
| Making the multiplier input a text field that requires typing | Friction for the core action of the app | Make the multiplier a stepper/spinner for integer servings with a text field fallback for custom values |
| Presenting all units in a flat alphabetical list | User has to scroll past grams to find tbsp in a drink recipe | Group units by type (volume vs. weight) in the dropdown; put most-used drink units (oz, ml, cl, dash, tsp) at the top |
| No visual distinction between metric and imperial units in the list | User accidentally selects wrong unit class | Use section headers or icons to distinguish metric vs. imperial in the unit dropdown |
| Allowing unit changes after an amount is entered without a clear conversion prompt | User changes `oz` to `ml` expecting the number to auto-convert, but it doesn't | Either auto-convert the value when the unit changes (preferred), or clearly indicate the value has not been converted |
| Requiring exact ingredient name matches for built-in ingredient lookups | Custom ingredient "lime juice" doesn't match built-in "Lime Juice" | Normalize ingredient names to lowercase before matching; use fuzzy search for autocomplete |

---

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Unit system:** Often missing explicit `fl oz` vs `oz wt` distinction — verify both exist as separate selectable units
- [ ] **Scaling output:** Often shows raw decimal results — verify a normalization pass runs after every scaling computation
- [ ] **Custom ingredients:** Often stores correctly but does not persist across app restarts — verify AsyncStorage or equivalent is wired up if persistence is required (or explicitly document that it is not)
- [ ] **Bitters/dash ingredients:** Often scaled linearly without warning — verify a non-linear warning appears when scaling small-unit concentrated ingredients by large factors
- [ ] **iOS decimal entry:** Often broken when using `number-pad` keyboard type — verify decimal point entry works on a real iOS device
- [ ] **Unit normalization:** Often missing the reverse direction — verify that very small scaled amounts also normalize down (e.g., `0.25 tbsp → 3/4 tsp`)
- [ ] **Fraction display:** Often reverts to `0.333` for third-fractions — verify the fraction renderer handles 1/3 and 2/3 as named fractions, not approximated decimals

---

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Float data model discovered after UI is built | HIGH | Introduce decimal.js, add a serialization/deserialization layer, audit every calculation path, regression-test all scaling outputs |
| `oz` ambiguity discovered after ingredient data is populated | HIGH | Add a `unitType` field to ingredient model, run a migration script to tag existing ingredients, update all conversion logic |
| No unit normalization, discovered when testing large batches | MEDIUM | Unit normalization is an additive post-processing step — add it after the scaling function without touching the data model |
| Bitters scaling issue discovered during user testing | LOW | Add a `flag` field to affected ingredients and a warning banner in results — does not require architectural change |
| iOS decimal keyboard issue discovered during device testing | LOW | Change `keyboardType` prop — one line fix, no data model impact |

---

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Floating point arithmetic | Phase 1 (Data model + scaling engine) | Unit test: scale `1/3 oz` by 3x, assert result is `1 oz` not `0.9999999 oz` |
| `oz` weight vs. volume ambiguity | Phase 1 (Unit system design) | Verify `fl oz` and `oz wt` are distinct units in the data model; no single `oz` entry |
| Non-linear bitters scaling | Phase 1 or 2 (Scaling engine + ingredient model) | Verify a warning is displayed when dashes/bitters ingredients are scaled by >5x |
| Unit normalization missing | Phase 2 (Scaling engine output) | Test: 2 tbsp scaled 10x displays as `1.25 cups`, not `20 tbsp` |
| iOS decimal keyboard bug | Phase 2 or 3 (Input components) | Manual test on physical iPhone: enter `1.5` into amount field |
| Unreadable decimal output | Phase 2 (Results display) | Snapshot test: scaling outputs never contain more than 1 decimal place for volume units |
| Unit dropdown UX confusion | Phase 3 (UI polish) | User test: find `fl oz` in under 3 seconds on a fresh screen |

---

## Sources

- [The Batch Cocktail Calculator — Jeffrey Morgenthaler](https://jeffreymorgenthaler.com/the-batch-cocktail-calculator/) — bitters non-linear scaling guidance (MEDIUM confidence — practitioner source)
- [Candra Drinks — Batching Cocktails](https://candradrinks.com/cocktail-techniques/batch/) — dilution and aromatic scaling pitfalls (MEDIUM confidence — practitioner source)
- [Cocktails & Bars — Dilution for Pre-Batched Cocktails](https://cocktailsandbars.com/how-to-calculate-dilution-for-pre-batched-cocktails/) — dilution factor mistakes (MEDIUM confidence)
- [Mealie Recipe App — GitHub Issue #3830](https://github.com/mealie-recipes/mealie/issues/3830) — floating point display bug in production recipe scaler (HIGH confidence — primary source bug report)
- [Alibaba Product Insights — AI Recipe Scaler Decimal Output](https://www.alibaba.com/product-insights/why-is-my-ai-recipe-scaler-turning-2-tbsp-butter-into-2-3333333-tbsp-and-how-to-force-sensible-rounding) — `2.3333` tbsp display problem (MEDIUM confidence)
- [CSS-Tricks — Finger-Friendly Numerical Inputs](https://css-tricks.com/finger-friendly-numerical-inputs-with-inputmode/) — iOS/Android keyboard type differences (MEDIUM confidence — verified against React Native docs)
- [KitchenCalculator.app — Fluid Ounces vs Weight Ounces](https://kitchencalculator.app/blog/why-fluid-ounces-are-not-weight-ounces-a-kitchen-guide.html) — oz ambiguity documentation (MEDIUM confidence)
- [React Native Performance Docs](https://reactnative.dev/docs/performance) — re-render and JS thread pitfalls (HIGH confidence — official docs)
- [Expo Picker Documentation](https://docs.expo.dev/versions/latest/sdk/picker/) — iOS/Android picker inconsistency (HIGH confidence — official docs)
- [PUNCH — A Better Way to Batch a Cocktail](https://punchdrink.com/articles/better-way-batch-cocktail/) — bitters and aromatic scaling (MEDIUM confidence — practitioner source)

---
*Pitfalls research for: Cross-platform mobile drink recipe calculator/scaler*
*Researched: 2026-02-20*
