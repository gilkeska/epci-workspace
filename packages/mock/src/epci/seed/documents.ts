/**
 * Seed document markdown (Phase 2a fixtures, full Phase 9 content).
 *
 * These are the canonical-form strings the document-grammar parser must
 * round-trip: `serialiseDoc(parseDoc(md)) === md` for every entry. Later
 * phases (documents RPC, editors) will serve these through the mock store;
 * for now they back the parser tests only.
 */

export interface SeedDocument {
	id: string;
	markdown: string;
}

function doc(text: string): string {
	const stripped = text.replace(/^\n/, '');
	return stripped.endsWith('\n') ? stripped.slice(0, -1) : stripped;
}

const DOC_0042 = doc(`
---
type: shutdown-isolation-procedure
id: DOC-0042
title: Shutdown and isolation procedure, module M2
revision: A
status: draft
owner: u-ola
---

## Purpose {#purpose required}

## Scope {#scope}
This procedure covers shutdown, isolation and handover of module M2 topside systems for the 8-day shutdown window.
It applies to Process, Piping, Instrumentation and Electrical work inside the module M2 battery limits.

## Isolation points {#isolations}
:::table id=isolation-points
| Tag | Isolation type | Method | Verified by |
|---|---|---|---|
| 20-V-101 | Blind | Spade at flange F-12 | u-jonas |
| 20-P-102A | Double block and bleed | Close XV-102A and XV-102B, bleed at B-3 |  |
| 20-E-201 | Electrical | Lockout at MCC-2 feeder F-7 | u-per |
| 20-I-301 | Instrument air | Close root valve RV-301, vent downstream |  |
| 20-V-104 | Blind | Spade at flange F-19 |  |
:::

## Related tags {#tags}
The isolations above act on the following tagged items.

:::ref tag=20-V-101
:::

:::ref tag=20-P-102A
:::

## Design data {#data}
Pressures and temperatures used below come from the design basis.

:::fact key=design_pressure value="25 bar" source="DOC-0007 p.4 cl.3.2"
:::

:::fact key=shutdown_window value="8 days" source="DOC-0007 p.2 cl.1.4"
:::

## Open items {#open}
:::decision id=d1 state=open owner=u-kari
Use a double block and bleed instead of a spade at F-12?
:::

:::open-question id=q1 owner=u-kari
Is the shutdown window 6 or 8 days?
:::
`);

const DOC_0051 = doc(`
---
type: hce-checklist
id: DOC-0051
title: HCE checklist, module M2 installation
revision: A
status: draft
---

## Preparation {#prep}
- [x] {#c1 role=process evidence=photo} Isolation plan approved by operations
- [x] {#c2 role=hse} Escape routes checked and clear
- [ ] {#c3 role=construction} Work pack printed and available at the job site
- [ ] {#c4 role=process} Toolbox talk completed with all crew

## Isolation {#isolate}
- [ ] {#c5 role=process hold} Hold point: permit to work issued
- [ ] {#c6 role=piping} Blinds set per the isolation list
- [ ] {#c7 role=instrument evidence=document} Loop checks completed on affected instruments
- [ ] {#c8 role=electrical} Lockout applied at MCC-2

## Installation {#install}
- [ ] {#c9 role=piping} Spool SP-201 installed and torqued
- [ ] {#c10 role=construction hold} Hold point: pressure test witnessed
- [-] {#c11 role=hse} Scaffolding inspection (not applicable for this scope)
- [ ] {#c12 role=completion evidence=signature} MC dossier signed for module M2
`);

