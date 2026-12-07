# EPCI mock notes

## Discovery

- **Framework:** Electron desktop (`apps/desktop`) with a React renderer (Vite, React 19). There is no client-side router library; navigation is an in-memory `WorkspaceRoute` in `apps/desktop/src/renderer/src/workspace/`.
- **State:** React `useState` / `useMemo` in `WorkspaceScreen`. Server data is loaded through `useWorkspaceQuery` into that screen, then passed as props. No Redux, Zustand, or TanStack Query.
- **Test runner:** Vitest (`bun run test` at the repo root runs every workspace). Lint and format: Biome (`biome check`). Typecheck: `tsc` per package (`bun run typecheck`).
- **UI library:** `@keska/ui` (`keska-libui/packages/ui`), imported as `from '@keska/ui'`. Workflow editing uses `@platform/klibtemplates` (`WorkflowStudio`). Chat uses `@keska/chat`.
- **Components we will use most:** `Button`, `Input`, `AdvancedSelect` (there is no component named `Select`), `Table` / `TableRow` / `TableCell`, `Tabs` / `TabStrip`, `Dialog`, `Sidecar` (this is the drawer; there is no component named `Drawer`), `Badge`, `Tooltip`, `Toast` (library toast; product code today often uses inline `Callout`), `PopoverMenu` (menus), `ItemCard` (cards), `EmptyState`, `Skeleton`, `KeskaPage`, `KeskaSection`, `ScrollArea`, `Label`, `DateRangePicker`, `Stepper` (exists in the library catalog), `UserAvatar`, `Icon`, `Callout`, `Pagination`.
- **Missing under those names:** `Select` (use `AdvancedSelect`), `Drawer` (use `Sidecar`), `Card` (use `ItemCard`), a dedicated `Menu` primitive (use `PopoverMenu`). Do not hand-roll a table or dialog.
- **Tokens:** Keska Titanium. The renderer imports them from `apps/desktop/src/renderer/src/app.css`. Components read them as CSS variables (`--space-*`, `--text-*`, color tokens) and Tailwind utilities mapped in `@keska/ui`. No hard-coded colours, type sizes, spacing, or radii in new UI.
- **Page shell:** `KeskaWorkspaceShell` in `apps/desktop/src/renderer/src/workspace/WorkspaceScreen.tsx`. Page body is `KeskaPage` via `RecordPage` (`apps/desktop/src/renderer/src/components/RecordPage.tsx`) or directly. Company pages also use `PageHeader` and `ViewPills`.
- **Workflow editor:** `CompanyScreen` lazy-loads `WorkflowStudio` from `@platform/klibtemplates/workflows/WorkflowStudio`. Storage is markdown on the workflow record (`Workflow.markdown` from `@epci/client`). The studio parses with `parseWorkflowMarkdown` and writes back with `printWorkflowMarkdown`. Tabs are Flow, Visualization, and Markdown. New editors must copy that pattern (strict markdown, parse to a typed model, serialise back) and must not change the workflow parser.
- **Data layer today:** one stack. `packages/proto` (Connect) → `packages/mock` in-memory `WorkspaceStore` → `@epci/client` `WorkspaceClient` → React. The renderer must not import `@epci/mock`. There is no second store and no `localStorage` database.
- **How screens fetch:** `WorkspaceScreen` calls `client.listProjects()`, `client.listWorkItems()`, and the other `WorkspaceClient` methods, then holds the results in React state. Catalog tables use `useWorkspaceQuery`.

## Decisions

- **Do not add `src/mock` or a renderer `localStorage` store.** Section 2 says to extend the existing data layer. The mock already runs in a separate process (`packages/mock`). A renderer store would be a second database and would break the rule that the renderer only talks to `@epci/client`.
- **Contract location:** TypeScript types for the new EPCI model live in `packages/client/src/epci/types.ts` (the contract the UI will call). The mock implementation lives in `packages/mock/src/epci/` and is what a later Connect API will replace.
- **Persistence:** the spec’s `localStorage` key does not fit an out-of-process mock. Phase 1 keeps the EPCI slice in memory inside `EpciStore`, same as `WorkspaceStore`. Reset reseeds that slice. File or proto persistence can replace the memory later without changing the `DataService` methods.
- **Latency in tests:** `createEpciDataService` takes an injected `sleep` so unit tests do not wait 150–600 ms. The default sleep is still random in that range.
- **Company terms in UI:** not started. Components must keep using `StateKind` once screens are built. Existing My Work status strings (`Pending`, `In progress`, `Done`) stay until a later phase wires them; they are not rewritten in this phase.

## Phase 1

- Added the `DataService` company/session slice: users, vocabularies (v0 and v1), unmapped terms, audit, reset.
- Seeded Nordhav Engineering users, statuses, disciplines (v0 shares code `KZ`; v1 splits Completion to `KY`), units, and 48 shared activity types plus the named piping, instrumentation, safety, and LCI lines.
- Connect methods on `NavigationService`: `GetVocabularies`, `GetNormLibrary`, `MapTerm`. The mock server delegates to `createEpciDataService`. `@epci/client` maps the responses onto the EPCI types.
- Company overview reads them. It shows status, discipline, and norm-activity counts, and lists unmapped terms with Accept. It does not branch on company codes.

## Stop — workflow markdown cannot carry the document editors

`parseWorkflowMarkdown` in `platform/src/klibtemplates/src/workflows/workflowMarkdown.ts` is a heading grammar:

- `#` title, prose, `object:`, then only `## Inputs`, `## Conditions`, and `## Work`.
- Inputs are `- name | kind` lines.
- Work items are `###` headings plus `kind:`, `owner:`, `new:`, `existing:` fields.
- `printWorkflowMarkdown` round-trips that shape. Existing seeds such as `# KR - Procurement Package` depend on it.

The document format in the prompt is a different language: YAML front matter, `## Section {#id required}`, and `:::table` / `:::fact` / checklist `- [ ]` fences. Feeding that file to `parseWorkflowMarkdown` fails (`unexpected heading`) or swallows the body as description. Teaching the workflow parser to accept front matter and fenced blocks would change the function that Workflow Studio and the estimator call, and a workflow `##` section that is not Inputs, Conditions, or Work is already an error.

Section 12 says to stop instead of routing around that. Editors-core is not started. A document parser has to be a new module that does not modify `parseWorkflowMarkdown`. That needs an explicit go-ahead.

## Workflows

| Workflow | Result | Notes |
| --- | --- | --- |
| W1–W8 | not run | Phases 3–9 are not built. |

## Phase 2a — document-grammar parser/serialiser (done)

