---
name: ui-checklist-feedback
description: >-
  Captures UI regressions and visual bugs into a reusable checklist so the same
  mistakes are not repeated. Use when the user reports a UI issue, points at
  spacing/layout/alignment problems, polish gaps, inconsistent tokens, libui
  misuse, loading or empty states, or asks to update the UI checklist after a
  fix. Also skim the checklist before substantive renderer or @keska/ui changes
  in this repo.
---

# UI checklist feedback loop

Turn each reported UI issue into a **durable preventive check**. Fix the immediate problem, then **always** update [CHECKLIST.md](CHECKLIST.md) in the same session unless the user explicitly says not to.

## When this applies

| Trigger | Action |
|--------|--------|
| User describes or screenshots a UI bug / polish issue | Run full loop below |
| User says “add this to the checklist” / “don’t repeat this” | Update checklist (still generalize) |
| You are about to change renderer UI in `apps/desktop` | Read **Active checks** in CHECKLIST.md and satisfy relevant items |
| Duplicate checklist item already exists | Strengthen the existing entry; do not add a second rule |

## Loop (required order)

1. **Understand** — What broke visually or behaviorally? Which screen/component? User expectation?
2. **Fix** — Minimal correct fix per [epci-workspace.mdc](../../rules/epci-workspace.mdc): `@keska/ui` first, Titanium tokens, no one-off primitives without approval.
3. **Generalize** — One specific symptom → one **reusable** check future agents can apply without re-reading this chat. See [generalization.md](generalization.md).
4. **Dedupe** — Open CHECKLIST.md; if the same rule exists, merge triggers and sharpen **Check** / **Verify**; skip a new heading.
5. **Record** — Append under **Active checks** using the entry template in CHECKLIST.md.
6. **Confirm** — Tell the user what you fixed and the **exact checklist line** you added or updated (heading title only is enough).

Do not skip step 5 because the fix “seems obvious.” The checklist is the product.

## Generalization rules (meta)

- Write checks as **imperatives** an agent can run before shipping: “Ensure …”, “Prefer …”, “Do not …”.
- Name the **pattern**, not one DOM node: “gap between adjacent actions” not “fix Cancel button margin.”
- **Verify** must be concrete: visual scan, token/class to look for, or grep-friendly pattern—not “looks good.”
- Tie to **EPCI stack** when relevant: flex `gap-*`, stack primitives, Keska tokens, shell components, auth gates—not generic CSS lectures.
- One entry per **failure mode**; split only if fixes or verification differ materially.
- **Tags** (pick 1–3): `spacing`, `layout`, `alignment`, `typography`, `tokens`, `libui`, `states`, `a11y`, `responsive`, `shell`, `forms`.

## Checklist hygiene

- Keep **Active checks** sorted by tag, then title (alphabetical within tag group is fine).
- If an entry never applied after months of UI work, move it to **Retired** with one line why—do not delete history.
- Cap **Trigger (from)** to one short sentence; detail lives in **Check** / **Verify**.

## Pre-flight for new UI work

Before finishing renderer UI changes:

1. Read CHECKLIST.md **Active checks**.
2. For each tag that matches your change (e.g. `spacing` + `layout` for toolbars), mentally or quickly verify against **Verify** bullets.
3. If you had to fix something that should have been caught, add a checklist entry even without the user asking.

## Related

- Living checklist: [CHECKLIST.md](CHECKLIST.md)
- Generalization examples: [generalization.md](generalization.md)