/** One work object. `type` selects the fields. There is no shared detail string. */

type Identity = {
	id: string;
	title: string;
	projectId: string;
	phaseId: string;
};

export type Phase = Identity & {
	type: 'phase';
	projectTitle: string;
	status: string;
	assignee: string;
	startDate: string;
	endDate: string;
	plannedHours: number;
	progress: number;
};

export type ActivityGroup = Identity & {
	type: 'activity-group';
	projectTitle: string;
	status: string;
	priority: string;
	assignee: string;
	discipline: string;
	startDate: string;
	endDate: string;
};

export type Activity = Identity & {
	type: 'activity';
	projectTitle: string;
	status: string;
	assignee: string;
	startDate: string;
	endDate: string;
	plannedHours: number;
	progress: number;
};

export type Task = Identity & {
	type: 'task';
	projectTitle: string;
	priority: string;
	assignee: string;
	status: string;
	startDate: string;
	endDate: string;
};

export type Workorder = Identity & {
	type: 'workorder';
	projectTitle: string;
	status: string;
	assignee: string;
	startDate: string;
	endDate: string;
	plannedHours: number;
	progress: number;
};

export type Deliverable = Identity & {
	type: 'deliverable';
	projectTitle: string;
	deliveryType: string;
	status: string;
	assignee: string;
	startDate: string;
	endDate: string;
};

export type Milestone = Identity & {
	type: 'milestone';
	projectTitle: string;
	endDate: string;
	milestoneType: string;
};

export type DocumentRecord = Identity & {
	type: 'document';
	docId: string;
	status: string;
	projectTitle: string;
};

export type PurchaseOrder = Identity & {
	type: 'purchase-order';
	poNumber: string;
	purchaser: string;
	poDate: string;
	status: string;
};

export type PurchaseOrderItem = Identity & {
	type: 'purchase-order-item';
	status: string;
	quantity: number;
	unit: string;
	deliveryDate: string;
};

export type DiaryPost = Identity & {
	type: 'diary-post';
	body: string;
	postedOn: string;
	visibility: string;
	author: string;
	related: string[];
	tags: string[];
	commentCount: number;
	fileName: string;
	fileSizeBytes: number;
};

export type MaterialItem = Identity & {
	type: 'material';
	quantity: number;
	unit: string;
	needDate: string;
};

export type Requisition = Identity & {
	type: 'requisition';
	discipline: string;
	stage: string;
};

export type EstimateLine = Identity & {
	type: 'estimate-line';
	discipline: string;
	hours: number;
	status: string;
};

export type Attention = Identity & {
	type: 'attention';
	note: string;
	status: string;
};

export type StorageLocation = {
	type: 'storage';
	id: string;
	title: string;
	code: string;
	plantCode: string;
};

export type Plant = {
	type: 'plant';
	id: string;
	title: string;
	code: string;
};

export type FrameAgreement = {
	type: 'frame';
	id: string;
	title: string;
	agreementNumber: string;
	startDate: string;
	endDate: string;
};

export type Asset = {
	type: 'asset';
	id: string;
	title: string;
	code: string;
	area: string;
	storageCode: string;
};

export type NormLibrary = {
	type: 'norm-library';
	id: string;
	title: string;
	code: string;
};

export type Norm = {
	type: 'norm';
	id: string;
	title: string;
	code: string;
	libraryId: string;
	hoursNew: number;
	hoursExisting: number;
};

export type WorkPattern = {
	type: 'work-pattern';
	id: string;
	title: string;
	workdayHours: number;
	weekWorkdays: string;
};

export type LibraryObject = Phase | ActivityGroup | Activity | Task | Workorder | Deliverable | Milestone | DocumentRecord | PurchaseOrder | PurchaseOrderItem;

export type CompanyObject = StorageLocation | Plant | FrameAgreement | Asset | NormLibrary | Norm | WorkPattern;

export type ModuleObject = DiaryPost | MaterialItem | Requisition | EstimateLine | Attention;

export type WorkspaceObject = LibraryObject | CompanyObject | ModuleObject;

export type LibraryObjectType = LibraryObject['type'];
export type CompanyObjectType = CompanyObject['type'];
