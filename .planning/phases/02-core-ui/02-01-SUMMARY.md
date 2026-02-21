---
phase: 02-core-ui
plan: 01
subsystem: ui
tags: [expo, react-native, nativewind, tailwindcss, expo-router, metro, babel]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: lib/ math engine (parseFraction, scaleAmount, normalize, convertUnit, formatAmount)
provides:
  - Expo 54 project initialized on top of existing Node.js/Jest project
  - NativeWind v4 + Tailwind v3 styling infrastructure configured
  - Expo Router file-based routing with src/app/ directory
  - SafeAreaProvider root layout
  - Placeholder home screen with NativeWind className props
  - @react-native-picker/picker installed and ready
affects: [02-02-components, any future Expo/RN screens or navigation]

# Tech tracking
tech-stack:
  added:
    - expo@54.0.33
    - expo-router@6.0.x (file-based routing)
    - nativewind@4.2.2 (Tailwind for React Native)
    - tailwindcss@3.4.19 (v3 pinned — required by NativeWind v4)
    - react-native-reanimated
    - react-native-safe-area-context
    - react-native-screens
    - react-native-gesture-handler
    - "@react-native-picker/picker"
    - expo-constants, expo-linking, expo-status-bar
  patterns:
    - NativeWind babel transform with jsxImportSource nativewind
    - Metro config wrapped with withNativeWind pointing to global.css
    - Tailwind content paths scoped to src/app/** and src/components/**
    - Root layout imports global.css for NativeWind CSS processing
    - expo/tsconfig.base extended for Expo-compatible TypeScript

key-files:
  created:
    - babel.config.js
    - metro.config.js
    - tailwind.config.js
    - global.css
    - nativewind-env.d.ts
    - src/app/_layout.tsx
    - src/app/index.tsx
    - app.json
  modified:
    - package.json
    - tsconfig.json

key-decisions:
  - "Used expo@54.0.33 (latest stable) — expo SDK 55 only available as canary/preview, not suitable for production"
  - "tailwindcss pinned to ^3.4.19 (v3 range) — NativeWind v4 requires Tailwind v3, not v4"
  - "jsxImportSource: nativewind in Babel — required for className prop support on RN core components"
  - "src/app/ directory for file-based routing — matches expo-router conventions"

patterns-established:
  - "NativeWind: babel jsxImportSource + metro withNativeWind + global.css import in _layout"
  - "TypeScript: extends expo/tsconfig.base with strict:true and @lib/* path alias"
  - "Jest: roots confined to lib/__tests__ — Expo files excluded from test runner"

# Metrics
duration: 8min
completed: 2026-02-21
---

# Phase 2 Plan 01: Expo + NativeWind Foundation Summary

**Expo 54 with NativeWind v4 wired up via babel jsxImportSource + metro withNativeWind, placeholder screen renders className-styled components, all 105 lib/ tests preserved**

## Performance

- **Duration:** 8 min
- **Started:** 2026-02-21T02:30:39Z
- **Completed:** 2026-02-21T02:39:00Z
- **Tasks:** 2 completed
- **Files modified:** 10

## Accomplishments

- Expo 54.0.33 installed on top of existing Node.js/Jest project without breaking any existing tests
- NativeWind v4 fully configured: babel transform + metro config + Tailwind v3 CSS pipeline
- src/app/ entry point created with root layout (SafeAreaProvider + global.css import) and placeholder home screen
- @react-native-picker/picker installed ready for Plan 02-02 unit selection UI
- Zero TypeScript errors with strict mode enabled across both lib/ and src/

## Task Commits

Each task was committed atomically:

1. **Task 1: Initialize Expo and install all dependencies** - `18388c6` (chore)
2. **Task 2: Create NativeWind config files and app entry point** - `80cf949` (feat)

**Plan metadata:** (docs commit follows this summary)

## Files Created/Modified

- `package.json` - Added Expo scripts, set main to expo-router/entry, all dependencies listed
- `tsconfig.json` - Updated to extend expo/tsconfig.base with @lib/* paths and strict mode
- `app.json` - Expo project config: name, slug, scheme, platforms, expo-router plugin
- `babel.config.js` - NativeWind Babel transform with jsxImportSource nativewind
- `metro.config.js` - Metro config wrapped with withNativeWind, input: global.css
- `tailwind.config.js` - Tailwind v3 with nativewind/preset, content paths for src/
- `global.css` - Tailwind base/components/utilities directives
- `nativewind-env.d.ts` - TypeScript className prop augmentation (reference nativewind/types)
- `src/app/_layout.tsx` - Root layout importing ../../global.css, SafeAreaProvider, Stack
- `src/app/index.tsx` - Placeholder screen with NativeWind className props on View/Text

## Decisions Made

- **Expo 54 instead of Expo 55:** Expo SDK 55 only exists as canary/preview builds. Latest stable is 54.0.33, used that instead.
- **tailwindcss@3.4.19 (not v4):** NativeWind v4 requires Tailwind v3. Pinned to ^3.4.17 as specified, resolved to 3.4.19.
- **jest.config.ts roots kept as `lib/`:** Expo's RN files would fail in Node test environment. Jest remains scoped to lib/__tests__ only — Expo components are not unit tested at this layer.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Version] Used Expo SDK 54.0.33 instead of Expo 55**
- **Found during:** Task 1 (dependency installation)
- **Issue:** Plan specifies "Expo SDK 55" but expo@55.x is only available as canary/preview releases (e.g., 55.0.0-preview.12, 55.0.0-canary-*). No stable 55.x release exists.
- **Fix:** Used expo@54.0.33, the latest stable SDK release. All NativeWind v4 and expo-router compatibility confirmed.
- **Files modified:** package.json
- **Verification:** npm test passes 105/105, npx tsc --noEmit zero errors
- **Committed in:** 18388c6 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (version constraint — no stable SDK 55 exists)
**Impact on plan:** All plan objectives achieved. Expo 54 is the current stable foundation; SDK 55 can be upgraded when it releases.

## Issues Encountered

- `npx expo install expo` initially resolved to expo@54.0.33 (not 55), confirming 54 is the stable channel. Verified 55 versions are all canary/preview only.
- npm installed newer peer package versions than specified in plan (e.g., nativewind 4.2.2, react-native-reanimated 4.x) — all compatible with each other and with tailwindcss v3.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Expo + NativeWind infrastructure is ready for Plan 02-02 (UI components)
- `src/app/` directory structure established for file-based routing
- `@react-native-picker/picker` installed and available for unit selection dropdowns
- `@lib/*` TypeScript path alias configured — Plan 02-02 can import `@lib/normalizer`, `@lib/converter`, etc. directly
- `npm test` continues to run the Phase 1 math engine test suite cleanly

**To run the app:** `npm start` (launches Expo DevTools; scan QR with Expo Go app)

---
*Phase: 02-core-ui*
*Completed: 2026-02-21*
