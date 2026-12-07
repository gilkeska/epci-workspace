/** Product kinds. UI switches on these, never on company codes. */

export type StateKind =
	| 'placeholder'
	| 'draft'
	| 'in_check'
	| 'in_review'
	| 'approved'
	| 'issued'
	| 'superseded'
	| 'as_built';

export type DeliverableKind =
	| 'drawing'
	| 'datasheet'
	| 'calculation'
	| 'report'
	| 'list'
	| 'model'
	| 'procedure'
	| 'other';

export type UnitKind = 'per_deliverable' | 'per_day' | 'per_item' | 'percent_of';

export type ActivityKind = 'produce' | 'review' | 'survey' | 'coordinate' | 'procure_step' | 'follow_up';

export type Mode = 'new' | 'modification';

export interface StatusDef {
	id: string;
	code: string;
	label: string;
	kind: StateKind;
	order: number;
}

export interface DisciplineDef {
	id: string;
	code: string;
	name: string;
	family?: string;
}

export interface UnitDef {
	id: string;
	label: string;
	unitKind: UnitKind;
	deliverableKind?: DeliverableKind;
}

export interface RoleDef {
	id: string;
	name: string;
	rights: string[];
}

export interface User {
	id: string;
	name: string;
	roleId: string;
}

export interface ActivityType {
	id: string;
	name: string;
	disciplineId: string;
	block: 'engineering' | 'inquiry_po' | 'supplier_docs' | 'as_built';
	activityKind: ActivityKind;
	unitId: string;
	normNew?: number;
	normMod?: number;
	percentOf?: { basis: 'as_built_deliverables' | 'total_engineering_hours'; percent: number };
	producesDeliverableKind?: DeliverableKind;
}

export interface NormLibrary {
	id: string;
	version: number;
	effectiveFrom: string;
	activityTypes: ActivityType[];
}

export interface UnmappedTerm {
	id: string;
	term: string;
	family: 'status' | 'discipline' | 'unit' | 'role';
	suggestion?: { kind: string; confidence: number };
	/** Parked terms publish with the company data; only unparked unmapped
	 * terms block publish (guide, don't gate). */
	parked?: boolean;
}

export interface AuditEntry {
	id: string;
	objectId: string;
	at: string;
	byId: string;
	byAgent?: boolean;
	action: string;
	note?: string;
}

export interface Vocabularies {
	statuses: StatusDef[];
	disciplines: DisciplineDef[];
	units: UnitDef[];
	roles: RoleDef[];
	unmapped: UnmappedTerm[];
}

export type EditorKind = 'document' | 'checklist' | 'worksheet' | 'package';

export interface LintRule {
	id: string;
	severity: 'error' | 'warning';
	check:
		| 'required_section_filled'
		| 'fact_has_source'
		| 'no_open_decisions'
		| 'no_open_questions'
		| 'refs_resolve'
		| 'all_hold_items_have_role'
		| 'every_row_has_owner';
}

export interface LintResult {
	ruleId: string;
	severity: 'error' | 'warning';
	message: string;
	sectionId?: string;
	rowId?: string;
}

export interface DocumentTypeSummary {
	id: string;
	name: string;
	editor: EditorKind;
}

export interface DocumentTypeDef {
	id: string;
	name: string;
	editor: EditorKind;
	markdownTemplate: string;
	requiredSections: string[];
	lint: LintRule[];
	reviewPolicy: { reviewers: string[]; depth: 'skim' | 'full'; attestationRequired: boolean };
}

export interface MonitorConfig {
	id: string;
	name: string;
	enabled: boolean;
	threshold?: number;
	autonomy: 'observe' | 'propose';
}

export interface CompanyPolicy {
	id: string;
	reviewDefaultDepth: 'skim' | 'full';
	safetyTypesFullReview: boolean;
	monitors: MonitorConfig[];
}

export interface Attestation {
	id: string;
	byId: string;
	at: string;
	depth: 'skim' | 'full';
	sectionsReviewed: string[];
	note?: string;
}

export interface DocumentObj {
	id: string;
	projectId: string;
	typeId: string;
	title: string;
	revision: string;
	statusId: string;
	ownerId: string;
	markdown: string;
	lint: LintResult[];
	reviews: Attestation[];
	/** Advisory note on a save response (guide, don't gate): set when the
	 * editor is not the owner or a handover is open. Never a failure. */
	notice?: string;
}

export interface DocumentSummary {
	id: string;
	projectId: string;
	typeId: string;
	title: string;
	revision: string;
	statusId: string;
	ownerId: string;
}

export interface DocumentRevision {
	revision: string;
	markdown: string;
	at: string;
	byId: string;
	note?: string;
}

/** Named handover kinds. The field is free text: any other value (including
 * 'other') is valid; tailored packs are decided client-side. */
export const HANDOVER_KINDS = {
	CONTINUE: 'continue',
	REVIEW: 'review',
	INPUT: 'input',
	OTHER: 'other',
} as const;

export interface Handover {
	id: string;
	projectId: string;
	kind: string;
	documentId: string;
	sectionIds?: string[];
	rowIds?: string[];
	fromId: string;
	toId: string;
	note: string;
	expectation: string;
	contextPack: { state: string; openQuestions: string[]; changedSinceLastIssue: string[]; sources: string[] };
	state: 'open' | 'accepted' | 'done' | 'declined' | 'recalled';
	createdAt: string;
	dueAt?: string;
}

export type TaskSourceKind = 'estimate_line' | 'checklist_item' | 'worksheet_row' | 'handover' | 'manual';

export interface TaskSource {
	type: TaskSourceKind;
	id: string;
}