const DOC_0060 = doc(`
---
type: hazop-worksheet
id: DOC-0060
title: HAZOP worksheet, node 3
revision: A
status: draft
columns:
  - { id: deviation, label: Deviation, type: text }
  - { id: cause, label: Cause, type: text }
  - { id: consequence, label: Consequence, type: text }
  - { id: safeguard, label: Safeguards, type: text }
  - { id: recommendation, label: Recommendation, type: text }
  - { id: owner, label: Owner, type: role }
  - { id: severity, label: Severity, type: enum, values: [low, medium, high] }
---

| id | deviation | cause | consequence | safeguard | recommendation | owner | severity |
|---|---|---|---|---|---|---|---|
| r1 | No flow | Valve closed | Pump runs dry | Low-flow trip | Add LAL on suction | process | high |
| r2 | More pressure | Blocked outlet | Relief lifts | PSV-301 | Review PSV sizing | process | medium |
| r3 | Less temperature | Cold feed | Hydrate formation | Methanol injection | Confirm injection rate | process | medium |
| r4 | Reverse flow | Check valve fails | Contamination upstream | Dual check valves | Add reverse-flow alarm | instrument | high |
| r5 | Loss of power | MCC-2 trip | Pump stops | Diesel backup | Test backup monthly | electrical | low |
| r6 | High level | LCV fails open | Carryover to compressor | LAH trip | Verify trip setpoint |  | medium |
| r7 | Gas blowby | Level control fails | Overpressure downstream | HIPPS | Proof-test HIPPS yearly | safety | high |
| r8 | Wrong composition | Feed change | Off-spec product | Online analyser | Update alarm limits | process | low |
`);

const DOC_0071 = doc(`
---
type: multidisciplinary-requisition
id: DOC-0071
title: Multidisciplinary requisition package, seawater lift pump P-301
revision: A
status: draft
owner: u-tor
---

## Process {#process owner=u-kari state=ready}
Pump duty confirmed for the modified seawater lift system.

:::table id=pump-duty
| Case | Flow | Head | Fluid |
|---|---|---|---|
| Rated | 420 m3/h | 95 m | Seawater |
| Maximum | 470 m3/h | 88 m | Seawater |
:::

## Piping {#piping owner=u-jonas state=ready}
Tie-in points TP-11 and TP-12 are surveyed and free for prefabrication.

## Instrumentation {#instrumentation owner=u-mina state=not_started}
Control philosophy for the pump package is still open.

:::open-question id=q2 owner=u-mina
Local or remote start for P-301 during commissioning?
:::

## Electrical {#electrical owner=u-per state=not_started}
Feeder F-7 at MCC-2 is reserved for the new 400 kW motor.

## Safety {#safety owner=u-ola state=not_started}
Fire and gas coverage for the new pump location follows the area classification.

:::fact key=area_class value="Zone 2" source="DOC-0007 p.9 cl.5.1"
:::
`);

const DOC_0007 = doc(`
---
type: design-basis
id: DOC-0007
title: Design basis, platform Alfa module M2
revision: C
status: issued
owner: u-kari
---

## Introduction {#intro}
This design basis defines the technical premises for the module M2 modification on platform Alfa.
It is issued for use by all disciplines in the project.

## Shutdown window {#window}
The shutdown window is 8 days, starting at 06:00 on day 1.

:::fact key=shutdown_window value="8 days" source="Havbris Energy letter 2026-04-02"
:::

## Design pressures {#pressures}
Topside systems in module M2 are designed for 25 bar at 60 C.

:::fact key=design_pressure value="25 bar" source="NORSOK P-100 ed. 2019"
:::

:::fact key=design_temperature value="60 C" source="NORSOK P-100 ed. 2019"
:::

## Area classification {#area}
The new pump location is classified Zone 2.

:::fact key=area_class value="Zone 2" source="IEC 60079-10-1"
:::
`);

export const SEED_DOCUMENTS: SeedDocument[] = [
	{ id: 'DOC-0042', markdown: DOC_0042 },
	{ id: 'DOC-0051', markdown: DOC_0051 },
	{ id: 'DOC-0060', markdown: DOC_0060 },
	{ id: 'DOC-0071', markdown: DOC_0071 },
	{ id: 'DOC-0007', markdown: DOC_0007 },
];
