# Feature Research

**Domain:** Drink recipe calculator / scaler — mobile app
**Researched:** 2026-02-20
**Confidence:** MEDIUM (ecosystem verified via multiple live app reviews + App Store descriptions; this app intentionally narrows scope vs. competitors, so some findings need filtering for context)

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Ingredient entry: amount + unit + name | Core mechanic — no calculator without it | LOW | Dropdown for unit is standard; ingredient name can be dropdown or text |
| Scaling by number of servings/drinks | Primary use case — the whole point of the tool | LOW | Multiplier input, real-time update of all ingredients |
| Metric + Imperial output simultaneously | Users are split on unit preference; bartenders and home users differ | MEDIUM | Must show both or let user toggle; simultaneous display is the differentiator here |
| Unit normalization to practical amounts | Raw math produces "0.0625 cups" — useless in practice | MEDIUM | Convert to nearest sensible unit: tsp, tbsp, oz, ml, etc. Competitors do this; missing it feels broken |
| Multiple ingredients per recipe | Recipes have 3-10+ ingredients; single-ingredient scaling is not useful | LOW | Dynamic add/remove rows |
| At least one pre-loaded ingredient list | Users expect common items to exist; typing "vodka" from scratch every time is friction | LOW-MEDIUM | Must cover spirits, mixers, syrups, citrus, coffee, dairy, fruit, tea, garnishes |
| Clear, readable result display | Scaled output must be immediately usable — no mental math required | LOW | Large font, clean layout, fractional display where appropriate (e.g., 1½ oz) |
| Works without account/login | Calculator-type tools that require login feel wrong; users expect instant access | LOW | No auth needed for this scope |
| Works offline | Mobile kitchen/bar use — network not always available | LOW | Local ingredient list, no API calls needed |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valued.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Scale by number of people (not just drinks) | Natural framing for party planning — "I have 8 guests" vs "I need 8 drinks" | LOW | Simple multiplier; "people" mode uses configurable drinks-per-person ratio (default: 1) |
| User-added custom ingredients | Pre-built list never covers everything; custom syrup brands, specialty ingredients, etc. | LOW-MEDIUM | Simple text + unit entry, stored locally; no sync needed |
| Smart fraction display | "1½ oz" reads better than "1.5 oz"; "¾ cup" vs "0.75 cup" | MEDIUM | Round to nearest 1/8 for cooking fractions; bartending traditionally uses 1/4 increments |
| All beverage categories, not just cocktails | Competitors focus on cocktails; coffee, smoothies, teas, mocktails are underserved | LOW | Ingredient list organized by category; no feature change needed — just data breadth |
| Garnish / non-scalable ingredient flag | Garnishes (citrus twist, cherry) don't scale linearly; 1 garnish per drink regardless of batch | MEDIUM | Ingredient type toggle: "scalable" vs "per-drink fixed"; shows non-scaled note in output |
| Drinks-per-person ratio adjustment | Default 1 drink/person; let user set 2 for cocktail party, 0.5 for tasting | LOW | Simple config field visible when "people" scaling mode is active |
| Category-organized ingredient picker | Searching a flat list of 200 ingredients is painful; grouped by spirit/mixer/juice/sweetener etc. | MEDIUM | Requires ingredient data to be structured with categories |
| Input validation with helpful errors | "You entered 0 oz" or "No ingredients added" guides rather than silently breaks | LOW | Small lift, high quality-of-life impact |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems. This project is a calculator, not a platform.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Recipe save/library | Users want to recall favorite recipes | Requires persistence, storage layer, UI for list management; transforms "quick calculator" into "recipe app" — completely different product | Copy-to-clipboard of scaled result; user saves externally |
| User accounts / cloud sync | "Access recipes on multiple devices" | Adds auth, backend, sync complexity; the PROJECT.md explicitly rules this out; misaligns with personal tool use case | Local-only storage is fine for personal tool |
| ABV calculator / dilution tracking | Cocktail Calculator Pro and batch tools include this | Cocktail-specific; breaks the multi-beverage framing; adds UI complexity for a niche need | Separate dedicated tool exists (jeffreymorgenthaler.com) |
| Social sharing / recipe cards | "Share my recipe" | Requires image generation or share formatting; scope creep that delays core; MixMath's shareable recipe cards are a pro feature for a reason | Screenshot or manual copy is sufficient for personal tool |
| Step-by-step preparation instructions | Users see it in recipe apps | Not a calculator feature; requires per-recipe content authoring; explicit PROJECT.md exclusion | Link to web search or keep it out |
| Shopping list generation | "I'm making this for a party" | Requires list management UI, persistence; different mental model from calculator; explicit PROJECT.md exclusion | User can screenshot the scaled ingredient list |
| Nutritional information | Calorie/macro-aware users ask for this | Requires nutritional database per ingredient, per-unit values, complex math; heavy data maintenance; not the app's purpose | Use a dedicated nutrition app |
| "What can I make?" / inventory mode | Some cocktail apps let you enter what you have | Inverts the app model (browse → select vs. enter → scale); requires full recipe database, not just ingredient list | Separate use case — different product category |
| Timer / shake duration | Perfect Drink PRO includes shake/stir timers | Preparation helper, not a calculator; irrelevant for coffee, smoothies, teas; adds UI noise | Built into phone timer; not worth the complexity |

