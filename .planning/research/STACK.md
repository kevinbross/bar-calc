# Stack Research

**Domain:** Cross-platform mobile drink recipe calculator
**Researched:** 2026-02-20
**Confidence:** HIGH (core framework), MEDIUM (UI library), HIGH (unit conversion)

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Expo (React Native) | SDK 55 / RN 0.83 | App framework | TypeScript-first, zero native toolchain setup, single codebase for iOS + Android, default in 2025/2026 for personal RN projects. SDK 55 is current stable (Jan 2026). |
| TypeScript | ~5.9.2 | Language | Strict typing pays off on unit logic; Expo SDK 54+ bumped recommended TS to 5.9.x |
| React | 19.2 (bundled in RN 0.83) | UI rendering | Included with Expo; SDK 55 ships React 19.2 |
| NativeWind | v4.x (stable) / v5 (preview) | Styling | Tailwind CSS for React Native; compiles utilities ahead-of-time, no runtime bridge overhead. v5 preview supports Tailwind v4. Stick with v4.x stable for now — v5 is preview only. |
| `convert` | ^5.14.1 | Unit conversion math | Actively maintained (last published 4 days before research date), zero dependencies, fully type-safe, sub-microsecond conversions. Supports volume, mass, length, temperature. Replaces the abandoned `convert-units` (last published 8 years ago). |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| react-native-reanimated | ^3.x | Smooth animations | Animated multiplier inputs, scaling transitions. Required by NativeWind v4. Note: NativeWind v4 is NOT yet compatible with reanimated v4 — stay on v3. |
| react-native-safe-area-context | ^4.x | Safe area insets | Required by NativeWind; needed for iPhone notch/Dynamic Island and Android gesture bar. Use always. |
| @react-native-picker/picker | ^2.x | Native dropdown | Platform-native picker for unit and ingredient dropdowns. Bundled in Expo managed workflow via `npx expo install`. |
| expo-haptics | included in SDK 55 | Tactile feedback | Light haptic on "Scale" button tap; improves calculator feel with negligible effort. Optional. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Expo Go / Expo Dev Client | Live reload during development | Use Expo Go for pure JS changes; Expo Dev Client if you ever add a native module |
| EAS Build | Compile iOS/Android binaries | Free tier sufficient for personal app; replaces manual Xcode/Android Studio builds |
| TypeScript strict mode | Type safety | Enable `"strict": true` in tsconfig; especially valuable for unit conversion logic where a wrong type means wrong math |
| Prettier + ESLint | Code style | Standard Expo template ships with these configured |

---

## Installation

```bash
# Scaffold new Expo project (SDK 55, TypeScript template)
npx create-expo-app@latest mike-program --template blank-typescript
cd mike-program

# Styling (NativeWind v4 stable)
npm install nativewind react-native-reanimated react-native-safe-area-context
npm install -D tailwindcss@^3.4.17

# Unit conversion (actively maintained)
npm install convert

# Native dropdown picker
npx expo install @react-native-picker/picker

# Dev dependencies (if not already present)
npm install -D typescript@~5.9.2
```

> SDK 55 creates projects with New Architecture enabled and cannot be disabled. This is correct — do not fight it.

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Expo (managed) | React Native CLI (bare workflow) | Only if you need custom native modules that Expo doesn't support. This app has no such requirement. |
| Expo (managed) | Flutter | If the developer prefers Dart and wants pixel-perfect custom UI. React/TypeScript background → Expo is the obvious choice. |
| NativeWind | Gluestack UI v3 | If you want pre-built opinionated components (cards, modals, forms). For this app, NativeWind gives more control with less overhead. Gluestack v3 is now built ON TOP of NativeWind. |
| NativeWind | React Native Paper | Do not use — see "What NOT to Use" below. |
| `convert` npm | `convert-units` npm | Never — `convert-units` is abandoned (8 years since last publish). |
| `convert` npm | Custom conversion math | Acceptable fallback only if `convert` doesn't cover drink-specific units (dashes, drops). Write a thin wrapper that calls `convert` for standard units and handles bar units manually. |
| React built-in state (useState/useReducer) | Zustand / Redux | This app has no shared global state problem — a single recipe in memory with no persistence. Start with `useState`. If component tree becomes deep, add Zustand; it's a 10-minute migration. |
| Expo Router (single route) | React Navigation | Both are fine for a single-screen app. Expo SDK 55 ships with Expo Router as the default. Use it even with one screen — the boilerplate cost is minimal and leaves the door open for a settings screen later. |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| React Native Paper | Critical New Architecture compatibility issues as of late 2024 — buttons, inputs, and modals break on RN 0.76+. SDK 55 mandates New Architecture. Issue #4454 shows no official fix timeline. | NativeWind with custom components, or Gluestack UI v3 |
| `convert-units` | Last published 8 years ago. Unmaintained. Would require forking to add missing units or fix bugs. | `convert` (v5.14.1, updated weekly) |
| NativeBase | Officially deprecated in 2023 by its own authors. Replaced by Gluestack UI. | Gluestack UI v3 or NativeWind |
| Expo SDK 54 or earlier | SDK 54 is the last version where Legacy Architecture could be disabled — it's an awkward transition target. SDK 55 is New Architecture only and clean. Start on 55. | Expo SDK 55 |
| Redux Toolkit | Massive overkill for a stateless calculator with no persistence, no server, no async operations. Adds 50KB+ and significant boilerplate. | React `useState` + `useReducer` |
| AsyncStorage / SQLite | Out of scope per PROJECT.md. No persistence is needed. Adding it invites feature creep. | Plain in-memory React state |
| Expo Web target | This is a mobile calculator, not a web app. Web support adds build complexity with no user benefit for a personal mobile tool. | Mobile-only (iOS + Android) |