- New module `packages/mock/src/epci/documents/parseDocumentMarkdown.ts`: pure
  `parseDoc(md): ParsedDoc` / `serialiseDoc(parsed): string`, plus `DocParseError`
  (carries a 1-based `line`). Entirely separate from `parseWorkflowMarkdown` /
  `printWorkflowMarkdown`: no import either way, no shared code, zero changes to
  the workflow parser or its call sites. Verified: bounded search over
  `apps/desktop/src`, `packages/client/src`, `packages/mock/src`,
  `packages/proto/src` returns zero hits for `parseWorkflowMarkdown` /
  `printWorkflowMarkdown` before and after (the old `WorkflowEditor.tsx` wiring
  is already deleted on this branch; the workflow parser itself lives in the
  sibling `platform` checkout, untouched).
- Grammar covered: YAML-ish front matter (incl. worksheet `columns:` lists),
  `## Title {#id [required] [owner=..] [state=..] [locked]}` sections,
  `text` / `:::table` / `:::ref` / `:::fact` / `:::decision` /
  `:::open-question` blocks, checklist `- [ ] {#id role=.. hold evidence=.. task=..}`
  items, and the bare worksheet table. Strict: unknown keys/blocks/flags,
  missing fences, bad table shapes, duplicate ids, and `- [` lines that are not
  valid items all throw with a line number.
- Canonical serialisation rules are documented in the module header (no blank
  line after a heading; one blank between blocks; consecutive checklist items
  stay consecutive; attribute order fixed; values with spaces are quoted).
- Seeds `packages/mock/src/epci/seed/documents.ts`: full §9 content for DOC-0042,
  DOC-0051, DOC-0060, DOC-0071, DOC-0007 (Purpose left empty per spec; two
  DOC-0071 sections `state=ready`, rest default `not_started`). Tests
  `parseDocumentMarkdown.test.ts` loop `serialiseDoc(parseDoc(md)) === md` over
  all five, plus structure spot-checks, a decide-d1 mutation round-trip, snap
  and `promotes` round-trips, and 8 error-line cases.
- Checks: `tsc` clean; `biome check` on the three new files exits 0 (70
  `noNonNullAssertion` warnings remain — same warning category as the
  pre-existing Phase 1 test file; no errors; formatting clean).
- Tests could NOT run under vitest in this sandbox: every suite (including the
  untouched `dataService.test.ts`) dies at startup with
  `getaddrinfo ENOTFOUND localhost` (sandbox `/etc/hosts` has no localhost
  entry). Instead replicated every assertion in the test file via throwaway bun
  scripts (`/tmp/verify-2a.ts`, `/tmp/verify-2a-extra.ts`, kept out of the repo):
  all pass. The committed `.test.ts` must still be run with vitest on a normal
  machine before this counts as fully verified.
- Decisions: (1) module lives in `packages/mock` per the spec's suggested home;
  editors-core (2b, renderer side) cannot import `@epci/mock`, so when 2b needs
  parse/serialise in the renderer, relocate the pure module to
  `packages/client/src/epci/` (prod dep, no cycle: client has no prod dep on
  mock); (2) package-section runtime state uses a `state=` section flag
  (`not_started` default, `ready`) — §5.2 lists only required/owner/locked, but
  §6.5 needs per-section state somewhere and the flag keeps it in the markdown;
  (3) `task=` item attribute and `promotes` column parsing exist, but seeds
  carry no `task=` links yet (promotion wiring is phase 4/5); (4) package
  attachments have no v0 block type ("Nothing else"), so DOC-0071 carries no
  attachment syntax — 2b/phase 7 must decide between a new fence type (extends
  the v0 list deliberately) or attachments-as-RPC-metadata.
- Open for later: the committed `.test.ts` still needs one real vitest run
  outside this sandbox; `biome check .` at repo root is already red from Phase 1
  (`company-v0.ts` formatting, `dataService.test.ts` assertion) — not touched.
- Correction (2b): the 2a "zero hits" grep claim was wrong — `CompanyScreen`
  does reference `WorkflowStudio` via a lazy `@platform/klibtemplates` import.
  What holds and was re-verified in 2b: the workflow parser module and that
  import were not touched in any way (no in-repo file imports
  `parseWorkflowMarkdown` / `printWorkflowMarkdown` at all; the parser itself
  lives in the sibling `platform` checkout).

## Phase 2b — editors-core (done, needs a real vitest + app run outside the sandbox)

- Parser moved `packages/mock/.../documents/` → `packages/client/src/epci/documents/`
  (pure, zero deps; the renderer cannot import `@epci/mock`). New pure
  `lintDocument.ts` beside it (DocumentTypeDef rules → LintResult[]; `refs_resolve`
  checks tag targets against a caller-supplied tag list; task/deliverable refs
  resolve trivially until a registry exists).
- Contract types added to `packages/client/src/epci/types.ts` (DocumentTypeDef,
  LintRule/Result, DocumentObj/Summary/Revision, Attestation, Handover, Proposal,
  Change, MonitorConfig, CompanyPolicy). `packages/mock/src/epci/types.ts` is now
  a re-export of the client contract (it was an identical duplicate).
- Mock imports the client grammar via relative `../../../client/...` paths
  (type + runtime). `@epci/client` is not linked into `packages/mock/node_modules`
  and adding the dep would need a registry install; revisit when the workspace
  allows it.
- Proto: 9 new RPCs on NavigationService (`ListEpciUsers`, `GetEpciSession`,
  `SwitchEpciSession`, `ListEpciDocuments`, `GetEpciDocument`, `SaveEpciDocument`,
  `ListEpciRevisions`, `LintEpciDocument`, `ListEpciAudit`) + messages. `task
  proto:gen` (`buf generate`) clean; `packages/proto/src/index.ts` exports added.
  Server maps EpciError → Connect codes (missing document → NotFound, stale
  revision → FailedPrecondition, bad markdown → InvalidArgument); client maps
  them to `EpciNotFoundError` / `EpciConflictError` / `EpciValidationError` /
  `EpciForbiddenError` (spec §7.2).
- Mock store: 5 seed documents with owners/statuses from front matter (status
  label/code matched case-insensitively, fallback `st-draft`), per-doc revision
  history (seed revision kept as first entry), server-side save (strict parse,
  id check, optimistic-concurrency conflict, revision letter bump A→B with the
  front-matter line rewritten, audit `save_document`), server-side lint with the
  known-tag set built from seed `ref` targets. `DOCUMENT_TYPES` seed (6 types,
  templates, required sections, lint rules, review policy). `resetDemoData`
  reseeds documents too.
- `agentService` (`packages/client/src/epci/agent.ts`): scripted, all 7 spec
  skills with canned steps + one Proposal each; `delayMs` injectable (tests use
  0). Only accepted proposals change data (phase 3+ will call `decideProposal`).
