# Architecture Research

**Domain:** Cross-platform mobile drink recipe calculator (no persistence, no accounts)
**Researched:** 2026-02-20
**Confidence:** HIGH

## Standard Architecture

### System Overview

This app is a pure calculation tool — no backend, no server, no auth. The architecture is entirely client-side. The layering below reflects separation of concerns for a stateless calculation app running in Expo/React Native.

```
┌─────────────────────────────────────────────────────────────┐
│                      UI Layer (React Native)                  │
│                                                               │
│  ┌───────────────┐  ┌────────────────┐  ┌─────────────────┐  │
│  │ RecipeBuilder │  │  IngredientRow  │  │  ScalerControls │  │
│  │   (screen)    │  │  (component)   │  │   (component)   │  │
│  └───────┬───────┘  └───────┬────────┘  └────────┬────────┘  │
│          │                  │                     │           │
├──────────┴──────────────────┴─────────────────────┴───────────┤
│                  State / Logic Layer (Hooks)                   │
│                                                               │
│  ┌─────────────────┐  ┌──────────────────┐                    │
│  │  useRecipe      │  │  useUnitSystem   │                    │
│  │  (recipe state) │  │  (metric/imp     │                    │
│  │                 │  │   preference)    │                    │
│  └────────┬────────┘  └────────┬─────────┘                    │
│           │                   │                               │
├───────────┴───────────────────┴───────────────────────────────┤
│                    Logic Layer (Pure Functions)                │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │  scaler.ts   │  │ converter.ts │  │  ingredients.ts    │  │
│  │  (multiply   │  │  (unit math) │  │  (built-in list,   │  │
│  │   amounts)   │  │              │  │   lookup, search)  │  │
│  └──────────────┘  └──────────────┘  └────────────────────┘  │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

No server. No database. No external API. Everything lives in the app bundle.

### Component Responsibilities

| Component | Responsibility | Communicates With |
|-----------|----------------|------------------------|
| RecipeBuilder (screen) | Root layout; orchestrates the full recipe form | useRecipe hook, IngredientRow, ScalerControls, ResultDisplay |
| IngredientRow | Single ingredient line: amount input, unit dropdown, ingredient dropdown | RecipeBuilder (via callback props or hook) |
| ScalerControls | Drink count / people count inputs; triggers recalculation | useRecipe hook |
| ResultDisplay | Shows scaled output (all ingredients at target quantity) | useRecipe hook (reads scaled values) |
| UnitSystemToggle | Global metric/imperial preference toggle | useUnitSystem hook |
| IngredientPicker | Searchable dropdown over built-in ingredient list + user additions | ingredients.ts data, useRecipe hook |
| useRecipe (hook) | Owns the ingredient list state; delegates math to scaler.ts | scaler.ts, converter.ts |
| useUnitSystem (hook) | Owns metric/imperial preference; exposes conversion helpers | converter.ts |
| scaler.ts | Pure function: given base amounts + scale factor, returns scaled amounts | Called by useRecipe |
| converter.ts | Pure functions: unit conversion math, normalization, display formatting | Called by useRecipe, useUnitSystem |
| ingredients.ts | Static data: built-in ingredient list with default unit suggestions | Imported by IngredientPicker, useRecipe |

## Recommended Project Structure

```
src/
├── app/                        # Expo Router entry points (thin wrappers)
│   └── index.tsx               # Single route → RecipeBuilder screen
│
├── features/
│   └── recipe-builder/         # The entire app is one feature
│       ├── RecipeBuilderScreen.tsx   # Root screen component
│       ├── components/
│       │   ├── IngredientRow.tsx
│       │   ├── ScalerControls.tsx
│       │   ├── ResultDisplay.tsx
│       │   ├── IngredientPicker.tsx
│       │   └── UnitSystemToggle.tsx
│       └── hooks/
│           ├── useRecipe.ts          # Recipe state management
│           └── useUnitSystem.ts      # Metric/imperial preference
│
├── lib/
│   ├── scaler.ts               # Pure: scale ingredient amounts
│   ├── converter.ts            # Pure: unit conversion & normalization
│   └── ingredients.ts          # Static: built-in ingredient data
│
├── components/ui/              # Shared primitives (Button, Dropdown, NumericInput)
│   ├── Dropdown.tsx
│   ├── NumericInput.tsx
│   └── index.ts
│
└── constants/
    ├── units.ts                # Unit definitions, conversion factors
    └── theme.ts                # Colors, spacing
