import { useEffect, useState } from 'react';
import {
	navIdTouchesProjectTree,
	phaseGroupIdForActiveSession,
	phaseGroupNavId,
} from '../buildWorkspaceNavTree';
import type { Phase, Thread } from '@epci/client';

const WORKSPACE_SECTION_ID = 'section-workspace';
const PROJECT_SECTION_ID = 'section-project';

export function useRailNavCollapseState(options: {
	activeNavId: string;
	projectId: string;
	phases: Phase[];
	threads: Thread[];
}) {
	const { activeNavId, projectId, phases, threads } = options;
	const [collapsedSectionIds, setCollapsedSectionIds] = useState(() => new Set<string>());
	const [openGroupIds, setOpenGroupIds] = useState(() => new Set<string>());
	const [projectTreeOpen, setProjectTreeOpen] = useState(true);

	useEffect(() => {
		if (activeNavId.startsWith('global:')) {
			setCollapsedSectionIds((previous) => {
				if (!previous.has(WORKSPACE_SECTION_ID)) return previous;
				const next = new Set(previous);
				next.delete(WORKSPACE_SECTION_ID);
				return next;
			});
		}
		if (navIdTouchesProjectTree(activeNavId, projectId, phases, threads)) {
			setCollapsedSectionIds((previous) => {
				if (!previous.has(PROJECT_SECTION_ID)) return previous;
				const next = new Set(previous);
				next.delete(PROJECT_SECTION_ID);
				return next;
			});
			setProjectTreeOpen(true);
		}
		if (activeNavId.startsWith('phase:')) {
			const phaseId = activeNavId.slice('phase:'.length);
			setOpenGroupIds((previous) => {
				const groupId = phaseGroupNavId(phaseId);
				if (previous.has(groupId)) return previous;
				const next = new Set(previous);
				next.add(groupId);
				return next;
			});
			setProjectTreeOpen(true);
		}
		const phaseGroupId = phaseGroupIdForActiveSession(activeNavId, threads);
		if (phaseGroupId) {
			setOpenGroupIds((previous) => {
				if (previous.has(phaseGroupId)) return previous;
				const next = new Set(previous);
				next.add(phaseGroupId);
				return next;
			});
		}
	}, [activeNavId, phases, projectId, threads]);

	const toggleSection = (sectionId: string) => {
		setCollapsedSectionIds((previous) => {
			const next = new Set(previous);
			if (next.has(sectionId)) next.delete(sectionId);
			else next.add(sectionId);
			return next;
		});
	};

	const isSectionOpen = (sectionId: string) => !collapsedSectionIds.has(sectionId);

	const togglePhaseGroup = (phaseId: string) => {
		const groupId = phaseGroupNavId(phaseId);
		setOpenGroupIds((previous) => {
			const next = new Set(previous);
			if (next.has(groupId)) next.delete(groupId);
			else next.add(groupId);
			return next;
		});
	};

	const isPhaseGroupOpen = (phaseId: string) => openGroupIds.has(phaseGroupNavId(phaseId));

	return {
		WORKSPACE_SECTION_ID,
		PROJECT_SECTION_ID,
		isSectionOpen,
		toggleSection,
		projectTreeOpen,
		setProjectTreeOpen,
		togglePhaseGroup,
		isPhaseGroupOpen,
	};
}