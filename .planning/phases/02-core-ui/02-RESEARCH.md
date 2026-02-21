# Phase 2: Core UI - Research

**Researched:** 2026-02-20
**Domain:** Expo SDK 55 + NativeWind v4 + React Native component patterns (single-screen ingredient scaler UI)
**Confidence:** HIGH (setup procedures, NativeWind config), MEDIUM (Picker library choice, fraction rendering approach)

---

## Summary

Phase 2 adds an Expo project on top of the Phase 1 math engine. The stack (Expo SDK 55 + NativeWind v4) was decided in Phase 1, so this research focuses on the setup mechanics and UI component decisions that are fully within Claude's discretion.

The biggest setup risk is NativeWind v4 configuration — three config files must all be correct simultaneously (babel.config.js, metro.config.js, tailwind.config.js) and the cache must be cleared after any config change. This is the most common failure point documented in the ecosystem. The official NativeWind docs provide the exact configuration.

For the ingredient row UI, `@react-native-picker/picker` is the official Expo-supported picker. The ingredient row design (amount TextInput + unit Picker + name TextInput) maps cleanly onto React Native primitives. State is managed with `useState` arrays. The dual-unit output display is a read-only section that consumes the Phase 1 `normalize()` and `formatAmount()` functions directly.

**Primary recommendation:** Use `create-expo-app` with TypeScript to scaffold the project, then layer in NativeWind v4 using the exact config steps from official docs. Use `@react-native-picker/picker` for unit selection. Use `ScrollView` (not `FlatList`) for the ingredient list because the list is short and bounded by cocktail recipe sizes. Display decimal amounts as plain decimals (e.g., "0.3 cup") — not fractions — to keep the display code simple and testable.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `expo` | SDK 55 | App runtime, dev tooling, build system | Pre-decided. SDK 55 requires New Architecture only (Legacy Architecture dropped). Ships with React Native 0.83.1 + React 19.2. |
| `nativewind` | v4 (latest 4.x) | Tailwind CSS utility classes on React Native | Pre-decided. Processes className props at build time via Metro + Babel. |
| `tailwindcss` | `^3.4.17` | CSS source for NativeWind to compile | Must be Tailwind v3, NOT v4. NativeWind v4 targets Tailwind v3. NativeWind v5 (pre-release) targets Tailwind v4. |
| `react-native-reanimated` | latest Expo-compatible | Required peer dep for NativeWind v4 | Reanimated v4 (for SDK 55) bundles worklets internally — do NOT add a separate worklets plugin. |
| `react-native-safe-area-context` | latest | Required peer dep for NativeWind v4 | SafeAreaProvider needed for layout insets. |
| `@react-native-picker/picker` | latest | Native OS picker UI for unit selection | Included in Expo Go. Cross-platform (iOS/Android/web/macOS). Uses system-native picker UI. Official Expo SDK package. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `babel-preset-expo` | latest | Dev dep for NativeWind Babel transform | Required by NativeWind installation; already present in Expo projects. |
| `prettier-plugin-tailwindcss` | `^0.5.11` | Dev dep that sorts Tailwind class order | Optional quality-of-life. Recommended by NativeWind docs. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `@react-native-picker/picker` | `react-native-dropdown-picker` | `react-native-dropdown-picker` offers more customization and overlay-style dropdown UI, but adds complexity and a dependency. For unit selection (a fixed list of ~15 units), the native OS picker is simpler and more reliable. |
| `@react-native-picker/picker` | Custom modal picker | More control over appearance, but unnecessary complexity for a fixed unit list. Build this only if the native picker UX is unacceptable on a specific platform. |
| `ScrollView` (recommended) | `FlatList` | FlatList is optimized for long lists with windowing. Cocktail recipes typically have 3–10 ingredients — FlatList's complexity is not warranted. `ScrollView` is simpler and correct for short lists. |
| Decimal display ("0.3 cup") | Unicode vulgar fractions ("⅓ cup") | Unicode fractions exist (⅓, ¼, ½, ¾) and there is a `vulgar-fractions` npm package, but coverage is incomplete (e.g., ⅔ exists but 2/3 as separate glyphs is not standard). The Phase 1 `formatAmount()` function returns decimal strings. Converting to fractions adds complexity with no clear user benefit for a calculator app. Use decimal display. |

