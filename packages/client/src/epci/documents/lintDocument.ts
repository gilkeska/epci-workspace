import type { DocumentTypeDef, LintResult } from '../types';
import type { ParsedDoc } from './parseDocumentMarkdown';

function sectionHasContent(section: ParsedDoc['sections'][number]): boolean {
	for (const block of section.blocks) {
		switch (block.kind) {
			case 'text':
				if (block.lines.some((line) => line.trim().length > 0)) return true;
				break;
			case 'table':
				if (block.rows.length > 0) return true;
				break;
			case 'item':
			case 'ref':
			case 'fact':
			case 'decision':
			case 'open-question':
				return true;
		}
	}
	return false;
}

/**
 * Run a document type's lint rules over a parsed document. Pure: the caller
 * supplies the tag ids that ref blocks may resolve to (the mock passes the
 * ids of tags referenced by seeded documents until a tag registry exists).
 */
export function lintDocument(parsed: ParsedDoc, type: DocumentTypeDef, knownTags: string[]): LintResult[] {
	const results: LintResult[] = [];
	const known = new Set(knownTags);
	for (const rule of type.lint) {
		switch (rule.check) {
			case 'required_section_filled': {
				for (const sectionId of type.requiredSections) {
					const section = parsed.sections.find((item) => item.id === sectionId);
					if (!section || !sectionHasContent(section)) {
						results.push({
							ruleId: rule.id,
							severity: rule.severity,
							message: `Section ${section?.title ?? sectionId} is required and has no content`,
							sectionId,
						});
					}
				}
				break;
			}
			case 'fact_has_source': {
				for (const section of parsed.sections) {
					for (const block of section.blocks) {
						if (block.kind === 'fact' && !block.source) {
							results.push({
								ruleId: rule.id,
								severity: rule.severity,
								message: `Fact ${block.key} needs a source`,
								sectionId: section.id,
							});
						}
					}
				}
				break;
			}
			case 'no_open_decisions': {
				for (const section of parsed.sections) {
					for (const block of section.blocks) {
						if (block.kind === 'decision' && block.state === 'open') {
							results.push({
								ruleId: rule.id,
								severity: rule.severity,
								message: 'There is an open decision',
								sectionId: section.id,
							});
						}
					}
				}
				break;
			}
			case 'no_open_questions': {
				for (const section of parsed.sections) {
					for (const block of section.blocks) {
						if (block.kind === 'open-question') {
							results.push({
								ruleId: rule.id,
								severity: rule.severity,
								message: 'There is an open question',
								sectionId: section.id,
							});
						}
					}
				}
				break;
			}
			case 'refs_resolve': {
				for (const section of parsed.sections) {
					for (const block of section.blocks) {
						if (block.kind === 'ref' && block.targetType === 'tag' && !known.has(block.target)) {
							results.push({
								ruleId: rule.id,
								severity: rule.severity,
								message: `Tag ${block.target} is not in the register`,
								sectionId: section.id,
							});
						}
					}
				}
				break;
			}
			case 'all_hold_items_have_role': {
				for (const section of parsed.sections) {
					for (const block of section.blocks) {
						if (block.kind === 'item' && block.hold === true && !block.role) {
							results.push({
								ruleId: rule.id,
								severity: rule.severity,
								message: 'A hold item needs a responsible role',
								sectionId: section.id,
							});
						}
					}
				}
				break;
			}
			case 'every_row_has_owner': {
				if (!parsed.worksheet) break;
				const ownerColumn = parsed.frontMatter.columns?.find((column) => column.type === 'role')?.id ?? 'owner';
				for (const row of parsed.worksheet.rows) {
					if ((row.cells[ownerColumn] ?? '').trim().length === 0) {
						results.push({
							ruleId: rule.id,
							severity: rule.severity,
							message: `Row ${row.id} has no owner`,
							rowId: row.id,
						});
					}
				}
				break;
			}
		}
	}
	return results;
}