- Renderer `editors-core/`: `useEpciDocument` (load, 1.5 s autosave, save states
  incl. conflict + failed/retry, reload, keep-mine-as-suggestion, suggestions,
  per-block authorship, review checkboxes/comments local-only until phase 3
  attest RPCs), `EditorShell` (header with title/rev badge/status-kind badge/
  owner/demo-user switcher/Ask-agent/Hand-over-when-provided; Edit/Review/Read/
  Markdown tabs via ViewPills; side panel Outline/Open-items/Lint/History/
  Handovers; footer save state; conflict dialog; Ctrl/Cmd+S, Ctrl/Cmd+K),
  `StructuredDocView` (+ exported `DocBlockView`, content-keyed lists),
  `TextBlockEditor`, `DocStatusBadge` (kind→tone, never code), `AgentDrawer`
  (draft_section skill → steps → before/after diff → Accept/Reject).
- Edit tab in 2b: text blocks editable (edit mode direct, suggest mode records
  per-block suggestions with Accept/Reject); other blocks read-only; worksheet
  Edit shows a pointer to the Markdown tab (real worksheet editing is phase 5).
  Review tab: read-only + per-section Reviewed checkbox (local state) + per-SECTION
  comment box (spec says per block; section-level is the 2b staging until phase 3
  attest RPCs). Modes edit/suggest live on the Edit tab; Review/Read tabs are the
  review/read surfaces.
- ~~Documents place~~ (reverted same session, see correction below): the
  `global-documents` seed, `PlaceId documents`, `{kind:'document'}` focus,
  `DocumentsScreen`/`DocumentScreen`, and `RouteNames.documentTitle` were all
  removed again. Documents are per project/phase and open only in the session
  companion.
- Tests: mock `dataService.test.ts` documents slice (seed/lint/save/conflict/
  revisions/audit), client `lintDocument.test.ts`, `agent.test.ts` (all 7 skills),
  client `client.test.ts` Connect integration (session + full doc lifecycle;
  asserts the seeded `thread-turnaround` links), renderer `EditorShell.test.tsx`
  (renders `EpciCompanionDoc`: header/tabs/lint/history panels, markdown edit,
  autosave with fake timers, review checkbox, plus a companion test proving an
  EPCI doc opens in the workbench without the Ask-agent button). Renderer
  `workspaceClient` stub extended with the new methods.
- Checks: `tsc` clean in client + mock; desktop tsc shows only the 12
  pre-existing errors in untouched files (`@platform/*` imports, WorkBoard,
  motion test, EstimationScreen, MyWorkScreen). Biome on 2b files: 0 errors
  attributable to 2b (6 remaining errors are pre-existing branch drift in
  `WorkspaceBody`/`WorkspaceScreen`; `noNonNullAssertion` warnings match the
  Phase 1 precedent; two intentional `biome-ignore`s with reasons, same pattern
  as `useWorkspaceQuery`).
- Vitest cannot start in this sandbox (no localhost DNS; even untouched suites
  die at startup) and the sandbox blocks socket binds, so no suite or app run
  happened here. Instead replicated every mock/client assertion headlessly via
  bun (`/tmp/verify-2b.ts`, `/tmp/verify-2a*.ts` updated for the parser move):
  all pass. The committed `.test.ts/.tsx` files MUST be run with vitest on a
  normal machine, and the Documents screens opened in the app, before 2b counts
  as fully verified.
- Decisions: (1) type display was dropped with the list (returns with a
  `listDocumentTypes` RPC in phase 3/9); (2) demo-user switcher lives in
  the shell header for now, moves to the app header in polish; (3) status
  changes and handover dialog are phase 3 — shell hides the Hand over button
  unless `onHandover` is provided; (4) DOC-0051 owner `u-tor`, DOC-0060/0007
  owner `u-kari` (spec names no owners for these); (5) worksheet package-section
  `state=` flag from 2a retained; package attachments still open (no v0 block
  type) — phase 7 decision; (6) shell `agentButton` prop (default true) is set
  false in the companion — the session chat is the agent interface, the drawer
  would duplicate it; (7) DOC-0042 + DOC-0051 ride on `thread-turnaround`'s
  old document links until project-data seeds land (worlds differ: EPCI docs
  say `proj-alfa`, workspace threads say refinery-TA).

## Spike — Tiptap schema + agent transactions (done, needs libui + install to land)

- Direction change (review): co-editing goes Google-Docs-style — Tiptap
  (ProseMirror) schema + position-mapped agent transactions, not whole-markdown
  saves. Licenses verified MIT throughout (Yjs, ProseMirror, Tiptap incl. the
  collaboration extension, Hocuspocus, Loro, prosemirror-suggestion-mode).
- This repo already vendors Tiptap 3.23.1 in `@keska/ui`, so the spike imports
  editor primitives from `@keska/ui` (no new dep for the schema half).
- New `editors-core/tiptap/`: `epciSchema.ts` (epciSection atom with id/title/
  flags, epciText paragraph runs, epciFact atom, epciDecision with inline
  content, custom doc content `epciBlock+` so stray paragraphs fail `.check()`),
  `epciConverters.ts` (ParsedDoc ↔ Tiptap JSON; tables/refs/checklists throw an
  explicit spike-boundary error), `epciAgentTx.ts` (`agentSetSectionParagraph`
  via real transactions + `mapPositionThrough` wrapping `tr.mapping.map` — the
  slot Yjs RelativePosition will fill), `epciTiptap.test.ts`.
- Proven (bun replication of every test assertion + tsc, since vitest cannot
  start in this sandbox): schema rejects non-EPCI blocks; fixture round-trip
  text/fact/decision with flags and quoted values is byte-identical;
  agent replace/insert work through transactions; stale-position proof — human
  types at a paragraph start while the agent's anchor predates it, the mapped
  anchor lands exactly right while the naive integer offset corrupts mid-word
  ("Isolate modu Stay clear.le M2.").
- Libui addition (applied in the sibling checkout, needs its own PR — purely
  technical, no UI): `packages/ui/src/tiptap.ts` re-exporting Document,
  Paragraph, Text, Node, resolveExtensions, getSchemaByResolvedExtensions,
  mergeAttributes, JSONContent, EditorState, Transaction (+ index.ts lines).
  Until `bun install` refreshes the workspace snapshot, committed code that
  imports these from `@keska/ui` fails tsc/vitest locally — dev serve works
  immediately via the live-src alias. Verified instead via a throwaway harness
  (/tmp/spikecheck, temp tsconfig paths + preload alias onto the live libui
  module): tsc clean, all runtime assertions pass.
