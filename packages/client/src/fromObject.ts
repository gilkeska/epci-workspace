import type { ProtoWorkObject, WorkspaceObject } from '@epci/proto';

const identity = (object: ProtoWorkObject) => ({
	id: object.id,
	title: object.title,
	projectId: object.projectId,
	phaseId: object.phaseId,
});

/** Read the oneof back into the object it is. */
export function fromProtoObject(object: ProtoWorkObject): WorkspaceObject {
	const body = object.body;
	const id = identity(object);
	switch (body.case) {
		case 'phase':
			return { type: 'phase', ...id, ...body.value };
		case 'activityGroup':
			return { type: 'activity-group', ...id, ...body.value };
		case 'activity':
			return { type: 'activity', ...id, ...body.value };
		case 'task':
			return { type: 'task', ...id, ...body.value };
		case 'workorder':
			return { type: 'workorder', ...id, ...body.value };
		case 'deliverable':
			return { type: 'deliverable', ...id, ...body.value };
		case 'milestone':
			return { type: 'milestone', ...id, ...body.value };
		case 'document':
			return { type: 'document', ...id, ...body.value };
		case 'purchaseOrder':
			return { type: 'purchase-order', ...id, ...body.value };
		case 'purchaseOrderItem':
			return { type: 'purchase-order-item', ...id, ...body.value };
		case 'diaryPost':
			return { type: 'diary-post', ...id, ...body.value, fileSizeBytes: Number(body.value.fileSizeBytes) };
		case 'material':
			return { type: 'material', ...id, ...body.value };
		case 'requisition':
			return { type: 'requisition', ...id, ...body.value };
		case 'estimateLine':
			return { type: 'estimate-line', ...id, ...body.value };
		case 'attention':
			return { type: 'attention', ...id, ...body.value };
		case 'storage':
			return { type: 'storage', id: object.id, title: object.title, code: body.value.code, plantCode: body.value.plantCode };
		case 'plant':
			return { type: 'plant', id: object.id, title: object.title, code: body.value.code };
		case 'frameAgreement':
			return {
				type: 'frame',
				id: object.id,
				title: object.title,
				agreementNumber: body.value.agreementNumber,
				startDate: body.value.startDate,
				endDate: body.value.endDate,
			};
		case 'asset':
			return {
				type: 'asset',
				id: object.id,
				title: object.title,
				code: body.value.code,
				area: body.value.area,
				storageCode: body.value.storageCode,
			};
		case 'normLibrary':
			return { type: 'norm-library', id: object.id, title: object.title, code: body.value.code };
		case 'norm':
			return {
				type: 'norm',
				id: object.id,
				title: object.title,
				code: body.value.code,
				libraryId: body.value.libraryId,
				hoursNew: body.value.hoursNew,
				hoursExisting: body.value.hoursExisting,
			};
		case 'workPattern':
			return {
				type: 'work-pattern',
				id: object.id,
				title: object.title,
				workdayHours: body.value.workdayHours,
				weekWorkdays: body.value.weekWorkdays,
			};
		default:
			throw new Error('work object has no type');
	}
}