**Installation:**
```bash
# Scaffold (run once, outside project)
npx create-expo-app mike-program --template blank-typescript

# NativeWind and its peers
npm install nativewind react-native-reanimated react-native-safe-area-context
npm install --save-dev tailwindcss@^3.4.17 prettier-plugin-tailwindcss@^0.5.11 babel-preset-expo

# Unit picker
npx expo install @react-native-picker/picker
```

Note: The existing `mike-program` project is a bare Node.js/Jest project (no Expo). Plan 02-01 will initialize Expo on top of it or alongside it — the plan should address how to integrate the existing `lib/` directory into the Expo project.

---

## Architecture Patterns

### Recommended Project Structure

```
mike-program/          # (existing repo root)
├── lib/               # Phase 1 math engine (keep as-is, import from src/)
│   ├── units.ts
│   ├── converter.ts
│   ├── scaler.ts
│   └── normalizer.ts
├── src/
│   └── app/
│       ├── _layout.tsx    # Root layout (Expo Router minimal)
│       └── index.tsx      # Single screen (entire app)
├── components/
│   ├── IngredientRow.tsx   # Amount TextInput + Unit Picker + Name TextInput + Remove button
│   ├── ScaleControl.tsx    # "Number of drinks" stepper/input
│   └── ResultRow.tsx       # Read-only display: ingredient name + metric + imperial
├── global.css             # Tailwind directives (@tailwind base/components/utilities)
├── nativewind-env.d.ts    # Triple-slash type reference for className prop
├── tailwind.config.js     # Tailwind content paths + nativewind/preset
├── babel.config.js        # babel-preset-expo with jsxImportSource: "nativewind"
├── metro.config.js        # withNativeWind wrapper
├── app.json               # Expo config
└── tsconfig.json          # TypeScript config
```

Note: SDK 55's new default template puts app code in `/src/app`. If using `create-expo-app`, the scaffold will produce this structure. The existing `lib/` folder stays at the root and is imported via relative path or tsconfig path alias.

### Pattern 1: Ingredient Row State Management

**What:** Ingredient list is `useState<IngredientRow[]>`. Each row has an id, rawAmount (string from TextInput), selectedUnit, and name. The id is a UUID or incrementing counter used as FlatList/map key.

**When to use:** This is the central state pattern for the entire screen.

```typescript
// Source: React Native documentation + standard React patterns

interface IngredientRow {
  id: string;
  rawAmount: string;      // string — preserves "1/3" input before parsing
  unit: Unit;             // from lib/units.ts
  name: string;           // free-form text
}

const [rows, setRows] = useState<IngredientRow[]>([
  { id: '1', rawAmount: '', unit: 'oz_wt', name: '' }
]);
const [drinkCount, setDrinkCount] = useState<number>(1);

function addRow() {
  setRows(prev => [...prev, { id: Date.now().toString(), rawAmount: '', unit: 'fl_oz', name: '' }]);
}

function removeRow(id: string) {
  setRows(prev => prev.filter(r => r.id !== id));
}

function updateRow(id: string, patch: Partial<IngredientRow>) {
  setRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));
}
```

### Pattern 2: Inline Scaling — Derived State, Not Stored State

**What:** Scaled results are computed from `rows` + `drinkCount` at render time. Do NOT store scaled results in state. This is the core React pattern: derive display values from source-of-truth state.

**When to use:** Every render.

