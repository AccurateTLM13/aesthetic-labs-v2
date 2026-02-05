# Architecture & Technical Debt Audit

## Scope reviewed
- Frontend app shell and state orchestration (`App.tsx`).
- Feature components (`components/StyleAnalyzer.tsx`, `components/StyleEditor.tsx`, `components/ImageGenerator.tsx`).
- API/service integration (`services/geminiService.ts`).
- Build/runtime configuration (`index.html`, `vite.config.ts`, `package.json`, `tsconfig.json`).

## Architectural weak spots

### 1) Domain logic is tightly coupled to UI components
**Evidence**
- `App.tsx` owns authentication decisions, app mode detection, and workflow orchestration directly in component state/effects.
- `StyleAnalyzer`, `StyleEditor`, and `ImageGenerator` each contain significant business logic (prompt mutation, validation behavior, parsing behavior, history state, cost estimation) instead of delegating to shared domain modules.

**Risk**
- Difficult to test and evolve independently.
- High regression risk when adjusting one workflow step.
- No clear separation between presentation state and domain/application state.

**Recommended change**
- Introduce a layered structure:
  - `domain/` (pure types + deterministic transform functions)
  - `application/` (workflow orchestration, async side effects)
  - `ui/` (React components only)
- Move prompt construction, style spec normalization, and seed logic from components/services into pure utilities with unit tests.

---

### 2) Type safety is weakened at key integration boundaries
**Evidence**
- Runtime JSON is cast directly to `StyleAnalysis` after `JSON.parse` with no schema validation in `analyzeImageStyle`.
- Components rely on nested properties being present (`generation_recipes`, `nano_banana_config`, etc.), while service comments already indicate missing fields are possible.
- Widespread `(window as any).aistudio` access in `App.tsx` with no ambient type definition.

**Risk**
- Latent runtime crashes from malformed model output.
- Hard-to-debug production issues due to silent shape drift.

**Recommended change**
- Add runtime schema validation (e.g., Zod) for all model responses before app use.
- Define a `global.d.ts` for `window.aistudio` and avoid `any`.
- Create a normalization step that fills defaults for optional sections before data reaches components.

---

### 3) Configuration and security model are inconsistent
**Evidence**
- BYOK is intended (local storage key), yet Vite injects `process.env.GEMINI_API_KEY` into client bundle defines.
- API keys are persisted in localStorage without expiry/rotation strategy.
- Safety settings explicitly disable blocking for all categories in analysis requests.

**Risk**
- Confusing threat model and accidental credential leakage concerns.
- Increased compliance/safety exposure.

**Recommended change**
- Remove `process.env.*` key injection from client defines when BYOK mode is enforced.
- Abstract key storage into pluggable provider (`sessionStorage` default; optional encrypted local store).
- Revisit safety defaults and make policy configurable by environment.

---

### 4) Memory and resource lifecycle issues
**Evidence**
- Multiple `URL.createObjectURL` usages for previews with no corresponding `URL.revokeObjectURL` cleanup.
- Generated image history stores base64 data URLs in React state indefinitely.

**Risk**
- Memory growth over long sessions.
- UI slowdowns/crashes on low-memory devices.

**Recommended change**
- Track object URLs and revoke them on replacement/unmount.
- Cap history length and/or persist lightweight metadata only.
- Prefer Blob URLs over large inline base64 strings where possible.

---

### 5) Error handling and UX resiliency are ad hoc
**Evidence**
- User-facing errors are often `alert(...)` or generic text; error classes are not differentiated.
- Service layer logs to console and rethrows raw errors with no typed error model.
- No request cancellation/debouncing; parallel operations may race.

**Risk**
- Poor recoverability and unclear user guidance.
- Difficult observability and support.

**Recommended change**
- Introduce typed `AppError` taxonomy (auth/network/validation/model-limit/safety).
- Replace `alert` with non-blocking toast/banner system.
- Add `AbortController` support for in-flight analyze/generate/edit operations.

---

### 6) Build/runtime stack carries avoidable debt
**Evidence**
- Tailwind loaded via CDN + inline `tailwind.config` in `index.html` instead of build-time Tailwind pipeline.
- Import map for React packages exists in `index.html` while Vite bundling is also used.
- No lint/test scripts in `package.json`.

**Risk**
- Non-deterministic builds and styling drift between environments.
- Reduced DX and no automated guardrails.

**Recommended change**
- Adopt standard Tailwind toolchain (`tailwindcss`, `postcss`, config file).
- Remove unused import map when using Vite bundling.
- Add `eslint`, `typescript --noEmit`, and `vitest`/`react-testing-library` scripts to CI.

---

### 7) Prompt/model strategy is rigid and scattered
**Evidence**
- Model IDs are hardcoded inside service methods.
- Prompt composition uses string concatenation with intertwined business rules.

**Risk**
- Difficult model/version upgrades.
- Inconsistent output quality and hard-to-tune behavior.

**Recommended change**
- Centralize model catalog and prompt templates behind strategy objects.
- Version prompts explicitly and log prompt version with each request for traceability.

---

### 8) Accessibility and interaction quality gaps
**Evidence**
- Some interactive controls rely on icon-only affordances and tiny text.
- Keyboard/focus management appears incomplete for modal/lightbox flows.

**Risk**
- Accessibility non-compliance and reduced usability.

**Recommended change**
- Add ARIA labels, focus traps for modals, and keyboard navigation for history/lightbox.
- Add color contrast audits and larger hit targets for critical actions.

## Prioritized improvement plan

### Phase 1 (high impact, low-to-medium effort)
1. Add runtime validation + normalization for `StyleAnalysis` responses.
2. Remove client env API key define and align BYOK strategy.
3. Add object URL cleanup and cap image history.
4. Add lint/typecheck/test scripts and baseline CI.

### Phase 2 (medium effort)
5. Introduce typed error model + unified notification UX.
6. Extract prompt building and generation request assembly into pure domain utilities with unit tests.
7. Add `window.aistudio` TypeScript declarations and remove `any` usage.

### Phase 3 (larger refactor)
8. Move to explicit app architecture layers (domain/application/ui).
9. Replace CDN Tailwind with bundled pipeline.
10. Add observability hooks (request timing, error metrics, model usage telemetry with opt-in privacy controls).

## Suggested technical debt tickets
- **TD-001:** Add `StyleAnalysis` schema validator + default normalizer.
- **TD-002:** Introduce `AistudioWindow` typings and remove `any` from app shell.
- **TD-003:** Refactor image preview URL lifecycle management.
- **TD-004:** Implement bounded generation history (max N + eviction).
- **TD-005:** Add error boundary + typed service errors.
- **TD-006:** Establish lint/typecheck/unit test CI workflow.
- **TD-007:** Externalize model IDs and prompt templates into versioned config.
- **TD-008:** Migrate Tailwind from CDN to local build pipeline.
