import { create } from '@bufbuild/protobuf';
import { WorkObjectSchema, type WorkspaceObject } from '@epci/proto';

/** Put a domain object on the wire. The oneof case is the object type. */
export function toProtoObject(object: WorkspaceObject) {
	const projectId = 'projectId' in object ? object.projectId : '';
	const phaseId = 'phaseId' in object ? object.phaseId : '';
	const head = { id: object.id, title: object.title, projectId, phaseId };
	switch (object.type) {
		case 'phase':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'phase',
					value: {
						projectTitle: object.projectTitle,
						status: object.status,
						assignee: object.assignee,
						startDate: object.startDate,
						endDate: object.endDate,
						plannedHours: object.plannedHours,
						progress: object.progress,
					},
				},
			});
		case 'activity-group':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'activityGroup',
					value: {
						projectTitle: object.projectTitle,
						status: object.status,
						priority: object.priority,
						assignee: object.assignee,
						discipline: object.discipline,
						startDate: object.startDate,
						endDate: object.endDate,
					},
				},
			});
		case 'activity':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'activity',
					value: {
						projectTitle: object.projectTitle,
						status: object.status,
						assignee: object.assignee,
						startDate: object.startDate,
						endDate: object.endDate,
						plannedHours: object.plannedHours,
						progress: object.progress,
					},
				},
			});
		case 'task':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'task',
					value: {
						projectTitle: object.projectTitle,
						priority: object.priority,
						assignee: object.assignee,
						status: object.status,
						startDate: object.startDate,
						endDate: object.endDate,
					},
				},
			});
		case 'workorder':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'workorder',
					value: {
						projectTitle: object.projectTitle,
						status: object.status,
						assignee: object.assignee,
						startDate: object.startDate,
						endDate: object.endDate,
						plannedHours: object.plannedHours,
						progress: object.progress,
					},
				},
			});
		case 'deliverable':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'deliverable',
					value: {
						projectTitle: object.projectTitle,
						deliveryType: object.deliveryType,
						status: object.status,
						assignee: object.assignee,
						startDate: object.startDate,
						endDate: object.endDate,
					},
				},
			});
		case 'milestone':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'milestone',
					value: { projectTitle: object.projectTitle, endDate: object.endDate, milestoneType: object.milestoneType },
				},
			});
		case 'document':
			return create(WorkObjectSchema, {
				...head,
				body: { case: 'document', value: { docId: object.docId, status: object.status, projectTitle: object.projectTitle } },
			});
		case 'purchase-order':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'purchaseOrder',
					value: { poNumber: object.poNumber, purchaser: object.purchaser, poDate: object.poDate, status: object.status },
				},
			});
		case 'purchase-order-item':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'purchaseOrderItem',
					value: { status: object.status, quantity: object.quantity, unit: object.unit, deliveryDate: object.deliveryDate },
				},
			});
		case 'diary-post':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'diaryPost',
					value: {
						body: object.body,
						postedOn: object.postedOn,
						visibility: object.visibility,
						author: object.author,
						related: object.related,
						tags: object.tags,
						commentCount: object.commentCount,
						fileName: object.fileName,
						fileSizeBytes: BigInt(object.fileSizeBytes),
					},
				},
			});
		case 'material':
			return create(WorkObjectSchema, {
				...head,
				body: { case: 'material', value: { quantity: object.quantity, unit: object.unit, needDate: object.needDate } },
			});
		case 'requisition':
			return create(WorkObjectSchema, {
				...head,
				body: { case: 'requisition', value: { discipline: object.discipline, stage: object.stage } },
			});
		case 'estimate-line':
			return create(WorkObjectSchema, {
				...head,
				body: { case: 'estimateLine', value: { discipline: object.discipline, hours: object.hours, status: object.status } },
			});
		case 'attention':
			return create(WorkObjectSchema, {
				...head,
				body: { case: 'attention', value: { note: object.note, status: object.status } },
			});
		case 'storage':
			return create(WorkObjectSchema, { ...head, body: { case: 'storage', value: { code: object.code, plantCode: object.plantCode } } });
		case 'plant':
			return create(WorkObjectSchema, { ...head, body: { case: 'plant', value: { code: object.code } } });
		case 'frame':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'frameAgreement',
					value: { agreementNumber: object.agreementNumber, startDate: object.startDate, endDate: object.endDate },
				},
			});
		case 'asset':
			return create(WorkObjectSchema, {
				...head,
				body: { case: 'asset', value: { code: object.code, area: object.area, storageCode: object.storageCode } },
			});
		case 'norm-library':
			return create(WorkObjectSchema, { ...head, body: { case: 'normLibrary', value: { code: object.code } } });
		case 'norm':
			return create(WorkObjectSchema, {
				...head,
				body: {
					case: 'norm',
					value: { code: object.code, libraryId: object.libraryId, hoursNew: object.hoursNew, hoursExisting: object.hoursExisting },
				},
			});
		case 'work-pattern':
			return create(WorkObjectSchema, {
				...head,
				body: { case: 'workPattern', value: { workdayHours: object.workdayHours, weekWorkdays: object.weekWorkdays } },
			});
	}
}