---

## Feature Dependencies

```
[Ingredient Entry Row]
    └──requires──> [Unit Dropdown]
    └──requires──> [Ingredient Picker] ──requires──> [Built-in Ingredient List]
                                                            └──enhanced by──> [Custom Ingredient Entry]
                                                            └──enhanced by──> [Category Organization]

[Scaling Output]
    └──requires──> [Ingredient Entry: at least 1 row with amount + unit]
    └──requires──> [Scale Factor Input] ──requires──> [Scaling Mode: by drinks OR by people]
    └──enhanced by──> [Unit Normalization]
    └──enhanced by──> [Fraction Display]
    └──enhanced by──> [Dual Unit Display (metric + imperial)]

[Scaling Mode: by people]
    └──enhanced by──> [Drinks-per-person ratio config]

[Non-scalable Ingredient Flag]
    └──requires──> [Ingredient Entry Row]
    └──enhances──> [Scaling Output] (garnish rows shown as "1 per drink" not multiplied)

[Custom Ingredient Entry]
    └──requires──> [Local storage]
    └──conflicts with──> [Cloud sync] (out of scope)
```

### Dependency Notes

- **Ingredient Entry requires Unit Dropdown:** Unit selection drives the normalization math; you cannot normalize output without knowing input unit.
- **Scaling Output requires Scale Factor Input:** No output until user has set a multiplier. The UI should nudge toward this (e.g., default to 2 drinks on load).
- **Unit Normalization enhances Scaling Output:** This is a processing step applied to the raw math result before display. It does not add UI — it's backend logic.
- **Category Organization enhances Ingredient Picker:** This is a data structure concern; the ingredient list needs category metadata for the picker to group items. Build this into the data model early — retrofitting categories later is painful.
- **Non-scalable Ingredient Flag conflicts with simple "multiply everything" approach:** Implementing this means the scaling logic must handle two types of rows differently. Adds code complexity but is genuinely valuable for cocktail use (garnishes, bitters dashes).

---

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to validate the concept and be actually useful.

- [ ] Ingredient entry: dynamic rows with amount, unit dropdown, ingredient name picker — why essential: this IS the product
- [ ] Built-in ingredient list covering cocktails, coffee, smoothies, teas — why essential: blank app is useless; pre-loaded data is the value
- [ ] Scaling input: by number of drinks (simple multiplier) — why essential: core mechanic
- [ ] Dual output display: metric + imperial side by side — why essential: explicit project requirement, real user value
- [ ] Unit normalization: output in practical, readable amounts — why essential: raw math output is unusable; this is what makes it better than a spreadsheet
- [ ] Fraction display: 1½ oz not 1.5 oz — why essential: low cost, high polish; users expect this from a cooking/mixing tool
- [ ] Add/remove ingredient rows dynamically — why essential: multi-ingredient recipes are the use case
- [ ] Offline operation — why essential: bar/kitchen environment

### Add After Validation (v1.x)

Features to add once core is working and app is in use.

- [ ] Custom ingredient entry — trigger: user encounters ingredient not in built-in list (will happen immediately)
- [ ] Scale by number of people mode — trigger: "I have 8 guests" is a natural framing; low complexity add
- [ ] Non-scalable ingredient flag (garnish mode) — trigger: cocktail users will notice garnish scaling is wrong
- [ ] Drinks-per-person ratio config — trigger: add when "by people" mode is added