```typescript
// Source: React best practices; Phase 1 lib/ exports

import { parseFraction, scaleAmount, computeScaleFactor } from '../lib/scaler';
import { normalize } from '../lib/normalizer';
import { convertUnit } from '../lib/converter';

// Compute inline during render (or useMemo for performance)
function getScaledResults(row: IngredientRow, drinkCount: number) {
  const base = parseFraction(row.rawAmount || '0');
  const factor = computeScaleFactor(drinkCount, 1);
  const scaled = scaleAmount(base, factor);

  // Only normalize volume units — weight stays as-is
  if (isVolumeUnit(row.unit)) {
    const imperial = normalize(scaled, row.unit as VolumeUnit);    // returns NormalizedResult
    const metricMl = convertUnit(scaled.toNumber(), row.unit as VolumeUnit, 'ml');
    const metric = normalize(new Decimal(metricMl), 'ml');
    return { imperial: imperial.display, metric: metric.display };
  }

  // Weight: use formatAmount directly
  return {
    imperial: `${formatAmount(scaled)} ${row.unit}`,
    metric: `${formatAmount(scaled)} ${row.unit}`,  // no weight conversion in Phase 2
  };
}
```

### Pattern 3: @react-native-picker/picker Usage

**What:** Picker wraps the native OS select UI. State lives in the parent (IngredientRow) and is updated via `onValueChange`.

**When to use:** Unit selection within each ingredient row.

```typescript
// Source: Official @react-native-picker/picker README
// https://github.com/react-native-picker/picker

import { Picker } from '@react-native-picker/picker';

const UNIT_OPTIONS: Array<{ label: string; value: Unit }> = [
  // Volume
  { label: 'tsp', value: 'tsp' },
  { label: 'tbsp', value: 'tbsp' },
  { label: 'fl oz', value: 'fl_oz' },
  { label: 'cup', value: 'cup' },
  { label: 'pint', value: 'pint' },
  { label: 'quart', value: 'quart' },
  { label: 'ml', value: 'ml' },
  { label: 'cl', value: 'cl' },
  { label: 'L', value: 'L' },
  { label: 'dash', value: 'dash' },
  { label: 'barspoon', value: 'barspoon' },
  { label: 'drop', value: 'drop' },
  // Weight
  { label: 'oz (wt)', value: 'oz_wt' },
  { label: 'g', value: 'g' },
  { label: 'kg', value: 'kg' },
  { label: 'lb', value: 'lb' },
];

<Picker
  selectedValue={row.unit}
  onValueChange={(value) => updateRow(row.id, { unit: value as Unit })}
  style={{ flex: 1 }}
>
  {UNIT_OPTIONS.map(opt => (
    <Picker.Item key={opt.value} label={opt.label} value={opt.value} />
  ))}
</Picker>
```

### Pattern 4: NativeWind v4 Configuration Files

**What:** Three config files must all be in sync. Changing any of them requires a full cache clear and restart.

**When to use:** During the 02-01 scaffold task. Get these right before any component work.

```javascript
// babel.config.js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
```

```javascript
// metro.config.js
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
module.exports = withNativeWind(config, { input: './global.css' });
```

