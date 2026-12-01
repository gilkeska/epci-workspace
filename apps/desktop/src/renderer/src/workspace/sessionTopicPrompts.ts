export type SessionCommonTopic = {
	id: string;
	title: string;
	summary: string;
	icon: string;
	prompt: string;
};

/** Starter prompts for an empty agent session — generic EPCI work, not tied to mock IDs. */
export const SESSION_COMMON_TOPICS: SessionCommonTopic[] = [
	{
		id: 'session-focus',
		title: 'Session focus',
		summary: 'Prioritize what to tackle next',
		icon: 'Sparkles',
		prompt: 'What should we tackle first in this session, based on the linked work?',
	},
	{
		id: 'master-plan',
		title: 'Master plan',
		summary: 'Risks and milestones on scope',
		icon: 'ChartGantt',
		prompt: 'Summarize what matters on the master plan and flag anything that looks at risk.',
	},
	{
		id: 'procurement',
		title: 'Procurement',
		summary: 'Decisions and lead times',
		icon: 'Package',
		prompt: 'Which procurement items need attention or a decision soon?',
	},
	{
		id: 'estimation',
		title: 'Estimation',
		summary: 'Drivers and uncertainty',
		icon: 'Calculator',
		prompt: 'Walk me through the estimate drivers and where uncertainty is highest.',
	},
	{
		id: 'diary',
		title: 'Site diary',
		summary: 'Capture recent field activity',
		icon: 'NotebookPen',
		prompt: 'Help me draft a concise diary entry for recent site activity.',
	},
	{
		id: 'open-docs',
		title: 'Open documents',
		summary: 'Coverage and gaps in this session',
		icon: 'FileText',
		prompt: 'What do the open documents in this session cover, and what is still missing?',
	},
	{
		id: 'schedule',
		title: 'Schedule',
		summary: 'Critical path and near-term dates',
		icon: 'Calendar',
		prompt: 'What is on the critical path soon, and what could slip if we are not careful?',
	},
	{
		id: 'my-work',
		title: 'My work',
		summary: 'Open items and blockers',
		icon: 'ListTodo',
		prompt: 'What work items should I pick up next, and what is blocking progress?',
	},
];

/** Four topics shown on the empty-session landing row (matches composer width). */
export const SESSION_LANDING_TOPICS = SESSION_COMMON_TOPICS.slice(0, 4);