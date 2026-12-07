/**
 * Workflow template seeds (spec section 9).
 *
 * Written in the EXISTING workflow markdown format parsed by
 * `parseWorkflowMarkdown` / `printWorkflowMarkdown` (`WorkflowStudio` and
 * the estimator call it; nothing here touches that parser): `#` title,
 * prose, `object:`, only `## Inputs`, `## Conditions`, `## Work`. Inputs
 * are `- name | kind` lines; work items are `###` headings with
 * `kind:` / `owner:` / `when:` / `repeat:` / `depends:` / `new:` /
 * `existing:` fields; deeper headings are child items. See the
 * `SAMPLE_WORKFLOW_MARKDOWN` (`KR - Procurement Package`) template in
 * `platform/src/klibtemplates/src/workflows/workflowMarkdown.ts` — the
 * parser itself lives in the sibling `platform` checkout and is never
 * touched from here.
 */

export interface SeedWorkflow {
	id: string;
	title: string;
	markdown: string;
}

const WF_SHUTDOWN = `# Shutdown and isolation, module M2

Set once when a project is created from this workflow. Work items refer to the inputs.

object: activity

## Inputs

- Module | text
- Shutdown window | text
- Disciplines involved | choices Process, Piping, Instrumentation, Electrical

## Conditions

- Isolation plan approved? | ask yes/no

## Work

### Shutdown procedure
kind: activity
owner: Engineering manager

#### Isolation plan
kind: task
owner: Each discipline lead
repeat: Disciplines involved
when: in Disciplines involved

#### Hold point: permit to work issued
kind: gate
owner: Process lead
depends: Isolation plan

#### Reinstatement and handback
kind: task
owner: Construction lead
depends: Hold point: permit to work issued
`;

const WF_DESIGN_REVIEW = `# Interdisciplinary design review

Set once when a project is created from this workflow. Work items refer to the inputs.

object: activity

## Inputs

- Document | system text
- Reviewers | pick role
- Disciplines involved | choices Process, Piping, Instrumentation, Electrical, Safety

## Conditions

- Design development needed? | ask yes/no

## Work

### Design review
kind: activity
owner: Engineering manager

#### Comment each section
kind: task
owner: Each discipline lead
repeat: Disciplines involved
when: in Disciplines involved

#### Resolve comments
kind: task
owner: Reviewers
depends: Comment each section

#### Issue for construction
kind: gate
owner: Engineering manager
depends: Resolve comments
`;

const WF_BROWNFIELD = `# Offshore topside modification (brownfield)

Set once when a project is created from this template. Discipline sections
are included while the Disciplines involved input stays on; the HAZOP study
is an optional part toggled by its own input.

object: project_template

## Inputs

- Project name | text
- Platform | text
- Shutdown window | text
- Disciplines involved | choices Process, Piping, Instrumentation, Electrical, Safety
- Include HAZOP study | ask yes/no

## Conditions

- Isolation plan approved? | ask yes/no

## Work

### Process design
kind: activity
owner: Process lead
when: in Disciplines involved

#### P&ID updates
kind: task
owner: Process lead
when: in Disciplines involved

### Piping design
kind: activity
owner: Piping lead
when: in Disciplines involved

#### Isometric updates for modified lines
kind: task
owner: Piping lead
when: in Disciplines involved

### HAZOP study
kind: study
owner: Safety lead
when: in Include HAZOP study

### Hold point: permit to work issued
kind: gate
owner: Process lead
depends: P&ID updates
`;

export const SEED_WORKFLOWS: SeedWorkflow[] = [
	{ id: 'wf-shutdown-isolation', title: 'Shutdown and isolation, module M2', markdown: WF_SHUTDOWN },
	{ id: 'wf-design-review', title: 'Interdisciplinary design review', markdown: WF_DESIGN_REVIEW },
	{ id: 'tpl-brownfield', title: 'Offshore topside modification (brownfield)', markdown: WF_BROWNFIELD },
];