```javascript
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './App.tsx',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

```css
/* global.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

```typescript
// nativewind-env.d.ts (in project root)
/// <reference types="nativewind/types" />
```

### Pattern 5: Screen Layout — Single ScrollView

**What:** The entire single screen is a `ScrollView`. The ScaleControl sits at the top (fixed conceptually, but scrollable). Ingredient rows render as a vertical list below it. Results appear inline within each row or as a parallel list below.

**Recommended layout (inline results per row):**

```
┌─────────────────────────────────────────────┐
│  Number of drinks: [−] [2] [+]              │  ← ScaleControl
├─────────────────────────────────────────────┤
│  [1/2] [fl oz ▼] [Gin            ] [✕]     │  ← IngredientRow (input)
│  → 1 fl oz  |  29.6 ml                     │  ← ResultRow (output, same row block)
├─────────────────────────────────────────────┤
│  [1  ] [oz  ▼] [Simple Syrup    ] [✕]     │
│  → 2 oz  |  56.7 g                         │
├─────────────────────────────────────────────┤
│           [+ Add Ingredient]                │
└─────────────────────────────────────────────┘
```

Each "ingredient block" is an `IngredientRow` (input fields) directly followed by a `ResultRow` (read-only output). This keeps input and output visually paired.

### Anti-Patterns to Avoid

- **Using `FlatList` for the ingredient list:** Cocktail recipes have 3–10 rows. FlatList's virtualization overhead is not worth it; use `ScrollView` + `map`.
- **Storing scaled results in state:** Scale factor and ingredients are the source of truth. Computed values belong at render time or in `useMemo`.
- **Calling `parseFraction('')` on empty input:** Guard against empty strings before calling lib functions. Render an empty result row rather than throwing.
- **Importing `tailwindcss` v4:** NativeWind v4 requires Tailwind v3. The `npm install tailwindcss@^3.4.17` pin is mandatory.
- **Forgetting to clear cache after config changes:** Any change to babel.config.js, metro.config.js, or tailwind.config.js requires `npx expo start --clear`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Unit selection UI | Custom modal with FlatList | `@react-native-picker/picker` | Native OS picker is accessible, tested, and works everywhere. Building a custom picker is significant complexity with no benefit at this stage. |
| Decimal styling | Custom Tailwind-like style system | NativeWind v4 className | Already decided. Don't mix StyleSheet objects and className within the same components — pick one. Use className throughout. |
| Input validation UI | Custom validation error components | Simple `opacity` or conditional text | Phase 2 is an MVP. If amount is unparseable, show "—" in results. Full validation UI is later. |
| Amount fraction rendering | Unicode glyph lookup table | `formatAmount()` from Phase 1 | Phase 1's `formatAmount()` is tested and correct. Returns decimal strings like "0.3". Add fraction rendering only if explicitly requested in a later phase. |

**Key insight:** The Phase 1 `lib/` functions are the value — the UI is just wiring them to input/output components. Keep the UI components thin. Computed values are `parseFraction(rawAmount)` → `scaleAmount()` → `normalize()` → `display`. Each step is already tested; the UI just calls them.

---

## Common Pitfalls

### Pitfall 1: NativeWind className Not Working After Config Change

**What goes wrong:** You update `babel.config.js` or `metro.config.js` and the new Tailwind classes don't appear. Or the app starts without styles entirely.
**Why it happens:** Metro caches the transformed output aggressively. Config changes are not picked up until the cache is cleared.
**How to avoid:** Always restart with `npx expo start --clear` after any change to babel, metro, or tailwind config. Do this once at the very beginning of 02-01, after all config files are written.
**Warning signs:** className props appear to do nothing; no error is thrown.

### Pitfall 2: tailwindcss v4 Installed Instead of v3

**What goes wrong:** NativeWind v4 fails to build, with cryptic Tailwind compilation errors.
**Why it happens:** `npm install tailwindcss` without a version specifier installs the latest, which is v4 as of 2025. NativeWind v4 targets Tailwind v3.
**How to avoid:** Always install with the exact pin: `npm install --save-dev tailwindcss@^3.4.17`.
**Warning signs:** Build errors mentioning `@tailwind` directives or Tailwind CSS config format issues.

### Pitfall 3: className TypeScript Errors

**What goes wrong:** TypeScript complains that `className` is not a valid prop on `View`, `Text`, etc.
**Why it happens:** React Native's type definitions don't include `className`. NativeWind augments these types via a declaration file.
**How to avoid:** Create `nativewind-env.d.ts` at the project root with `/// <reference types="nativewind/types" />`. The filename must not conflict with any existing file.
**Warning signs:** `Property 'className' does not exist on type 'ViewProps'` TypeScript errors.

### Pitfall 4: Picker Value Type Mismatch

**What goes wrong:** Picker's `onValueChange` passes `string | number` and assigning it directly to a `Unit` typed field causes a TypeScript error.
**Why it happens:** Picker's `onValueChange` is typed broadly. The TypeScript `Unit` type from Phase 1 requires a specific string literal union.
**How to avoid:** Cast the picker value: `onValueChange={(value) => updateRow(id, { unit: value as Unit })}`. This is safe because the Picker items only contain valid `Unit` values.
**Warning signs:** TypeScript error on `onValueChange` assignment.

### Pitfall 5: parseFraction Called with Empty String

**What goes wrong:** When a user clears the amount TextInput, `parseFraction('')` is called and throws or produces `NaN`.
**Why it happens:** TextInput `onChangeText` fires on every keystroke, including deletion to empty.
**How to avoid:** Guard before calling lib functions: `const amount = row.rawAmount.trim(); if (!amount) return null;`. Show "—" in result rows when amount is empty. Do not call `parseFraction('')`.
**Warning signs:** NaN or error in result display on empty input.

### Pitfall 6: Existing Project Integration

**What goes wrong:** The existing `mike-program` directory is a bare Node.js project (no Expo app.json, no src/app directory). Running `create-expo-app` in the same directory may conflict.
**Why it happens:** The Phase 1 scaffold was just Jest + TypeScript — not an Expo project.
**How to avoid:** Plan 02-01 must explicitly address this. Two options:
  1. Run `npx create-expo-app .` inside the existing directory and let it add the Expo scaffolding to the existing files.
  2. Initialize Expo separately and copy the `lib/` folder in.
  Option 1 is simpler. Verify `package.json` merges correctly and the existing `lib/` tests still pass after Expo scaffold is added.
**Warning signs:** Duplicate `package.json`, conflicts between Jest and Expo's Metro bundler config.

---

## Code Examples

Verified patterns from official sources:

### NativeWind Component Usage

```typescript
// Source: https://www.nativewind.dev/docs/getting-started/installation

import { Text, View } from 'react-native';
import './global.css';  // must be imported in root layout

export default function App() {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <Text className="text-xl font-bold text-blue-500">
        Welcome!
      </Text>
    </View>
  );
}
```

### React Native Picker Basic Usage

```typescript
// Source: https://github.com/react-native-picker/picker

import { Picker } from '@react-native-picker/picker';
import { useState } from 'react';

const [selectedUnit, setSelectedUnit] = useState<string>('fl_oz');

<Picker
  selectedValue={selectedUnit}
  onValueChange={(itemValue) => setSelectedUnit(itemValue as string)}
>
  <Picker.Item label="fl oz" value="fl_oz" />
  <Picker.Item label="ml" value="ml" />
</Picker>
```

### TextInput for Amount (Decimal-Friendly)

```typescript
// Source: React Native core docs — keyboardType

<TextInput
  value={row.rawAmount}
  onChangeText={(text) => updateRow(row.id, { rawAmount: text })}
  keyboardType="decimal-pad"
  placeholder="Amount"
  className="border border-gray-300 rounded px-2 py-1 w-20"
/>
```

Note: `keyboardType="decimal-pad"` shows a number pad with a decimal point. Users entering fractions like "1/2" will need to type the slash — this keyboard does not include one. Alternative: `keyboardType="default"` allows free text (including "1/3") but shows a full keyboard. Given that bartenders often think in fractions, `keyboardType="default"` or `keyboardType="numbers-and-punctuation"` may be more practical.

### Dynamic className Styling

```typescript
// Source: https://www.nativewind.dev/docs/index

function IngredientRow({ isLast }: { isLast: boolean }) {
  return (
    <View className={`flex-row items-center p-3 ${isLast ? '' : 'border-b border-gray-200'}`}>
      {/* ... */}
    </View>
  );
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Expo app code in `/app` | Expo app code in `/src/app` | SDK 55 (2025) | New default template puts code in src/app. Both work; SDK 55's `create-expo-app` generates src/app. |
| `StyleSheet.create()` for all styling | NativeWind `className` with Tailwind | NativeWind v4+ | NativeWind is the decided approach — do not mix StyleSheet objects in new components. |
| NativeWind `styled()` HOC wrapper | Direct `className` prop | NativeWind v4 | NativeWind v4 adds className prop directly to all React Native core components. No need for `styled(View)` wrappers. |
| Expo Legacy Architecture | New Architecture only | SDK 55 | `newArchEnabled` removed. New Architecture is default and required. No action needed — just know it. |

