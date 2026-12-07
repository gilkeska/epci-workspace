# EPCI UI checklist (living)

Agents maintain this file via the **ui-checklist-feedback** skill. Entries are **preventive**, not ticket descriptions.

## Entry template

Copy for each new check (remove HTML comments before saving):

```markdown
### Ensure short imperative title
- **Added:** YYYY-MM-DD
- **From:** One sentence — what the user saw (optional if deduping into existing item)
- **Check:** What to do when building or reviewing similar UI
- **Verify:** How to confirm before merge (visual, token, component, or grep)
- **Tags:** tag1, tag2
```

## Active checks

### Float the slash menu on the line
- **Added:** 2026-12-07
- **From:** Typing / dumped an inline list into the section and left the placeholder always visible
- **Check:** `/` on an add line opens a fixed insert menu under the line: icon, name, hint, arrow keys, Enter inserts, Escape clears. The empty-line placeholder stays hidden until the section is hovered or the line is focused
- **Verify:** In a procedure section, type `/dec` and confirm the menu floats, Decision is highlighted, and Enter inserts a decision without leaving `/dec` in the document
- **Tags:** editor, interaction

### Wire every control that looks clickable
- **Added:** 2026-12-07
- **From:** Status, fact chips, suggestion accept, and typing after the first character looked finished and did nothing
- **Check:** A control that looks active must call the engine. Status sets `statusId`. Fact and reference chips open a source card at the chip. Suggestion marks pass the clicked element into a body-portaled accept pill. `expect` on typing reads the live store value, not the last render. An empty required section can insert a paragraph
- **Verify:** On DOC-0042, change Draft to In review, click “25 bar” and see its source, click the green suggestion and Accept, and type a second character in a table cell
- **Tags:** editor, interaction

### Keep a card icon off its label
- **Added:** 2026-12-07
- **From:** The decision mark sat against the word Decision with no gap
- **Check:** Decision, question, and note headers use `.epci-card-head__lead`: icon and label are flex siblings with an 8px gap, not an icon glued to the following text node
- **Verify:** On DOC-0042 the decision card reads as icon, then space, then “Decision · Open”
- **Tags:** editor, spacing

### Anchor comment threads to the text that was clicked
- **Added:** 2026-12-07
- **From:** The comment card opened at a fixed corner over the sidebar instead of beside the highlight
- **Check:** Opening a comment passes the clicked element’s `getBoundingClientRect()`. The card is portaled to `document.body` with `position: fixed`, placed under the anchor, and flipped above when it would leave the viewport. Do not use a constant `left`/`top`
- **Verify:** On DOC-0042, click the yellow “battery limits” mark or “Original text changed”. The card sits next to that text, not over the rail
- **Tags:** editor, layout

### Make Assign write a person
- **Added:** 2026-12-07
- **From:** Verified-by cells showed the word Assign and did nothing when clicked
- **Check:** A person column and a decision or question owner are a menu (`PersonAssignMenu`), not static text. Choosing a name emits `setCell` or `setAttr` `ownerId`. Unassign writes null
- **Verify:** On DOC-0042, click Assign on an empty Verified by cell, pick Kari, and the cell reads Kari
- **Tags:** editor, interaction

### Never save a section heading without a title
- **Added:** 2026-12-06
- **From:** Editing or clearing the section `h1` autosaved `##  {#purpose required}`, which does not parse; the canvas fell back to plain text
- **Check:** `serialiseDoc` and `tiptapToParsedDoc` must use `sectionDisplayTitle(title, sectionId)`. `useEpciDocument` runs `repairSectionHeadingMarkdown` when the draft fails to parse. Slash menu belongs in body paragraphs, not section headings
- **Verify:** Clear a section title in the editor — saved markdown stays `## Purpose {#purpose …}`. A broken `##  {#purpose required}` draft reopens as structured with Purpose restored
- **Tags:** editor, grammar

### Keep slash insert and table rows working in the document editor
- **Added:** 2026-12-06
- **From:** `/` could crash the page (slash menu used inline decoration widgets that were moved to `document.body`), and there was no UI to add or remove table rows despite the transaction helpers existing
- **Check:** Slash menu is painted only from the plugin `view` on `document.body` — no `Decoration.widget` for the menu. Document kind mounts `EpciTableToolbar` with Add row below / Delete row when the selection is inside a table
- **Verify:** In an empty paragraph type `/` — list opens, no error boundary. Click a table cell — table toolbar appears; Add row below adds a row
- **Tags:** editor, interaction