// A task created by promoting a checklist item or a worksheet row. `assigned`
// is false when no user holds the matched discipline role. `source.id` carries
// the originating ids (e.g. `DOC-0051#c3` for a checklist item).
export interface EpciTask {
	id: string;
	projectId: string;
	title: string;
	discipline: string;
	assignee: string;
	assigned: boolean;
	source: TaskSource;
	status: string;
	createdAt: string;
	createdBy: string;
	budgetHours?: number;
}

export interface EstimateLine {
	id: string;
	projectId: string;
	activityTypeId: string;
	disciplineId: string;
	unitId: string;
	quantity?: number;
	quantityMod?: number;
	normHours: number;
	mode: Mode;
	included?: boolean;
}

export interface EstimateVersion {
	id: string;
	projectId: string;
	mode: Mode;
	lines: EstimateLine[];
	frozen?: boolean;
	normLibraryVersion?: number;
}

export interface EstimateLineHours {
	lineId: string;
	hours: number;
}

export interface EstimateComputation {
	estimateId: string;
	lines: EstimateLineHours[];
	totalHours: number;
	perDiscipline: Record<string, number>;
	perBlock: Record<string, number>;
}

export interface ReleaseCondition {
	id: string;
	label: string;
	satisfied: boolean;
	message: string;
}

export interface ReleaseCheck {
	ready: boolean;
	conditions: ReleaseCondition[];
	lint: LintResult[];
}

export interface Change {
	op: 'create' | 'update';
	/** The change targets a `task`, `deliverable` or `finding` (larger strings
	 * stay valid for other agent skills). */
	objectType: 'task' | 'deliverable' | 'finding' | (string & {});
	objectId?: string;
	patch: Record<string, unknown>;
}

export interface Proposal {
	id: string;
	createdBy: 'agent';
	summary: string;
	changes: Change[];
	state: 'pending' | 'accepted' | 'rejected';
	/** The finding this proposal fixes, when it is linked to one. */
	findingId?: string;
}

export type FindingState = 'open' | 'dismissed' | 'resolved';

export interface Finding {
	id: string;
	projectId: string;
	monitorId: string;
	title: string;
	evidence: string[];
	objectRefs: string[];
	state: FindingState;
	proposalId?: string;
}

export interface EpciDeliverable {
	id: string;
	projectId: string;
	title: string;
	kind: DeliverableKind;
	status: StateKind;
}

/** A patch for updateTask: only the fields present are applied. Free text
 * first (guide, don't gate): statuses and disciplines are not enumerated. */
export type TaskPatch = Partial<Pick<EpciTask, 'title' | 'status' | 'discipline' | 'assignee'>>;

/** A patch for updateDeliverable: only the fields present are applied. */
export type DeliverablePatch = Partial<Pick<EpciDeliverable, 'title' | 'status' | 'kind'>>;

export type TagKind = 'valve' | 'instrument' | 'cable' | 'equipment' | (string & {});

export interface EpciTag {
	id: string;
	projectId: string;
	code: string;
	kind: string;
	description?: string;
	/** Ids of related tags (relations travel as short free-text codes too). */
	relations: string[];
}

export interface RequisitionSection {
	sectionId: string;
	title: string;
	text: string;
}

export interface CompileRequisitionResult {
	packageDocId: string;
	sections: RequisitionSection[];
}

export type ImportSource = 'sample';

export interface CompanyDelta {
	id: string;
	kind: 'vocabulary' | 'norm-library' | 'workflow';
	label: string;
	detail: string;
}

export interface CompanyImportSession {
	id: string;
	source: string;
	state: 'imported' | 'published';
	deltas: CompanyDelta[];
	unmappedCount: number;
	version: number;
	/** Ids of unmapped terms parked for this session. Parked terms do not
	 * block publish; unparked unmapped terms still do. */
	parkedIds: string[];
}

export interface CompanyDataChangelogEntry {
	id: string;
	version: number;
	note: string;
	approvedBy: string;
	at: string;
}

export interface CompanyData {
	version: number;
	note: string;
	approvedBy: string;
	at: string;
	changelog: CompanyDataChangelogEntry[];
}

export interface EpciWorkflowTemplate {
	id: string;
	title: string;
	markdown: string;
	objectType: string;
	inputs: { name: string; type: string }[];
}

export interface TemplatePreviewInput {
	name: string;
	type: string;
	included: boolean;
}

export interface TemplatePreviewItem {
	id: string;
	title: string;
	owner: string;
}

export interface TemplatePreview {
	templateId: string;
	title: string;
	inputs: TemplatePreviewInput[];
	deliverables: TemplatePreviewItem[];
	tasks: TemplatePreviewItem[];
	studies: TemplatePreviewItem[];
}

export interface EpciProject {
	id: string;
	title: string;
	templateId: string;
	companyDataVersion: number;
	inputs: Record<string, string>;
	tasks: EpciTask[];
	deliverables: EpciDeliverable[];
	tags: string[];
}

export type Anchor = {
	blockId: string;
	from?: number;
	to?: number;
	cell?: { rowId: string; colId: string };
};

export type CommentReply = {
	id: string;
	authorId: string;
	body: string;
	at: string;
};

export type Comment = {
	id: string;
	documentId: string;
	anchor: Anchor;
	authorId: string;
	body: string;
	at: string;
	resolved: boolean;
	replies: CommentReply[];
};

export type Suggestion = {
	id: string;
	documentId: string;
	anchor: Anchor;
	authorId: string;
	byAgent?: boolean;
	kind: 'insert' | 'delete' | 'replace';
	text?: string;
	replacement?: string;
	state: 'pending' | 'accepted' | 'rejected';
	at: string;
	runId?: string;
	incomplete?: boolean;
};