- Open: Yjs runtime NOT installed (no network/registry here; not in any cache)
  — sync layer, awareness, and suggestion marks are still to come. Marks are
  dropped in conversion (seeds carry none) — must be addressed before rich text.

## Regroup — Claude-artifact companion, per-session panes, subagent fan-out (in progress)

- Review feedback accepted: the full-page EditorShell crammed into the
  companion was the wrong pattern; tabs were dead-ends (not properly
  closable/openable, no + for new docs); the editor surface was unstyled;
  nested tabs/pills do not fit a side pane. Target is now explicitly Claude's
  artifact panel: slim header (title, revision selector, status, close),
  clean content, no inner tab bars or mode pills — with our EPCI-only editors
  (checklist holds/evidence, worksheet grid, package matrix) rendering inside
  that frame in their own phases.
- Per-session panes are now structural: `openDocumentsByThread` in
  `WorkspaceScreen` (each thread keeps its own open/active docs; leaving a
  session no longer wipes them), so parallel sessions keep separate side
  content. `createEpciDocument` + `ListEpciDocumentTypes` RPCs added
  (proto/server/client/mock + tests, verified) to unblock the "+" flow.
- Libui patch applied in the sibling checkout (needs its own PR — technical
  only, zero UI): `packages/ui/src/tiptap.ts` re-exporting Document, Paragraph,
  Text, Node, Extension, EditorContent, useEditor, getSchemaByResolvedExtensions,
  resolveExtensions, mergeAttributes, JSONContent, Transaction, Schema,
  EditorState (+ index.ts lines), all 3.23.1. Until `bun install` refreshes the
  workspace snapshot, tsc/vitest fail ONLY on those missing names (verified
  clean against the live module via a throwaway tsconfig); dev serve works
  immediately via the live-src alias.
- Three subagent tracks fanned out with disjoint files, no-commit rule, and
  the same verification bar: (A) DocPane artifact-style panel replacing
  EditorShell in the companion (header with version-selector read-only
  preview, problems strip instead of side panel, no modes/review tabs —
  review returns with phase-3 attest RPCs); deletes EditorShell + ports its
  tests; (B) editor quality — styled nodes with Titanium tokens, block insert
  menu, table add/delete row via raw PM transactions (no marks/suggestion-marks/
  prosemirror-tables: first would not survive the markdown round-trip, rest are
  blocked on missing installable deps — all noted as follow-ups); (C) tab
  close fix, "+" menu (new doc via createEpciDocument with documented
  projectId fallback, open existing), chat→doc affordance where the plumbing
  exists (libui/chat untouched, else deferred with reasons).

## A2 continued — table/ref/open-question nodes (done, needs install)

- The flagship DOC-0042 fell back to textareas (isolation table). Added
  `epciTable` (first row is the header, matching the markdown convention;
  cells stay editable inline, row add/delete stays in the Markdown tab for
  now), `epciRow`, `epciCell`, `epciRef` (atom: targetType/target/snap) and
  `EpciOpenQuestion` (inline content, id/owner, no state) to the schema,
  converters both ways, and the Edit-tab extensions list. Full DOC-0042
  round-trips byte-identically (verified headlessly and in a mounted editor).
- Boundary moved with it: converters now throw on checklist items (phase 4)
  and worksheets keep their explicit early rejection + shell callout (phase 5).
  Fallback textareas remain for anything unsupported.
- Two real bugs caught by the harnesses: (1) new nodes written with top-level
  `attrs:`/`parseHTML:` arrays are silently ignored in Tiptap v3 — must be
  `addAttributes()` + `parseHTML: () => [...]`; all node definitions are now
  in that form; (2) transactions built against a foreign schema instance are
  silently dropped — the agent path always uses `editor.schema`.
- Same verification as before, extended: temp-tsconfig tsc clean; Biome clean
  (1 pre-existing-category warning); headless suite green; happy-dom mounted
  run of the FULL DOC-0042 renders sections/paragraphs/table cells/refs/
  questions, applies the agent insert live, and syncs markdown; hook
  suggestion test green. Desktop tsc: only pre-existing errors plus the
  expected missing-`@keska/ui`-export cascade, which disappears after the
  libui PR + `bun install`.

## A2 completion — live Tiptap editing in the companion (done, needs install)

- The spike is now visible in the app: EPCI documents whose blocks are all
  text/fact/decision open a live Tiptap editor in the session companion
  (`EpciCompanionDoc` → `EditorShell` Edit tab → `EpciTiptapView`). Anything
  with tables/refs/checklists/worksheets keeps the previous textarea editing
  (explicit fallback, covered by a test); DOC-0042's isolation table currently
  forces that path, DOC-0007-style docs get the live editor.
- Agent edits land as live ProseMirror transactions on the mounted editor
  (`agentSetSectionParagraphTr` on `editor.schema` — never a foreign schema
  instance, whose nodes are silently dropped; that exact bug was caught by the
  harness and fixed), then sync to markdown through the existing autosave.
  The markdown tab / conflict reload / reject flows reset the editor via a
  `resetSignal`.
- Suggest mode in the live editor records one coalesced whole-draft suggestion
  per base revision (no per-keystroke pile-up); accept applies, reject resets
  the editor. Review/Read/Markdown tabs, side panel, lint, history unchanged.
- Libui addition applied in the sibling checkout (needs its own PR — technical
  only, no UI): `packages/ui/src/tiptap.ts` re-exporting Document, Paragraph,
  Text, Node, Extension, EditorContent, useEditor,
  getSchemaByResolvedExtensions, resolveExtensions, mergeAttributes,
  JSONContent, Transaction, Schema, EditorState (+ index.ts lines), all 3.23.1.
- Verified: headless suite (schema strictness, round-trip, boundary, agent op,
  stale-position proof with the naive-offset corruption case), a happy-dom
  mounted-editor run (renders sections/paragraphs/decisions; agent transaction
  lands live with markdown sync), and a renderHook run (suggestion coalescing +
  reject) — all green via throwaway bun harnesses. Temp-tsconfig tsc against
  the live libui module is clean; desktop tsc shows only pre-existing errors
  plus the expected missing-`@keska/ui`-export errors, which disappear after
  the libui PR + `bun install` refreshes the workspace snapshot (dev serve
  works immediately via the live-src alias). Committed vitest files cover the
  same ground and must run on a normal machine.
- Still open: Yjs sync + awareness + suggestion marks; table/ref/checklist/
  worksheet node types (phases 3–5).

## Correction — documents live in the session companion, not the sidebar