### Session companion stays 50/50 with chat
- **Added:** 2026-12-06
- **From:** Wide-editor work raised `maxFraction` to 0.92; `expandCompanion()` then opened the file pane almost full-width instead of the agent 50/50 split
- **Check:** Session `companionSizing` uses `KESKA_WORKSPACE_COMPANION_SIZING_AGENT` as-is (no `CANVAS_MAX_FRACTION` override). Cap `defaultFraction` with `min(remembered, agentMax)` so old `localStorage` values (0.7, 0.92) do not reopen wide
- **Verify:** Open a file tab in a session — chat and companion share the row ~50/50. Cmd+Shift+E / expand does not jump past half until product widens the cap again
- **Tags:** layout
- **Added:** 2026-12-06
- **From:** The procedure was still 60–70: a pale button row, a gray placeholder the same weight as body text, and a comment card that let the table show through
- **Check:** The canvas body is 14px. Suggestion and comment colours use `light-dark` pairs (green insert, red delete, yellow comment). The suggestion bar is a compact sticky card inside the page column, not a full-bleed tinted band. A comment thread is `.epci-overlay` with its own bordered `.epci-thread-input`, portaled to `document.body`. Person names in cells are the name, not a pill
- **Verify:** DOC-0042 in light theme: Scope shows green and red marks and a yellow "battery limits". The suggestion bar sits in the column with a short Accept all split. Clicking the highlight opens a solid card whose reply field hides the table
- **Tags:** editor, typography

### Keep editor text as text and controls as controls
- **Added:** 2026-12-06
- **From:** On the procedure, it was unclear what was a button, a field, or part of the freeform editor. Enter inside a suggestion accepted it. The title was a button that became a one-line input. The decision header did nothing. Comments opened in a corner.
- **Check:** Suggestion and comment marks stay editable text; Accept/Reject is a hover pill, not a key hijack. The page title is a contenteditable heading. A decision's header button toggles open/decided; its body is the editor. Clicking an empty required section inserts a paragraph. A comment opens beside the highlight. A person id in a cell is a name chip you select, not invisible text you type into
- **Verify:** On DOC-0042, hover the green replacement for Accept/Reject above the words. Click "Decision · open" and the left edge turns green while the question stays typeable. Click the empty Purpose note and a writing line appears. Click "battery limits" and the thread sits under the highlight. The title caret edits the heading in place
- **Tags:** editor, interaction

### Open the seeded procedure with the spike's tracked changes
- **Added:** 2026-12-06
- **From:** "Shutdown and isolation procedure, module M2" opened as plain paragraphs, while the spike shows a replacement, an insertion, a comment on "battery limits", and fact chips in the flow
- **Check:** First paint of DOC-0042 applies suggestion and comment marks on Scope. Serialising the editor omits `suggestion_insert` text, so autosave does not bake the pending change into the markdown. Fact and reference paragraphs sit inline as chips. Empty body lines show "Write here, or type / for blocks"
- **Verify:** Open DOC-0042. Scope shows struck "topside systems", the green replacement, a yellow "battery limits", and the green verification sentence. The suggestion bar is visible. Saving leaves the seed sentence "topside systems" in the markdown
- **Tags:** editor, typography

### Keep each document tab on its own document
- **Added:** 2026-12-06
- **From:** The checklist tab showed the procedure and save failed with “document id mismatch”, stuck on Not saved
- **Check:** `EpciCompanionDoc` is keyed by document id. `saveNow` must not send markdown whose front-matter id differs from the open document. Decision and open-question cards have a header (state, owner name) and a wrapping body; tables scroll with nowrap cells
- **Verify:** Open DOC-0042, then the HCE checklist. Each tab shows its own body. The procedure header returns to Saved. Purpose offers “Draft with agent”. The open question names Kari and wraps inside the card
- **Tags:** layout, shell

### Keep the document body inside the column
- **Added:** 2026-12-06
- **From:** Isolation table ran past the canvas edge, section titles used raw heading size, and verifier cells showed `u-jonas`
- **Check:** Section headings in the TipTap surface are `h1` and must be styled at ~1rem (do not assume `h2`). Tables sit in `.tableWrapper` with `max-width: 100%` and horizontal scroll. Person ids render as names via `.epci-person-token`. Empty required sections use an in-section dashed note, not a second card under the whole document
- **Verify:** DOC-0042 in a narrow companion: table scrolls inside the page; Purpose shows the dashed empty note; Verified by shows Jonas and Per, not `u-jonas`
- **Tags:** layout, typography

### Hide collapsed navigation instead of only flipping the chevron
- **Added:** 2026-12-06
- **From:** Sidebar chevrons changed expanded/collapsed state while the sessions stayed on screen
- **Check:** `NavDisclosure` closed state (`.epci-disclose` without `--open`) uses `grid-template-rows: 0fr` and clips its content. A chevron toggle that only sets state is not enough
- **Verify:** Collapse Planning in the rail. Isolation checklist and Weld pack review leave the layout. Expand restores them
- **Tags:** layout, shell

