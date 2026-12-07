# Generalizing UI issues into checklist items

Specific report → **pattern** → **Check** + **Verify**. The agent invents the wording; use these as calibration.

## Spacing and layout

| User report | Bad checklist (too specific) | Good checklist |
|-------------|------------------------------|----------------|
| “No gap between these two buttons” | Fix footer Cancel/Save margin | **Ensure gap between adjacent interactive items** — parent `gap` or stack, not one-sided margin |
| “Toolbar is cramped” | Add 8px to toolbar | **Ensure toolbar clusters use consistent horizontal gap** — same gap token as other toolbars in shell |
| “Card touches the edge” | Padding on this card | **Ensure content respects shell/content inset tokens** — no full-bleed unless design calls for it |

## Alignment and typography

| User report | Good checklist |
|-------------|----------------|
| “Label and input misaligned” | **Ensure form labels and controls share one alignment grid** — baseline, width, and gap match existing forms |
| “Title looks smaller than rest of app” | **Ensure headings use Titanium type scale** — no one-off `font-size` for page titles |

## States and feedback

| User report | Good checklist |
|-------------|----------------|
| “No loading state” | **Ensure async views expose loading** — `IconSpinner` or libui pending pattern, not blank shell |
| “Empty list is just white” | **Ensure empty lists use documented empty state** — message + optional action, consistent with nearby screens |

## libui and architecture

| User report | Good checklist |
|-------------|----------------|
| “We rebuilt a modal” | **Prefer existing libui dialog/sheet** — extend libui if pattern is new |
| “Random div layout for top bar” | **Prefer KeskaTopBar / shell slots** — don’t fork top chrome in routes |

## Deduping

Before adding:

- Same **Check** intent with different wording → merge **From** lines, keep one heading.
- Broader rule subsumes narrower → keep broader; retire narrower to **Retired** with pointer.

## Verify quality bar

| Weak | Strong |
|------|--------|
| “Looks correct” | “Action row parent has `gap-*` or stack; screenshot at 1280px width” |
| “Use tokens” | “No new `#` or raw `px` in changed CSS/modules” |
| “Use libui” | “Screen imports shell from `@keska/ui`; custom markup < 20 lines” |