import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const knowledgeFiles = [
  'bio.md',
  'skills.md',
  'values.md',
  'faq.md',
  'fitness.md',
];

const projectNotes = ['current-projects.json', 'supporting-projects.json']
  .flatMap(file => JSON.parse(readFileSync(join('src/data', file), 'utf8')))
  .map(p => [`## ${p.title}`, p.dates, ...p.bullets, p.appHref, p.github].filter(Boolean).join('\n'))
  .join('\n\n');

const body = [...knowledgeFiles.map(file => readFileSync(join('src/data/knowledge', file), 'utf8').trim()), projectNotes]
  .join('\n\n---\n\n');

const escaped = body.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

writeFileSync(
  'src/data/knowledge.ts',
  `// Auto-generated knowledge base. Run \`pnpm generate:knowledge\` after editing knowledge notes or the project catalogs.\nexport const KNOWLEDGE_BASE = \`\n${escaped}\n\`;\n`,
);
