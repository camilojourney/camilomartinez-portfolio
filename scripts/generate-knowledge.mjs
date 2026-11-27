import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const knowledgeFiles = [
  'bio.md',
  'skills.md',
  'values.md',
  'faq.md',
  'fitness.md',
];

const projectNotes = JSON.parse(readFileSync(join('src/data', 'board.json'), 'utf8')).projects
  .map(p => [`## ${p.title}`, p.dates, p.promise, ...p.bullets,
    ...p.sections.flatMap(section => [section.heading, ...section.items]),
    p.link ? 'https://' + p.link : null, p.repo].filter(Boolean).join('\n'))
  .join('\n\n');

const body = [...knowledgeFiles.map(file => readFileSync(join('src/data/knowledge', file), 'utf8').trim()), projectNotes]
  .join('\n\n---\n\n');

const escaped = body.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

writeFileSync(
  'src/data/knowledge.ts',
  `// Auto-generated knowledge base. Run \`pnpm generate:knowledge\` after editing knowledge notes or the project catalogs.\nexport const KNOWLEDGE_BASE = \`\n${escaped}\n\`;\n`,
);