### Future Consideration (v2+)

Features to defer until core is proven stable and worth extending.

- [ ] Category-organized ingredient picker — defer: requires structured ingredient data model; significant UX work; add when ingredient list grows large enough to need it
- [ ] Ingredient search/filter within picker — defer: only needed once list is large (50+ items)
- [ ] Import recipe from text/paste parsing — defer: nice DX feature but complex to implement reliably across formats

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Ingredient entry rows (amount + unit + name) | HIGH | LOW | P1 |
| Built-in ingredient list | HIGH | MEDIUM | P1 |
| Scale by drinks multiplier | HIGH | LOW | P1 |
| Dual metric + imperial output | HIGH | MEDIUM | P1 |
| Unit normalization | HIGH | MEDIUM | P1 |
| Fraction display | MEDIUM | LOW | P1 |
| Offline operation | HIGH | LOW | P1 |
| Custom ingredient entry | HIGH | LOW-MEDIUM | P2 |
| Scale by people mode | MEDIUM | LOW | P2 |
| Non-scalable ingredient flag | MEDIUM | MEDIUM | P2 |
| Drinks-per-person ratio config | LOW | LOW | P2 |
| Category-organized ingredient picker | MEDIUM | MEDIUM | P3 |
| Ingredient search/filter | MEDIUM | LOW | P3 |
| Recipe import from text | LOW | HIGH | P3 |

**Priority key:**
- P1: Must have for launch — app doesn't work without it
- P2: Should have — add in first iteration after core works
- P3: Nice to have — future consideration

---

## Competitor Feature Analysis

| Feature | Cocktail Calculator Pro | MixMath | Batch Calc (batchcalc.com) | Our Approach |
|---------|------------------------|---------|---------------------------|--------------|
| Scale by servings | Yes (2-100+) | Yes (1-100) | Yes | Yes |
| Scale by people | No | No | No | Yes (differentiator) |
| Metric + imperial | Yes (toggle) | Yes (oz/cups/tbsp/ml) | Yes (oz/ml/L/gal) | Both simultaneously |
| Unit normalization | Yes | Yes (smart rounding) | Yes (fractions) | Yes |
| Built-in recipe library | Yes (120+ cocktails) | Yes (150+ cocktails) | No (freeform entry) | No (calculator, not library) |
| Custom ingredients | Yes (Pro unlock) | Yes (up to 5) | Yes (freeform) | Yes, unlimited local |
| Non-scalable garnish handling | No | Yes | No | Yes (v1.x) |
| ABV / dilution calculator | Yes | No | Yes | No (out of scope) |
| Mocktails / non-alcohol | No (cocktails only) | Yes (40+ mocktails) | No | Yes (all beverage types) |
| Coffee / smoothies / tea | No | No | No | Yes (differentiator) |
| Offline | Yes | Assumed yes | No (web tool) | Yes |
| Account required | No | No | No | No |
| Free | No (paid) | No (freemium) | Yes | N/A (personal tool) |

---

## Sources

- Cocktail Calculator Pro App Store listing: https://apps.apple.com/us/app/cocktail-calculator-pro/id6751190590 (HIGH confidence — direct App Store description)
- MixMath App Store listing: https://apps.apple.com/us/app/mixmath-cocktail-calculator/id6751429902 (HIGH confidence — direct App Store description)
- Batch Cocktail Calculator: https://www.batchcalc.com/ (HIGH confidence — live product, fetched directly)
- Jeffrey Morgenthaler's calculators: https://jeffreymorgenthaler.com/all-of-my-free-calculators-in-one-place/ (MEDIUM confidence — authoritative bartending resource)
- Unit normalization patterns: https://rendersnail.com/tools/portion-master and https://myrecipescaler.com/ (MEDIUM confidence — multiple independent tools agree on fraction rounding approach)
- User complaints about cocktail apps: Google Play / App Store reviews via WebSearch (LOW confidence — anecdotal, single sources)
- Coffee calculator ecosystem: https://baristalife.co/blogs/blog/coffee-recipe-calculator-app (MEDIUM confidence — category survey)
- Barmetrix dilution guide: https://www.barmetrix.com/blog/cocktail-calculator (MEDIUM confidence — industry-focused source)

---
*Feature research for: Drink recipe calculator / scaler mobile app*
*Researched: 2026-02-20*