```

### Structure Rationale

- **Single feature folder:** The app is one screen doing one thing — a single `recipe-builder/` feature keeps everything cohesive without premature splitting.
- **lib/ for pure functions:** Calculation logic (scaler, converter) is decoupled from React entirely — easy to unit test with plain Jest, no component mounting needed.
- **hooks/ inside feature:** `useRecipe` and `useUnitSystem` are the only stateful layer; they orchestrate UI state by calling lib/ functions.
- **components/ui/ shared:** Reusable primitives (dropdowns, inputs) live separately from feature-specific layout components.
- **No backend directory:** This app has no server. Don't create one.

## Architectural Patterns

### Pattern 1: Pure Function Calculation Core

**What:** All math lives in `lib/` as pure TypeScript functions with no React imports. Hooks call these functions; components never call them directly.

**When to use:** Always, for all scaling math and unit conversion. This is the most important pattern in this app.

**Trade-offs:** Slight extra indirection (hook → lib function), but makes logic trivially testable and reusable.

**Example:**
```typescript
// lib/scaler.ts — no React, no hooks, no side effects
export function scaleAmount(baseAmount: number, scaleFactor: number): number {
  return baseAmount * scaleFactor;
}

export function computeScaleFactor(targetDrinks: number, baseDrinks: number): number {
  if (baseDrinks === 0) return 1;
  return targetDrinks / baseDrinks;
}

// lib/converter.ts
export function convertUnit(
  amount: number,
  fromUnit: Unit,
  toUnit: Unit
): number {
  // all conversions go through a canonical base unit (ml for volume, g for mass)
  const inBase = amount * UNIT_TO_BASE[fromUnit];
  return inBase / UNIT_TO_BASE[toUnit];
}

export function normalizeAmount(amount: number, unit: Unit): { amount: number; unit: Unit } {
  // e.g., 1500ml → 1.5L, 48 tsp → 1 cup
  // return the most human-readable form
}
```

### Pattern 2: Hook Owns State, Lib Owns Logic

**What:** `useRecipe` holds ingredient rows as state, but delegates all calculation to `scaler.ts`. The hook is the single source of truth for ingredient data; components are dumb consumers.

**When to use:** For all stateful operations — adding rows, updating amounts, changing units.

**Trade-offs:** Components become very thin (no logic); all testable logic lives in lib.

**Example:**
```typescript
// features/recipe-builder/hooks/useRecipe.ts
export function useRecipe() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [baseServings, setBaseServings] = useState(1);
  const [targetServings, setTargetServings] = useState(2);

  const scaleFactor = computeScaleFactor(targetServings, baseServings);

  const scaledIngredients = ingredients.map(ing => ({
    ...ing,
    scaledAmount: scaleAmount(ing.amount, scaleFactor),
  }));

  const addIngredient = () => setIngredients(prev => [...prev, emptyIngredient()]);
  const updateIngredient = (index: number, patch: Partial<Ingredient>) =>
    setIngredients(prev => prev.map((ing, i) => i === index ? { ...ing, ...patch } : ing));

  return { scaledIngredients, baseServings, targetServings, setBaseServings, setTargetServings, addIngredient, updateIngredient };
}
```

### Pattern 3: Static Ingredient Data as Typed Constants

**What:** The built-in ingredient list is a typed TypeScript array defined in `lib/ingredients.ts`, not fetched from any API or loaded from a database.

**When to use:** For this app (personal tool, no backend), static data is the right call. Keeps the app fast, offline-capable, and simple.

**Trade-offs:** Adding new ingredients requires a code update, but that's fine for a personal tool.

**Example:**
```typescript
// lib/ingredients.ts
export interface Ingredient {
  id: string;
  name: string;
  defaultUnit: Unit;
  category: 'spirit' | 'mixer' | 'juice' | 'syrup' | 'modifier' | 'other';
}