---

## Stack Patterns by Variant

**If the unit conversion coverage in `convert` is missing bar-specific units (dashes, drops, barspoons):**
- Write a `barUnits.ts` conversion table manually
- Keep standard units (ml, oz, tsp, tbsp, cup, liter) routed through `convert`
- Merge the two at the display layer
- This is low risk; bar units that `convert` misses are small enough to define in ~30 lines

**If the built-in ingredient list grows beyond ~100 items:**
- Keep it as a typed TypeScript array in `src/data/ingredients.ts` — no database needed
- Export as a const with proper types; tree-shaken at build time
- If it exceeds ~500 items, consider moving to a JSON file loaded at startup

**If the developer later wants to save recipes:**
- `expo-sqlite` (included in Expo SDK 55) is the correct choice — no external service, local-only
- Zustand with `zustand/middleware` persist adapter over AsyncStorage is the alternative
- Do NOT add this in the initial build

---

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| nativewind@4.x | tailwindcss@^3.4.17 | NativeWind v4 requires Tailwind v3, not v4. NativeWind v5 (preview) adds Tailwind v4 support. |
| nativewind@4.x | react-native-reanimated@3.x | NativeWind v4 is NOT compatible with reanimated v4. Pin reanimated at v3. |
| expo@55 | react-native@0.83 | Bundled together — do not install react-native separately |
| expo@55 | New Architecture only | Legacy Architecture is gone. All chosen libraries must be New Architecture compatible. |
| @react-native-picker/picker@2.x | Expo SDK 55 / RN 0.83 | New Architecture compatible; install via `npx expo install` to get the version Expo has validated |

---

## Sources

- https://expo.dev/changelog/sdk-54 — SDK 54 highlights (React Native 0.81, TS 5.9.2)
- https://expo.dev/changelog/sdk-55-beta — SDK 55 (React Native 0.83, New Architecture mandatory, Legacy Architecture removed)
- https://docs.expo.dev/guides/new-architecture/ — New Architecture always-on from SDK 55 (HIGH confidence)
- https://www.npmjs.com/package/convert — `convert` v5.14.1, last published ~Feb 2026, zero dependencies (HIGH confidence)
- https://www.npmjs.com/package/convert-units — `convert-units` v2.3.4, last published 8 years ago, inactive (HIGH confidence via Snyk/npm)
- https://github.com/callstack/react-native-paper/issues/4454 — React Native Paper New Architecture blockers, no timeline as of Nov 2024 (HIGH confidence from GitHub issue thread)
- https://www.nativewind.dev/docs/getting-started/installation — NativeWind v4 install commands, Tailwind v3 requirement (HIGH confidence — official docs)
- https://reactnative.dev/blog/2025/12/10/react-native-0.83 — React Native 0.83 release notes, React 19.2, no breaking changes
- https://blog.logrocket.com/best-react-native-ui-component-libraries/ — LogRocket 2026 UI library survey (MEDIUM confidence — editorial)
- https://www.luciq.ai/blog/flutter-vs-react-native-guide — Flutter vs React Native 2026 comparison (MEDIUM confidence — editorial)

---
*Stack research for: cross-platform mobile drink recipe calculator*
*Researched: 2026-02-20*