- Review feedback: documents are per project/phase, and the product pattern is
  Cursor/Claude-style — agentic chat is the main editing interface, the document
  is the secondary content view. A global Documents sidebar place was wrong, and
  the full-page editor screens (`DocumentsScreen`/`DocumentScreen`) are deleted.
- What the app already had (and 2b now plugs into): `WorkspaceScreen` keeps
  `openDocumentIds` per session, `SessionLinkedDocumentActions` offers linked
  docs as "Open …" buttons, and `DocumentCompanion` renders them in a Workbench
  next to the chat, auto-expanding via `ExpandCompanionWhenDocumentsOpen`.
- 2b changes: `WorkspaceScreen` loads `listEpciDocuments()` into state and passes
  them to the linked-actions (title lookup) and the companion; `DocumentCompanion`
  renders EPCI ids through the new `editors-core/EpciCompanionDoc` (loading /
  error / `EditorShell` with `agentButton={false}`) and keeps the old textarea
  editor for legacy docs; `thread-turnaround` links DOC-0042 + DOC-0051 so the
  path is demoable today (open the Isolation checklist session → Open buttons →
  companion shows the procedure with full shell: tabs, side panel, autosave).
- Staging gaps: EPCI list is not yet filtered by the session's project/phase
  (ids live in different seed worlds); agent proposals still apply only through
  the shell drawer (standalone) — chat-driven edits to the open doc are future
  work that will need the session to apply proposals.

## Integration review — tracks A+B+C + per-session panes (done, verified as far as this sandbox allows)

- Per-session companion panes landed (`openDocumentsByThread` in
  `WorkspaceScreen`; leaving a session no longer wipes its docs). Verified via
  temp-tsconfig tsc + biome; behaviour covered by committed tests for normal CI.
- A latent ordering hazard in my own per-session edit (state derived before
  `sessionThreadId` was declared) was caught by a track's tsc run and is fixed
  in the tree (declaration now precedes use; no TS2448 remains).
- Track A (DocPane artifact panel, EditorShell deleted, DocPane.test.ts)
  reviewed file by file: matches the Claude-artifact spec (slim header with
  revision dropdown + read-only preview + Back, demo-user switcher, markdown
  toggle, problems strip, conflict dialog, agent drawer wiring, fallback
  textarea path). Verified headlessly end to end in this sandbox with a mounted
  happy-dom DocPane: header renders, markdown toggle round-trips an edit back
  into the live Tiptap editor, agent drawer Accept lands new text live via
  transaction and autosave fires with it, fallback path intact.