export const BUILT_IN_INGREDIENTS: Ingredient[] = [
  { id: 'vodka', name: 'Vodka', defaultUnit: 'oz', category: 'spirit' },
  { id: 'simple-syrup', name: 'Simple Syrup', defaultUnit: 'oz', category: 'syrup' },
  // ...
];
```

## Data Flow

### Recipe Builder — Primary Flow

```
User types into ScalerControls (target drink count)
    ↓
useRecipe.setTargetServings(n)
    ↓
computeScaleFactor(targetServings, baseServings)  [lib/scaler.ts]
    ↓
scaledIngredients = ingredients.map(scaleAmount)  [lib/scaler.ts]
    ↓
ResultDisplay re-renders with new scaledIngredients
```

### Ingredient Row Edit Flow

```
User picks ingredient from dropdown
    ↓
IngredientPicker → useRecipe.updateIngredient(index, { name, unit })
    ↓
Ingredient state updated in useRecipe
    ↓
scaledIngredients recomputed (useMemo or derived in render)
    ↓
IngredientRow + ResultDisplay re-render
```

### Unit Conversion Flow

```
User toggles metric/imperial in UnitSystemToggle
    ↓
useUnitSystem.setSystem('metric' | 'imperial')
    ↓
All display amounts pass through convertUnit() before rendering
    ↓
