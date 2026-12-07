/**
 * Estimate seed (spec section 9).
 *
 * Plain typed module on purpose: the EPCI contract in
 * `packages/client/src/epci/types.ts` has no `EstimateVersion` /
 * `EstimateLine` types yet (the `EstimateLine` exported by the client is
 * the proto `CompanyObject`, not the spec type), so no RPCs are invented
 * here and nothing is wired into `dataService.ts` — that wiring is left
 * for the next wave, when the client contract lands.
 *
 * 30 lines across the five engineering disciplines, with `quantity`
 * partly empty (rates-only lines carry no quantity, per the norm model).
 */

export interface EstimateLine {
	id: string;
	projectId: string;
	activityTypeId: string;
	disciplineId: string;
	unitId: string;
	quantity?: number;
	normHours: number;
	mode: 'new' | 'modification';
}

export interface EstimateVersion {
	id: string;
	projectId: string;
	mode: 'new' | 'modification';
	lines: EstimateLine[];
}

const projectId = 'proj-alfa';
const lines: EstimateLine[] = [
	// Process (6)
	{
		id: 'est-process-1',
		projectId,
		activityTypeId: 'act-disc-process-mto',
		disciplineId: 'disc-process',
		unitId: 'unit-mto',
		quantity: 42,
		normHours: 12,
		mode: 'modification',
	},
	{
		id: 'est-process-2',
		projectId,
		activityTypeId: 'act-disc-process-mto',
		disciplineId: 'disc-process',
		unitId: 'unit-mto',
		quantity: 18,
		normHours: 12,
		mode: 'modification',
	},
	{
		id: 'est-process-3',
		projectId,
		activityTypeId: 'act-disc-process-create-reserve-tag-and-relations',
		disciplineId: 'disc-process',
		unitId: 'unit-tag',
		quantity: 96,
		normHours: 4,
		mode: 'modification',
	},
	{
		id: 'est-process-4',
		projectId,
		activityTypeId: 'act-disc-process-survey-preparation',
		disciplineId: 'disc-process',
		unitId: 'unit-day',
		quantity: 3,
		normHours: 8,
		mode: 'modification',
	},
	{
		id: 'est-process-5',
		projectId,
		activityTypeId: 'act-disc-process-input-to-technical-requisition',
		disciplineId: 'disc-process',
		unitId: 'unit-package',
		normHours: 16,
		mode: 'modification',
	},
	{
		id: 'est-process-6',
		projectId,
		activityTypeId: 'act-disc-process-bid-evaluation-input',
		disciplineId: 'disc-process',
		unitId: 'unit-package',
		normHours: 10,
		mode: 'modification',
	},
	// Piping (6)
	{
		id: 'est-piping-1',
		projectId,
		activityTypeId: 'act-piping-3d',
		disciplineId: 'disc-piping',
		unitId: 'unit-drawing',
		quantity: 14,
		normHours: 20,
		mode: 'modification',
	},
	{
		id: 'est-piping-2',
		projectId,
		activityTypeId: 'act-disc-piping-mto',
		disciplineId: 'disc-piping',
		unitId: 'unit-mto',
		quantity: 240,
		normHours: 8,
		mode: 'modification',
	},
	{
		id: 'est-piping-3',
		projectId,
		activityTypeId: 'act-disc-piping-survey-preparation',
		disciplineId: 'disc-piping',
		unitId: 'unit-day',
		quantity: 4,
		normHours: 8,
		mode: 'modification',
	},
	{
		id: 'est-piping-4',
		projectId,
		activityTypeId: 'act-disc-piping-survey-offshore',
		disciplineId: 'disc-piping',
		unitId: 'unit-day',
		quantity: 2,
		normHours: 10,
		mode: 'modification',
	},
	{
		id: 'est-piping-5',
		projectId,
		activityTypeId: 'act-disc-piping-input-to-technical-requisition',
		disciplineId: 'disc-piping',
		unitId: 'unit-package',
		normHours: 14,
		mode: 'modification',
	},
	{
		id: 'est-piping-6',
		projectId,
		activityTypeId: 'act-disc-piping-supplier-document-review',
		disciplineId: 'disc-piping',
		unitId: 'unit-drawing',
		quantity: 8,
		normHours: 24,
		mode: 'modification',
	},
	// Instrumentation (6)
	{
		id: 'est-instrument-1',
		projectId,
		activityTypeId: 'act-instrument-3d',
		disciplineId: 'disc-instrument',
		unitId: 'unit-drawing',
		quantity: 6,
		normHours: 15,
		mode: 'modification',
	},
	{
		id: 'est-instrument-2',
		projectId,
		activityTypeId: 'act-disc-instrument-mto',
		disciplineId: 'disc-instrument',
		unitId: 'unit-mto',
		quantity: 64,
		normHours: 8,
		mode: 'modification',
	},
	{
		id: 'est-instrument-3',
		projectId,
		activityTypeId: 'act-disc-instrument-create-reserve-tag-and-relations',
		disciplineId: 'disc-instrument',
		unitId: 'unit-tag',
		quantity: 61,
		normHours: 4,
		mode: 'modification',
	},
	{
		id: 'est-instrument-4',
		projectId,
		activityTypeId: 'act-disc-instrument-survey-preparation',
		disciplineId: 'disc-instrument',
		unitId: 'unit-day',
		quantity: 2,
		normHours: 8,
		mode: 'modification',
	},
	{
		id: 'est-instrument-5',
		projectId,
		activityTypeId: 'act-disc-instrument-input-to-technical-requisition',
		disciplineId: 'disc-instrument',
		unitId: 'unit-package',
		normHours: 14,
		mode: 'modification',
	},
	{
		id: 'est-instrument-6',
		projectId,
		activityTypeId: 'act-disc-instrument-bid-evaluation-input',
		disciplineId: 'disc-instrument',
		unitId: 'unit-package',
		normHours: 10,
		mode: 'modification',
	},
	// Electrical (6)
	{
		id: 'est-electrical-1',
		projectId,
		activityTypeId: 'act-disc-electrical-mto',
		disciplineId: 'disc-electrical',
		unitId: 'unit-mto',
		quantity: 38,
		normHours: 8,
		mode: 'modification',
	},
	{
		id: 'est-electrical-2',
		projectId,
		activityTypeId: 'act-disc-electrical-create-reserve-tag-and-relations',
		disciplineId: 'disc-electrical',
		unitId: 'unit-tag',
		quantity: 12,
		normHours: 4,
		mode: 'modification',
	},
	{
		id: 'est-electrical-3',
		projectId,
		activityTypeId: 'act-disc-electrical-survey-preparation',
		disciplineId: 'disc-electrical',
		unitId: 'unit-day',
		quantity: 3,
		normHours: 8,
		mode: 'modification',
	},
	{
		id: 'est-electrical-4',
		projectId,
		activityTypeId: 'act-disc-electrical-survey-report',
		disciplineId: 'disc-electrical',
		unitId: 'unit-report',
		normHours: 16,
		mode: 'modification',
	},
	{
		id: 'est-electrical-5',
		projectId,
		activityTypeId: 'act-disc-electrical-input-to-technical-requisition',
		disciplineId: 'disc-electrical',
		unitId: 'unit-package',
		normHours: 16,
		mode: 'modification',
	},
	{
		id: 'est-electrical-6',
		projectId,
		activityTypeId: 'act-disc-electrical-supplier-document-review',
		disciplineId: 'disc-electrical',
		unitId: 'unit-drawing',
		quantity: 4,
		normHours: 24,
		mode: 'modification',
	},
	// Safety (6)
	{
		id: 'est-safety-1',
		projectId,
		activityTypeId: 'act-safety-fw-m',
		disciplineId: 'disc-safety',
		unitId: 'unit-calc',
		quantity: 1,
		normHours: 90,
		mode: 'modification',
	},
	{
		id: 'est-safety-2',
		projectId,
		activityTypeId: 'act-safety-fw-s',
		disciplineId: 'disc-safety',
		unitId: 'unit-calc',
		quantity: 2,
		normHours: 48,
		mode: 'modification',
	},
	{
		id: 'est-safety-3',
		projectId,
		activityTypeId: 'act-disc-safety-mto',
		disciplineId: 'disc-safety',
		unitId: 'unit-mto',
		quantity: 9,
		normHours: 8,
		mode: 'modification',
	},
	{
		id: 'est-safety-4',
		projectId,
		activityTypeId: 'act-disc-safety-survey-preparation',
		disciplineId: 'disc-safety',
		unitId: 'unit-day',
		quantity: 2,
		normHours: 8,
		mode: 'modification',
	},
	{
		id: 'est-safety-5',
		projectId,
		activityTypeId: 'act-disc-safety-input-to-technical-requisition',
		disciplineId: 'disc-safety',
		unitId: 'unit-package',
		normHours: 12,
		mode: 'modification',
	},
	{
		id: 'est-safety-6',
		projectId,
		activityTypeId: 'act-disc-safety-bid-evaluation-input',
		disciplineId: 'disc-safety',
		unitId: 'unit-package',
		normHours: 10,
		mode: 'modification',
	},
];

export const SEED_ESTIMATE: EstimateVersion = {
	id: 'est-v1',
	projectId,
	mode: 'modification',
	lines,
};