**Deprecated/outdated:**
- `styled()` HOC from NativeWind v2/v3: Still works in v4 for custom components, but is not needed for `View`, `Text`, `TextInput`, etc. — they accept `className` directly in v4.
- `newArchEnabled: true` in app.json: Removed in SDK 55. Do not include it.
- `tailwindcss@latest` (v4): Do not install. Pins to v3 only.

---

## Open Questions

1. **How to integrate Expo into the existing bare Node.js project**
   - What we know: The existing `mike-program` is a Jest-only project with no Expo files. `create-expo-app` can scaffold into an existing directory.
   - What's unclear: Whether `npx create-expo-app .` cleanly merges with the existing `package.json` and `tsconfig.json`.
   - Recommendation: Plan 02-01 should: (1) Run `npx create-expo-app .` in the project root, (2) Verify existing `lib/__tests__` still pass via `npm test`, (3) Adjust tsconfig if needed to include both Expo and Jest contexts.

2. **keyboard type for fraction amounts ("1/3")**
   - What we know: `decimal-pad` shows a numpad without `/`. `default` shows a full keyboard including `/`.
   - What's unclear: Which UX is better for bartenders used to "1/2 oz" notation.
   - Recommendation: Use `keyboardType="default"` to allow fraction entry (e.g., "1/2", "1/3"). The Phase 1 `parseFraction()` handles these strings correctly. The number-only keyboard is less practical when users think in fractions.