normalizeAmount() applied for human-readable output (1500ml → 1.5L)
```

### Key Data Flows

1. **Scale factor derivation:** targetServings / baseServings = scaleFactor; all ingredient amounts multiplied by scaleFactor. This is instantaneous — no async, no loading.
2. **Unit display:** Canonical storage is always in a base unit (e.g., ml or oz depending on input). Display layer converts to user-preferred units on render.
3. **Ingredient selection:** Built-in list is filtered in-memory on user input. Custom ingredients added by user are stored in component state (or Zustand if needed across sessions — but not required given no-persistence spec).

## Scaling Considerations

This is a personal tool with one user. Scaling is not a concern. The table below is included for completeness, but the recommendation is: build for one user, keep it simple.

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 1 user (current) | Everything in component state + lib functions. No state manager needed beyond useState. |
| Multi-user (future) | Add Zustand for cross-session custom ingredient persistence. MMKV for local storage. |
| Sync across devices (future) | Add a thin backend + sync layer. Not in scope. |

### Scaling Priorities

The app has no scaling concerns today. The only "scaling" that matters is adding more built-in ingredients or units over time — both are additive changes to `lib/ingredients.ts` and `constants/units.ts`.

## Anti-Patterns

### Anti-Pattern 1: Calculation Logic Inside Components

**What people do:** Put unit conversion math and scaling formulas directly inside JSX or component render functions.

**Why it's wrong:** Impossible to unit test without mounting the component. Logic couples to UI lifecycle. Any refactor of the component breaks the math.

**Do this instead:** All math in `lib/scaler.ts` and `lib/converter.ts` as pure functions. Components call hooks; hooks call lib functions.

### Anti-Pattern 2: Reaching for Redux or Complex State Management

**What people do:** Install Redux Toolkit or Zustand for the whole app because "state management is important."

**Why it's wrong:** This app has one screen and one feature. All state fits in `useState` inside `useRecipe`. Global state managers add boilerplate, complexity, and confusion for zero benefit at this scale.

**Do this instead:** `useState` in custom hooks. Lift state to the screen level if sibling components need it. Only reach for Zustand if/when the ingredient list needs to persist across sessions (and the spec says it doesn't).

### Anti-Pattern 3: Over-engineering the Ingredient Data Model

**What people do:** Create a relational schema with ingredient categories, density tables, tags, and aliases because "that's how recipe apps work."

**Why it's wrong:** This is a drink scaler, not a recipe library. Ingredients are just labels next to amounts. The only data the app needs is: name (display), default unit (suggestion), and ID (for deduplication).

**Do this instead:** A flat typed array in `lib/ingredients.ts`. Add fields only when a specific feature requires them.

### Anti-Pattern 4: Converting Units at Storage Time

**What people do:** When users switch from metric to imperial, convert all stored ingredient amounts in state to the new unit system.

**Why it's wrong:** Lossy rounding accumulates across conversions. Switching back and forth degrades precision. The original recipe input becomes unclear.

**Do this instead:** Store amounts in whatever unit the user entered (as-is). Apply conversion only at display/output time. Keep display logic and storage logic completely separate.

### Anti-Pattern 5: Making the App Stateful When it Doesn't Need to Be

**What people do:** Add session persistence, local history, "recent recipes," saved recipes — because recipe apps have those features.

**Why it's wrong:** The spec explicitly says "no persistence/accounts needed." Adding these features expands scope dramatically and adds libraries (MMKV, AsyncStorage, Zustand persist) with no user value.

**Do this instead:** Treat the app as a stateless calculator. Every session starts fresh. Add persistence only if explicitly requested later.

## Integration Points

### External Services

None. This app has no external dependencies at runtime.

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| None required | — | Fully offline, fully self-contained |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Screen ↔ Hook | Props / hook return values | useRecipe exposes state + setters; screen destructures and passes to children |
| Hook ↔ Lib | Direct function call | useRecipe calls scaler.ts and converter.ts functions directly — no abstraction needed |
| Component ↔ Component | Props only | IngredientRow receives amount/unit/name and callbacks — no shared state between siblings |
| UI ↔ Static Data | Direct import | IngredientPicker imports BUILT_IN_INGREDIENTS from lib/ingredients.ts; no fetching |

## Build Order Implications

The dependency graph dictates this build sequence:

1. **lib/ first** — `units.ts`, `converter.ts`, `scaler.ts`, `ingredients.ts` have no dependencies. Build and test these in isolation before any UI exists. This is the computational foundation.

2. **Primitive UI components** — `NumericInput`, `Dropdown` from `components/ui/`. These are pure presentational components. Build them with static props before wiring state.

3. **useRecipe + useUnitSystem hooks** — Build the state layer using the lib/ functions. Test hooks with `@testing-library/react-hooks`. No screen needed yet.

4. **IngredientRow** — Wire up a single row with the hook. This validates that the hook↔component boundary works correctly.

5. **ScalerControls + ResultDisplay** — Add the multiplier controls and output display. At this point the core calculation loop is complete.

6. **IngredientPicker** — The searchable dropdown for the built-in ingredient list. This is the most UX-complex component; build it last when the data layer is stable.

7. **RecipeBuilderScreen** — Compose all components into the final screen layout.

## Sources

- Expo official blog: folder structure best practices — https://expo.dev/blog/expo-app-folder-structure-best-practices (MEDIUM confidence — official source, pattern widely adopted)
- Obytes React Native Starter project structure — https://starter.obytes.com/getting-started/project-structure/ (MEDIUM confidence — widely referenced community standard)
- React official docs on custom hooks and pure functions — https://react.dev/learn/reusing-logic-with-custom-hooks (HIGH confidence — official)
- Zustand documentation and community articles on React Native state management — https://zustand.docs.pmnd.rs/ (HIGH confidence — official docs)
- WebSearch findings on recipe scaler app data models, unit conversion architecture — multiple sources, LOW-MEDIUM confidence on specifics
- Architecture pattern recommendations (pure function separation, hook-as-orchestrator) are well-established React patterns corroborated by multiple sources — MEDIUM-HIGH confidence

---
*Architecture research for: cross-platform mobile drink recipe calculator*
*Researched: 2026-02-20*