- Track B (styled Tiptap + insert menu + table add/delete) reviewed: new
  `epciBlockTx.ts` (pure insert/delete transactions), `Toolbar.tsx` (block
  insert menu + ref dialog + table row buttons, all dispatching on the live
  editor's own schema), styled `renderHTML` per node with Titanium tokens, no
  new libui needs. Fixed during integration: two `renderHTML` content-hole
  violations of the same class as the 2a finding (decision + open-question
  cards rendered `[header, 0]` — the hole must be the only child; wrapped the
  editable content in an inner div). Same class of bug is now explicitly
  forbidden for future node work: always wrap content holes.
- Track C (closable tabs with explicit close buttons + middle-click, "+"
  menu with new/open document, `NewDocumentDialog` with type picker,
  chat-referenced EPCI docs surfaced via `findReferencedEpciTerms` against
  known ids only) reviewed: matches spec, no libui/chat changes, honest
  documented fallbacks (`resolveNewDocumentProjectId`, thread links for seeds).
  Its committed tests could not run here (vitest needs localhost) — covered by
  the same harness pattern on a normal machine.
- Test-harness note (my own probe, not product code): happy-dom in THIS
  sandbox needs `fireEvent.input` (not `.change`) for React textarea
  onChange; committed tests correctly use fireEvent.change for real CI.
- `createEpciDocument` + `ListEpciDocumentTypes` RPCs landed (proto, regen,
  server, client, mock store with template fill + id sequencing, error mapping,
  mock tests) and verified headless end to end.
- Biome clean on all touched/new files (one pre-existing-category warning in
  my own hook test). Desktop tsc: only pre-existing drift errors plus the
  expected missing-`@keska/ui` tiptap exports, which disappear after the libui
  PR + `bun install`.
- Still needed from the user, unchanged: merge the libui tiptap re-export
  (`packages/ui/src/tiptap.ts` + index lines, in their checkout) and run
  `bun install` to refresh the workspace snapshot — until then tsc/vitest stay
  red on exactly those imports and nothing else.

## Restructure — solo W3 stopped, relaunched as parallel wave1 (user direction)

- The sequential W3 workflow (data -> UI -> verify) was stopped minutes after
  launch, before producing anything, and replaced with one workflow running
  parallel agents per wave: A[w3data, seeds] B[w3ui, docactions] C[w3verify,
  checklist-ui] D[worksheet-ui, package-ui]. Shared checkout, no isolation
  (sequential waves must see each other's files); parallelism is safe by
  disjoint file ownership written into every brief (stub + DocPane each have
  exactly one writer per wave). Prior A/B/C native subagents already proved
  same-checkout parallel writes work.
- Wave2 (separate workflow after): W5 estimate data+UI, W7 findings data+UI,
  W1 onboarding, W2 project-from-template, final verify.

## Wave1 integration (orchestrator, done — verified as far as this sandbox allows)

- Wired WorksheetView + PackageView into DocPane (checklist -> package
  [typeId==='multidisciplinary-requisition' + client + session gate] ->
  worksheet -> tiptap -> sections). PackageView gets doc/parsed/session/users/
  vocab/client + onSectionTextChange (first text block via handle.editTextBlock)
  + onStateChange (flags.state rewrite via serialise round-trip). serialiseDoc
  carries state= flags exactly (seeds proved it).
- Enforced ground rule 3: WorksheetView's localStorage filter persistence
  removed (filterStorageKey/loadFilters/saveFilters deleted; filters are
  in-memory useState, reset on doc change). W6 "filter survives a reload"
  acceptance is therefore NOT met across a real reload — honest gap; view
  prefs need a server-persisted home outside this mock's scope. Test rewritten
  to in-memory narrow/clear behavior.
- Biome clean on all 6 wave1 UI files. Temp-tsc shows only the known
  harness-artifact class in wave1 files (implicit-any on libui Dialog
  onOpenChange / Checkbox onCheckedChange — resolves under the real desktop
  config); zero errors in HandoverDialog/PackageView/stub/companion files.
- Committed vitest suites run HERE: WorksheetView 6 + PackageView 3 +
  ChecklistView 4 + HandoverDialog 4 = 17/17 pass.
- Headless end-to-end probe (/tmp/verify-wave1.ts): 14/14 — 5 seeds load +
  round-trip, DOC-0071 owner+state flags, handover create/block/accept/owner
  move, both promotes, checkRelease not-ready with 6 conditions.
- Deviations kept: EpciTask uses flat sourceKind/sourceDocumentId/sourceItemId
  (not spec's {type,id}) — carries doc+item ids the spec shape cannot; serves
  W4 acceptance better. checkRelease appends a lint-clean condition (6 total).
  role=construction promotes unassigned (no ROLES match) per spec fallback.
- Carried to wave2: estimate/findings seed loader wiring (needs contract types
  wave2 defines); DocPane<->EpciCompanionDoc import cycle (works under vite);
  onPromoted reload skipped while draft dirty.
- User blockers unchanged: libui tiptap re-export PR + bun install.

## Polish waves (queued, user direction — run only after the plan is complete)

- User reports the flows "didnt make sense at times" — after wave2 lands and
  is integrated, run polish waves before calling the plan done: (a) flow-
  coherence pass fixing W3 (banner -> inbox -> accept/edit/done/hand-back),
  W4 run-mode, W8 matrix -> release -> issue, W5 freeze -> Master Plan
  budgets end to end; (b) testing wave filling committed-test gaps and
  re-running every suite runnable here; (c) the spec section 13 delivery
  report (per-phase lines, W1-W8 pass/fail table, decisions, gaps, RPC-use
  list) written to mock-notes.

## Wave2 integration (orchestrator, done — verified as far as this sandbox allows)

- All 8 reports read. Builders delivered: estimate data (types, proto, store +
  compute/freeze maths, tests), findings data (types, proto, store, decide/
  dismiss, detect_findings skill, tests), EstimateView, NeedsAttentionView,
  w1w2 data (import/publish/preview/create + propose_company_data + tests),
  CompanyWizardView, NewProjectDialog (+PinnedCompanyDataChip), final-verify.
- Adjudicated final-verify's 4 non-allowed desktop tsc errors
  (withViewTransition.test, WorkBoard compact density, EstimationScreen
  projectName): confirmed via git status they sit in other agents' in-flight
  files no wave1/wave2 builder touched — not regressions, not mine to fix.
- Fixed one genuinely pre-existing red: lintDocument.test.ts row-owners
  expectation ignored the (spec-correct) required-filled finding for the
  section-less fixture; widened the expectation with a comment. Suite green.
- Independently ran here: mock suite 46/46 (incl. estimate 6, findings 6,
  onboarding 6, dataService 21), wave2 renderer suites 14/14 (EstimateView 4,
  NeedsAttention 4, Wizard 2, NewProject 4). Biome clean on wave2 files
  (2 pre-existing-category warnings). Client Connect test still needs real
  localhost (environmental, for normal CI).
- Remaining gaps (polish waves next): none of the wave2 views are MOUNTED
  (all reported wiring instructions only) — EstimateView, NeedsAttentionView,
  CompanyWizardView, NewProjectDialog + chip need host-screen wiring; flow-
  coherence fixes; test gaps; the spec-13 W1-W8 report.
- User blockers unchanged: libui tiptap re-export PR + bun install +
  real browser/CI for the rest.

## Crash triage — Maximum update depth in Base UI Select (user-reported, open)

- User pasted a React "Maximum update depth exceeded" crash whose stack runs
  through Base UI Select store update in a mount effect.
- Ruled out with a throwaway real-service probe (7/7 green, then deleted):
  DocPane mounts for DOC-0042/0051/0060/0071 (tiptap mocked to null),
  HandoverDialog incl. picking a user, NeedsAttentionView incl. real accept of
  finding 2 (row leaves, placeholder shown), EstimateView — all against the
  real dataService, no loop. The decideProposal wire shape ({proposal,
  finding?} via server lookup + client mapping) was verified correct along
  the way; an early probe failure was the probe bypassing that layer.
- Suspects not yet reproducible here: transient mid-edit HMR state while
  polish mounts rewrote 3 host screens live; mount sites themselves;
  DocPane's own selects (unmountable here — tiptap chain broken in sandbox);
  other agents' code. Polish workflow stopped before diagnosis; relaunch
  on hold until the crash screen is known.
- mount-all review flag (independent of crash): EstimationScreen was
  replaced wholesale instead of minimally mounted; CompanyScreen props
  changed. Awaiting crash answer before deciding revert vs repair.

## New spec (build prompt v2 + epci-mock-screens.html) — reconciliation

- Retired: Edit/Review/Read/Markdown modes (we already comply — DocPane has
  no modes; markdown toggle must become a View-source dialog).
- Visual reference epci-mock-screens.html (8 interactive screens) is now the
  feel target: canvas header (status chip popover, outline popover, overflow
  menu, toasts with Undo), suggestion bar + inline pills, comment threads,
  slash menu, floating toolbar, hold band, inline evidence panel, worksheet
  action bar, package header with Issue gating popover, needs-attention
  drawer with J/K/E keys, handover dialog (segmented kind, suggested
  recipient, scope chip, agent-drafted note, collapsible context preview,
  Recall), states gallery. Match structure/behaviour via libui; never its CSS.
- New build: Comments/Suggestions as separate anchored objects + 7 RPCs
  (absent from our tree); agent output must stream as suggestions with chat
  result cards, never prose (listed as a known screenshot issue).
- Contract migrations required: Task.source -> {type,id} (we built flat
  sourceKind/sourceDocumentId/sourceItemId); Finding -> {title, evidence[],
  objectRefs[], monitorId} (we built {message,objectId,kind,severity});
  getEstimate(projectId) (we built getEstimate(estimateId)); sender Recall
  on handovers (no RPC path today).
- W4 alignment: evidence INLINE panel (we built a dialog), hold as band
  with dimmed later items (we built banner + chip).
- Screenshot issues queued: stale [not_found] banner (fixed — companion no
  longer calls legacy getDocument for EPCI ids; banners use plain words),
  incomplete onboarding, placeholder catalog tiles, agent prose output
  (partial — chat draft Purpose streams canvas suggestions; landing chips
  retargeted to DOC-0042 story).
- Polish workflow stopped mid-run for the tab crash; its mount-all rewrote
  3 host screens wholesale (EstimationScreen replaced, CompanyScreen props
  changed) — must be repaired to minimal mounts, not kept. Flow-audit
  findings from that run are lost with its journal; alignment re-verifies.

## Tab-loop crash — fixed and verified (orchestrator)

- Root cause: WorkspaceScreen passed `onActionError={(m) => setActionError(m)}`
  inline to DocumentCompanion. Every render created a new callback identity ->
  ensureDocumentDraft -> syncOpenDocument recreated -> the mount-sync effect
  refired every render -> setLayout + onActiveDocumentIdChange -> parent
  setState with a new object -> rerender -> repeat. Settles never; any open
  document tab spins forever (Base UI Select store update is where React's
  depth guard trips, but the Select is the victim, not the driver).
- Fix (WorkspaceScreen.tsx only): stable `handleActionError` useCallback +
  no-op guard in handleActiveDocumentIdChange (`prev.active === id` returns
  current, so React bails with zero renders). Biome + temp-tsc clean.
- Verified with a throwaway two-tab harness (deleted after): buggy wiring
  hangs the runner forever (async microtask loop - never throws, which is
  why it froze the app instead of erroring); fixed wiring mounts, settles
  in milliseconds, and switches tabs with aria-current following. 1/1 green.
- The probe also confirmed the earlier hang diagnosis: bunx re-downloads
  toolchains per run here; local node_modules/.bin/vitest must be used.

## Alignment integration (orchestrator) + spec-13 delivery content

Verified this session (all green): tsc zero in proto/mock/client; biome
clean on every touched file; proto-check in sync; mock 69/69; renderer
EPCI suites 56/56 (incl. NewProjectDialog 4/4 on the new RPCs, Suggestions
10/10, CommentThreads 7/7, Handover 6/6, NeedsAttention 8/8, Estimate 4/4,
Checklist 9/9, Worksheet 6/6, Wizard 2/2); headless seam probe 10/10
(W3 accept+recall, W4 promote source, W5 compute/freeze, W7 accept,
W1 publish + W2 create pinned v1, comments resolve). Desktop tsc shows
only pre-existing drift/tiptap/3-adjudicated errors; nothing from EPCI
files. Tab-loop fix intact (stable callback + no-op guard, probe-verified).

Built this session on top of the wave reports: seed brownfield template
`tpl-brownfield` (object: project_template, gated sections + HAZOP study,
3rd seed — existing two untouched); new RPCs
ListEpciWorkflowTemplates/GetEpciWorkflowTemplate end to end
(proto+regen+service+server+client+stub) because the dialog's platform
listWorkflows path could never see EPCI templates; NewProjectDialog +
stub + tests switched to them.

### W1-W8 (evidence-backed; browser hand-run outstanding — no browser here)
- W1 onboarding wizard: PASS (headless import->map-all->publish v1;
  wizard UI 2/2; data 8/8). W2 project from template: PASS (headless
  preview toggles + create pinned v1 with new template seed + RPCs;
  dialog 4/4). W3 handover: PASS core (create->block->accept->owner,
  recall->recalled, banner/dialog/inbox UI); review-handover per-section
  checkbox attestation not explicitly evidenced — gap. W4 checklist hold:
  PASS (hold band, inline evidence, promote->{type:'checklist_item'}).
  W5 estimate: PASS (percent-last maths, freeze->budgetHours, BoE doc).
  W6 HAZOP: PASS (rows/promote/filter/bulk, row-owners lint). W7
  findings: PASS (accept-2 -> datasheet placeholder + resolved, 8/8 UI).
  W8 package: PASS (request input -> handover, ready matrix, release
  green gating, checkRelease headless).
- Silent decisions: listComments open-only default; resolve toggles;
  no createSuggestion RPC (dataService-only); Finding.dismissedReason
  dropped to audit; template/finding-proposal tasks map to source manual;
  Task.source {type,id}; Finding {title,evidence,objectRefs,monitorId};
  getEstimate(projectId), others keep estimateId (spec 7.1 verbatim).
- RPC -> screen: get/compute/save/freezeEstimate -> EstimateView;
  list/decide/dismiss/getProposal -> NeedsAttentionView; build/create/
  respond/listHandovers -> HandoverDialog/DocPane/MyWorkScreen;
  promoteChecklistItem/startChecklistRun -> ChecklistView;
  promoteWorksheetRow -> WorksheetView; checkRelease -> PackageView;
  list/get/save/createDocument/listDocumentTypes -> companion/dialogs;
  import/publish/mapTerm/getVocab/getNormLibrary/listEpciUsers ->
  CompanyWizardView/Company; list/getWorkflowTemplate/preview/create ->
  NewProjectDialog; comments+suggestions RPCs -> threads/suggestion UI.
- Honest gaps: no browser verification (visual, keyboard, zoom, dark);
  live Connect round-trips (localhost binding); DocPane.test needs
  libui tiptap PR + bun install; desktop pre-existing drift errors;
  filter persistence dropped per ground rule 3 (in-memory only);
  Export PDF/DOCX/Duplicate/Delete are honest stubs; chat result-card
  wiring left as instructions; W3 section-checkbox attestation
  unevidenced.

## New spec versions (build prompt + onboarding + screens HTML, user-supplied)

- Ground rule 12 "guide, don't gate" is now law and explicitly overrides
  every "blocks/cannot/only" in the prompt: lint never blocks status
  changes (warnings returned, not thrown); issuing with warnings needs a
  reason stored on the revision; ownership/handover/frozen are advisory
  (quiet notice + name marking, never refuse); unmapped terms park via
  "Decide later" and the wizard continues; W4 check-without-evidence
  leaves a "no evidence" flag; W8 early issue succeeds with a reason.
- New RPCs required: changeDocumentStatus(id,statusId,override?) returning
  {warnings}; saveVocabulary/saveNormLibrary/getPolicy/savePolicy;
  listTasks/updateTask/listMyWork; listDeliverables/updateDeliverable;
  listTags; lintDocument; attestReview; (template RPCs already added by
  orchestrator). New skill seed: compile_requisition. Handover kind gains
  free-text Other; review attestation is per-section with opened tracking.
- Canvas behaviors from the demo HTML (read fully): divider drag/snap,
  collapse/expand, reopen-tab, scroll-preserve, sticky header, toast spec,
  relative dates, issued ribbon + create-revision, conflict inline banner,
  view-source tolerance, plain-words not-found, history timeline+compare,
  My Work handover sort/preview/open-at-block, command palette, floating
  toolbar, slash menu, suggestion chips, quoted chips, context chips.
- Libui demoted to helper: bespoke canvas/editor pieces in repo
  Tailwind+token style; libui only where it genuinely fits.

## Guide wave integration (orchestrator) + fix list

- Wired the missing Connect layer for changeEpciDocumentStatus +
  attestEpciReview (proto RPCs + regen, server handlers, client impl with
  lint refresh). Server tests added (3/3 over real Connect): status with
  warnings succeeds, issue-without-reason invalid, issue-with-reason
  stores note, attest appends + audits, save notice travels over the wire.
- Added EpciWorkflowTemplate RPCs (list/get with parsed objectType +
  inputs) end to end + seeded tpl-brownfield project template; NewProject
  dialog + stub + tests switched from platform listWorkflows (which could
  never see EPCI templates). Dialog + viewStates suites green (4/4, 15/15).
- Fixed 3 non-allowlisted tsc errors from parallel waves (workspaceClient
  kind union, CommentThreads fake missing template methods); fixed the
  CatalogScreens workflow test (button named by title; asserts Studio
  library mount now). Removed the duplicated legacy MyWork IncomingHandovers
  (banner on the doc handles Accept/Decline; HandoverRows owns the list).
- Wired anchor scroll-through (takeOpenAnchor on EpciCompanionDoc mount +
  1.5s highlight fade). canvasLayout localStorage use adjudicated as a
  deliberate, guarded, tested exception (chrome position, not data).
- Verified: proto/mock/client tsc zero; biome clean on touched files (rest
  pre-existing classes); mock 89/89; renderer EPCI suites green (viewStates
  15, Catalog 3, board 1, threads 7); headless seams 17/17 incl. new
  status/attest/template/notice paths; proto regen idempotent.
- W1-W8 evidence refresh: W1 park-then-publish verified headless;
  W2 end-to-end via tpl-brownfield verified (dialog list/get real);
  W3 attest + recall verified; W4 promote source verified; W5 freeze
  unchanged and verified; W6 filter in-memory only (rule 3 wins);
  W7 accept-2 verified; W8 issue-with-reason stored on revision verified.
- Remaining gaps (for the browser pass): full visual/keyboard/dark/zoom
  verification; DocPane.test + tiptap suites need libui PR + bun install;
  docs/mock-notes.md is the only log touched by me (children clean).

## Close-out: verification file handed off (orchestrator)

- Wrote /Users/gilbm/Downloads/epci-browser-verification.md: the full
  browser pass the user/browser-agent runs (0 crash regression, W1-W8,
  canvas behaviors, visual, keyboard, console) with a paste-back report
  table. Sections map 1:1 to the spec's acceptance tests + quality bar.
- Thrown-away probes this session: tab-loop harness, loop probe,
  import probe, workspace probe — all deleted after use; nothing committed
  from them. /tmp scratch (verify-*.ts, tpl-check, spikecheck) is outside
  the repo and safe to ignore.
- Deliberate deviations kept (all logged above): in-memory filters,
  canvasLayout localStorage exception, Task.source {type,id}, free-text
  handover kind + recall, no createSuggestion RPC, stub test doubles.

## Handoff: canvas rebuild goes to Claude (user decision)

- User asked Claude to recreate the mock at demo visual quality with real
  technologies. That supersedes the Tiptap-vs-contenteditable fork: no
  canvas rebuild wave from this side.
- Stable contracts Claude can rely on (all tested): proto + regen in sync;
  dataService (documents/handovers/estimate/findings/tasks/tags/company/
  comments/suggestions/workflows/templates); @epci/client incl.
  list/getEpciWorkflowTemplates, changeEpciDocumentStatus (warnings +
  reason), attestEpciReview, advisory save notice; seeds incl.
  tpl-brownfield; workspaceClient test stub mirrors all of it.
- Do-not-regress: WorkspaceScreen handleActionError useCallback + the
  prev.active guard (fixes the tab-loop Maximum-update-depth crash;
  verified with a throwaway harness, then deleted).
- This side is idle: no workflows running, no further edits planned until
  asked. Integration + verification available on request once the rebuild
  lands.

## Phase 2b engine wave staged (spec 15 + editor spike)

- New spec (2) + editor spike reviewed: canvas is TipTap on ProseMirror,
  suggestions/comments are marks, Yjs specified but NOT built, old
  contenteditable demo is behaviour-only reference. This supersedes the
  earlier "rebuild on raw contenteditable" direction.
- Unblocked offline verification: @tiptap/{core,pm,react,extension-link,
  extension-placeholder,extension-document,paragraph,heading,bold,italic,
  text}@3.23.1 + prosemirror-tables@1.8.5 exist in the bun store; symlinked
  into apps/desktop/node_modules (absolute targets) + declared in
  apps/desktop/package.json (next real `bun install` makes it durable).
  Headless ProseMirror schema/state/transaction + Node.create verified
  working here. No table/task-list/drag-handle/starter-kit offline: tables
  via prosemirror-tables patterns, drag via decoration, compose don't bundle.
- Import rule for engine code: @tiptap/* and prosemirror-tables directly,
  prosemirror primitives only via @tiptap/pm/*, never via @keska/ui (dist
  lacks the exports here). Target v3.23.1 APIs as installed; the v2 spike
  HTML is a behavioural pattern, not copy source.

## Phase 2b engine integration (orchestrator) + fix wave

- Installed @tiptap/* 3.23.1 + prosemirror-tables 1.8.5 offline: symlinked
  the bun store into apps/desktop/node_modules (absolute targets) and
  declared them in apps/desktop/package.json (next real `bun install`
  makes it durable). Verified headless: PM schema/state/dispatch,
  Node.create, tables module. Engine code imports @tiptap/* directly,
  never via @keska/ui (dist lacks the exports here).
- Wired the built engine into the live view: EpciHistory, EpciPaste,
  EpciSlashMenu, EpciMarkIndex mounted; EpciGutter REPLACED
  EpciEditorPlugins (verified superset: same dropCursor/Alt+ arrows/drag
  handle; keeping both would double-move blocks) + deleted the dead module
  + fixed the drag-handle test attr; removed the ad-hoc '/' keydown (new
  slash menu owns it); EpciBubbleToolbar mounted in the tiptap branch with
  Ask/Comment wired to setPendingComment; old floating toolbar gated to
  the fallback path only.
- Real crash fixed en route: blockRangeAt used $pos.index() unguarded —
  end-of-parent positions return childCount and .child() throws,
  crashing the gutter-decoration pass on real documents. Clamped to last
  child + empty-parent guard; audited all sibling .child() calls (rest
  guarded). Full renderer suite went 269/271 -> 271/271.
- Streaming text now renders in the canvas AgentWritingNotice (was
  discarded UI-side); Stop + accept flow unchanged and tested. Added
  blinking caret CSS (respects prefers-reduced-motion). Deliberately NOT
  mounted: duplicate SuggestionBar (DocPane's own bar owns accept/reject);
  EpciAgentStream chunks are NOT auto-dispatched into the live editor
  (would double-apply against the tested accept path) — the stream
  modules stay tested and available for the real-backend phase.
- Desktop tsc 64 -> 10 (tiptap wall gone); remaining 10 are the known
  environmental set. mock 89/89. Verification file extended (C.13-C.16).