3. **Weight unit dual-display behavior**
   - What we know: Phase 2 must show "both metric and imperial" per UNIT-02. For volume this means fl oz side-by-side with ml. For weight, the user's entered unit may already be metric (g, kg) or imperial (oz_wt, lb).
   - What's unclear: Should weight units be converted (oz → g displayed alongside)? The Phase 1 `convertUnit()` supports weight-to-weight conversion.
   - Recommendation: For Phase 2 simplicity, show the normalized weight in the entered unit only. Do not cross-convert weight between systems — this is unclear from requirements and can be added in Phase 4. Flag as a deferred open question.

---

## Sources

### Primary (HIGH confidence)

- NativeWind v4 official installation docs — https://www.nativewind.dev/docs/getting-started/installation — babel, metro, tailwind config verified
- NativeWind v4 troubleshooting — https://www.nativewind.dev/docs/getting-started/troubleshooting — cache clear requirement, color-on-View issue
- Expo docs: @react-native-picker/picker — https://docs.expo.dev/versions/latest/sdk/picker/ — install command, Expo Go compatibility
- @react-native-picker/picker GitHub README — https://github.com/react-native-picker/picker — props API: selectedValue, onValueChange, Picker.Item
- Expo SDK 55 changelog — https://expo.dev/changelog/sdk-55-beta — New Architecture only, /src/app default template, RN 0.83.1 + React 19.2
- Expo docs: TypeScript guide — https://docs.expo.dev/guides/typescript/ — tsconfig path aliases

### Secondary (MEDIUM confidence)

- Expo docs: Tailwind CSS guide — https://docs.expo.dev/guides/tailwind/ — confirms NativeWind for cross-platform Tailwind; Tailwind v3 required
- WebSearch consensus on NativeWind + Expo SDK 54/55 setup — multiple sources agree on babel + metro + tailwind.config triple; tailwindcss@^3.4.17 pin

### Tertiary (LOW confidence)

- FlatList vs ScrollView recommendation for short lists — community consensus; not from official React Native performance docs
- `keyboardType="default"` for fraction input — my recommendation based on understanding of parseFraction() + bartender UX, not documented elsewhere

---

## Metadata

**Confidence breakdown:**
- Standard stack (Expo SDK 55, NativeWind v4, @react-native-picker/picker): HIGH — all verified via official Expo docs and NativeWind docs
- NativeWind setup procedure (babel/metro/tailwind config files): HIGH — directly from NativeWind official installation docs
- Architecture patterns (useState rows, derived scale, ScrollView): HIGH — standard React patterns applied to known constraints
- Picker choice (@react-native-picker/picker over alternatives): MEDIUM — Expo-official package is the clear default; not benchmarked against alternatives for this specific use case
- Fraction display (decimal strings instead of unicode fractions): MEDIUM — rationale is sound but no user testing

**Research date:** 2026-02-20
**Valid until:** 2026-03-22 (30 days — Expo SDK 55 is in beta; NativeWind v4 is stable but v5 is in development)
