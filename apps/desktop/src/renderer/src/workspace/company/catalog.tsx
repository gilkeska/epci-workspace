import type { CompanyRecord } from '@epci/client';
import { CATALOG_ICONS } from '../objectIcons';

export const CATALOG_PAGES = [
	{ value: 'storage', label: 'Shared locations', icon: CATALOG_ICONS.storage },
	{ value: 'plant', label: 'Plants', icon: CATALOG_ICONS.plant },
	{ value: 'asset', label: 'Installations', icon: CATALOG_ICONS.asset },
	{ value: 'norm-library', label: 'Norm libraries', icon: CATALOG_ICONS['norm-library'] },
	{ value: 'work-pattern', label: 'Work patterns', icon: CATALOG_ICONS['work-pattern'] },
] as const;

export type CatalogPage = (typeof CATALOG_PAGES)[number]['value'];

type CatalogDescriptor = {
	columns: string[];
	cells: (row: CompanyRecord) => string[];
	facetLabel: string;
	facet: (row: CompanyRecord) => string;
};

export const CATALOGS: Record<CatalogPage, CatalogDescriptor> = {
	storage: {
		columns: ['Code', 'Title', 'Plant'],
		cells: (row) => (row.type === 'storage' ? [row.code, row.title, row.plantCode] : []),
		facetLabel: 'Plant',
		facet: (row) => (row.type === 'storage' ? row.plantCode : ''),
	},
	plant: {
		columns: ['Code', 'Title'],
		cells: (row) => (row.type === 'plant' ? [row.code, row.title] : []),
		facetLabel: 'Plant',
		facet: (row) => (row.type === 'plant' ? row.code : ''),
	},
	asset: {
		columns: ['Name', 'Code', 'Location'],
		cells: (row) =>
			row.type === 'asset' ? [row.title, row.code, [row.area, row.storageCode].filter(Boolean).join(' · ')] : [],
		facetLabel: 'Area',
		facet: (row) => (row.type === 'asset' ? row.area : ''),
	},
	'norm-library': {
		columns: ['Code', 'Title'],
		cells: (row) => (row.type === 'norm-library' ? [row.code, row.title] : []),
		facetLabel: 'Library',
		facet: (row) => (row.type === 'norm-library' ? row.code : ''),
	},
	'work-pattern': {
		columns: ['Title', 'Pattern'],
		cells: (row) => (row.type === 'work-pattern' ? [row.title, `${row.workdayHours} h · ${row.weekWorkdays}`] : []),
		facetLabel: 'Pattern',
		facet: (row) => (row.type === 'work-pattern' ? row.weekWorkdays : ''),
	},
};
