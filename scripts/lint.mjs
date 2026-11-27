import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const roots = ['src', 'tests']
const files = []
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) await walk(path)
    else if (/\.(ts|tsx|mjs)$/.test(entry.name)) files.push(path)
  }
}
for (const root of roots) await walk(root)
const violations = []
for (const file of files) {
  const source = await readFile(file, 'utf8')
  if (/\bdebugger\b/.test(source)) violations.push(`${file}: debugger encontrado`)
  if (/console\.log\s*\(/.test(source)) violations.push(`${file}: console.log encontrado`)
}
if (violations.length) { console.error(violations.join('\n')); process.exit(1) }
console.log(`lint ok: ${files.length} arquivos verificados`)
