# Build kanban — TINET ICT proposal form

_Last updated: 2026-12-01. Next action: review and commit the CKEditor UX & HTML integrity upgrade (or push to deploy on GitHub Pages when requested)._

## Doing

## Todo
- Expand template coverage — add remaining repeatable background/research rows

## Done
- CKEditor UX & HTML integrity upgrade — tests: `npm test` 11/11 pass, `npm run build` pass · QA: docs/insured-vibe-coding/test-plans/ckeditor-upgrade.md 8/8 observed (0 console errors, desktop + mobile screenshots and exported HTML inspected)
- CKEditor package replacement — tests: `npm run build` pass · QA: deployed Pages browser-use snapshot shows CKEditor `application` surfaces, toolbar, and editing textboxes
- Rich content package — tests: `npm run build` pass · QA: ۱۵ previews / ۱۴ preview tables / no raw Markdown pipes / ۳۱ export tables
- Document export repair — tests: `npm run build` pass · QA: full filled artifact 4 signature images / 18 tables / 5 sections inspected
- Typed form and export verification — tests: `npm run build` pass · QA: docs/insured-vibe-coding/test-plans/primary-flow.md 12/12 observed
- DaisyUI refactor — tests: `npm run build` pass · QA: primary flow previously observed
- Foundation and primary flow — tests: `npm run build` pass · QA: docs/insured-vibe-coding/test-plans/primary-flow.md 8/8 observed