### Keep a new line the person just typed
- **Added:** 2026-12-06
- **From:** Pressing Enter at the end of a paragraph deleted the new line on the next render
- **Check:** Syncing the editor from `initialJSON` compares canonical markdown (`parse` then `serialise`). A trailing blank the grammar drops must not call `setContent`. Gutter controls stay hittable while the pointer moves from the line into the margin (no `pointer-events: none` on the buttons). Status changes go through `changeEpciDocumentStatus`, not a draft rewrite of the label
- **Verify:** Press Enter at the end of Scope. The empty line remains. Hover a paragraph, move onto +, and the insert control stays visible. Change status from Draft to In review and the chip updates
- **Tags:** layout, states

### Keep editor menus above the text on an opaque surface
- **Added:** 2026-12-06
- **From:** The selection toolbar wrapped onto the heading and the paragraph painted through it
- **Check:** Floating chrome (selection toolbar, slash menu, comment thread) is portaled to `document.body` with class `epci-overlay`: opaque `hsl(var(--background))`, including its textarea. Tailwind `bg-surface` does not paint, so the document shows through. The suggestion bar is one short row in the column: spark disc, count, then a split Accept all (`Button` size `xs`). Review one by one and Reject all are in the chevron menu, not a second full-height button. No negative margins
- **Verify:** Click a comment highlight over a table. The thread is a solid card; table text is not readable through it or through the reply field. On DOC-0042 the suggestion bar does not span the companion or sit on the title
- **Tags:** layout, shell

### Keep block chrome out of the text line
- **Added:** 2026-12-06
- **From:** Insert and drag controls rendered as bordered boxes inside the Scope paragraph, wrapping the first line
- **Check:** Editor gutters (insert, drag) are absolutely positioned in the page’s left margin, borderless, about 22×24, and hidden until that block is hovered. They must not be in-flow flex/inline buttons with a border
- **Verify:** On DOC-0042, Scope’s first line is continuous text; `+` and the drag handle sit left of the block and appear only on hover. `.epci-gutter` is `height: 0`
- **Tags:** layout, spacing

### Keep the session top bar on one non-overlapping row
- **Added:** 2026-12-06
- **From:** In the chat column, “Planning › Isolation checklist” painted on top of the “Open Isolation plan” chip, with the message time showing through
- **Check:** A `KeskaTopBar` inside a narrow session column is a single flex row (`.epci-session-top-bar`), not the default 3-column grid. The breadcrumb truncates; open-document chips truncate. Neither may overflow its slot
- **Verify:** Open a session with a long trail and a closed linked document. The two labels sit side by side, each ellipsized, on the top-bar height. No text from the thread shows through the bar
- **Tags:** layout, shell

### Give document tabs one full-width row
- **Added:** 2026-12-06
- **From:** Companion tabs overlapped each other and the content under them, at mixed heights
- **Check:** Document tabs live in one row that uses the full companion top bar, fixed to `--keska-topbar-block-size`, with each tab the same height (32px) and ellipsis. Do not put that strip in `KeskaTopBar`’s start column (it is one third of a 3-column grid). Hide the Workbench tab strip so it cannot stack under the companion row
- **Verify:** Several open documents show one non-overlapping row; labels truncate instead of wrapping; no `.klib-overflowing-tabs-line-strip` is visible under `.epci-workbench-hide-tab-strip`
- **Tags:** layout, shell

### Ensure EPCI document canvas matches the editor spike layout
- **Added:** 2025-12-06
- **From:** Browser canvas looked like a form with stacked toolbars and overlay suggestion boxes, not the spike’s single header + reading page
- **Check:** Document companion uses one sticky `epci-canvas-header` (status pill, Saved, avatar stack, outline icon, overflow). Title + Owner/Rev live on `epci-doc-page` at ~24px. No revision picker, no “Insert block” toolbar, no named people in the header. Ask the agent lives in the overflow. Suggestions are inline marks.
- **Verify:** Open DOC-0042 in a session: no `EpciToolbar` row; tracked changes inline in Scope; fact chips use `epci-fact`; decision blocks use `epci-decision`; table in a rounded wrap; max-width page ~790px
- **Tags:** layout, typography, shell

### Prefer @keska/ui shell and primitives before custom markup
- **Added:** 2025-12-05
- **From:** Baseline from workspace standards
- **Check:** Compose with `KeskaWorkspaceShell`, `KeskaTopBar`, `ChatContainer`, `Workbench`, `IconSpinner`, and other libui pieces before new layout divs
- **Verify:** New screen/route imports primitives from `@keska/ui`; custom wrappers are thin and token-driven
- **Tags:** libui, shell

