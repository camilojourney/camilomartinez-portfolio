import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const knowledgeFiles = [
  'bio.md',
  'skills.md',
  'values.md',
  'faq.md',
  'fitness.md',
];

// The review board owns how the owner names and describes himself, as it does for every page.
const board = JSON.parse(readFileSync(join('src/data', 'board.json'), 'utf8'));
const identity = [`# ${board.copy.name}`, board.copy.lede.replace(/<\/?em>/g, ''),
  `${board.copy.caption}, ${board.copy.captionTail}.`].join('\n');

const projectNotes = board.projects
  .map(p => [`## ${p.title}`, p.dates, p.promise, ...p.bullets,
    ...p.sections.flatMap(section => [section.heading, ...section.items]),
    p.link ? 'https://' + p.link : null, p.repo].filter(Boolean).join('\n'))
  .join('\n\n');

const body = [identity, ...knowledgeFiles.map(file => readFileSync(join('src/data/knowledge', file), 'utf8').trim()), projectNotes]
  .join('\n\n---\n\n');

const escaped = body.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

const generated =
  `// Auto-generated knowledge base. Run \`pnpm generate:knowledge\` after editing knowledge notes or the project catalogs.\nexport const KNOWLEDGE_BASE = \`\n${escaped}\n\`;\n`;

// `--check` writes nothing: it fails when the generated copy is behind its notes.
if (process.argv.includes('--check')) {
  if (readFileSync('src/data/knowledge.ts', 'utf8') !== generated) {
    console.error('src/data/knowledge.ts is behind its notes. Run `pnpm generate:knowledge`.');
    process.exit(1);
  }
} else {
  writeFileSync('src/data/knowledge.ts', generated);
}