### Use Keska Titanium tokens, not ad-hoc colors or spacing magic numbers
- **Added:** 2025-12-05
- **From:** Baseline from workspace standards
- **Check:** Spacing, color, radius, and type come from Titanium tokens (`app.css` imports)—not raw hex or arbitrary px unless a token gap is documented
- **Verify:** Scan changed styles for hardcoded `#`, `rgb(`, or one-off `px` values where token utilities exist
- **Tags:** tokens, typography

### Ensure gap between adjacent interactive items
- **Added:** 2025-12-05
- **From:** Example pattern — buttons or chips touching with no space
- **Check:** Groups of buttons, icon buttons, chips, or links use shared spacing (`gap` on flex/grid, stack primitive, or token)—not margin on only one child
- **Verify:** Inspect action rows and footers; clustered `<button>` / `Button` siblings have explicit gap utility or parent `gap-*`
- **Tags:** spacing, layout

### Balance record toolbar spacing above and below
- **Added:** 2025-12-05
- **From:** My Work board — excess space above Create/Filter, cramped gap before column headers
- **Check:** Record shells (`MyWorkRecordShell`, platform `RecordBoard`) tuck the toolbar toward the page top (`-mt-0.5` or fluid `KeskaPage` `pt-0.5`) and add explicit separation (`pt-3` or equivalent) before the board/table body—not only symmetric padding on the toolbar row
- **Verify:** Screenshot or visual pass: toolbar sits under view pills without a tall dead band; column headers or table head clear the toolbar by at least `--space-3`
- **Tags:** spacing, layout, shell

### Frame card and board leading icons in BrandIconTile
- **Added:** 2025-12-05
- **From:** Board cards showed raw priority SVG with no framed background
- **Check:** Leading marks on `ItemCard` / board tiles use `BrandIconTile` (often `size="card"`) with token-backed fills (`--badge-*-bg`) when color carries meaning—not naked icons on `bg-card`
- **Verify:** Board/grid cards show a bordered tile behind the leading icon; priority/status tints use badge CSS variables
- **Tags:** libui, tokens, layout

### Use read-only peek before editable work-item drawer
- **Added:** 2025-12-05
- **From:** Inline form popover felt wrong; platform pattern is peek then `Sidecar`
- **Check:** Row/board click opens a read-only peek (badges, meta rows, Open item); editing happens in `WorkItemDetailSidecar` via expand or Open item—not underline fields in the anchor popover
- **Verify:** Peek has no `Input`/`ChoiceBadgeMenu`; drawer hosts status/priority/schedule edits
- **Tags:** shell, forms, libui

### Match record inspect to platform form rows
- **Added:** 2025-12-05
- **From:** Work item editor looked unlike platform `RecordForm` — stacked labels, rules, and tinted bands
- **Check:** Inspect and edit sheets use `FormColumnField`: `Label` `w-28` beside an underline control (`Input`, `DateRangePicker` `triggerVariant="underline"`), single column, `gap-3`, no section backgrounds or extra dividers
- **Verify:** Work inspect rows match create-form rhythm; library/plan inspect uses the same label | value row
- **Tags:** forms, layout, libui

### Do not repeat status or urgency on status-column board cards
- **Added:** 2025-12-05
- **From:** Board columns already group by status; priority icon on each card was redundant
- **Check:** When the board column is the status lane, card leading icons must not encode status or priority; show title, due meta, and project category only
- **Verify:** Work board `ItemCard` has no `iconSlot`; priority appears in inspect/list, not on the kanban tile
- **Tags:** layout, libui

### Use compact ItemCard density on board tiles
- **Added:** 2025-12-05
- **From:** Board cards felt padded and wasted vertical space
- **Check:** Kanban/list tiles use `ItemCard` `density="compact"`; put due/meta in `titleMeta`, project/context in `actions` (start-aligned) instead of a loose `subtitle` body gap
- **Verify:** Board `ItemCard` uses `density="compact"`; no empty `klib-item-card-body` gap when only footer context remains
- **Tags:** spacing, layout, libui

### Propose libui additions instead of growing one-off desktop components
- **Added:** 2025-12-05
- **From:** Baseline from workspace standards
- **Check:** If a primitive is missing, stop and propose `keska-libui` first; temporary app components only after explicit user approval, under `apps/desktop/src/renderer/src/components/`
- **Verify:** No new reusable-looking UI living only in route files; name and location suitable for future libui extraction
- **Tags:** libui

## Retired

<!-- Move superseded checks here with: **Retired:** YYYY-MM-DD — reason -->