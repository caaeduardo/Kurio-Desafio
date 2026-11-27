import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const root = process.cwd()
const settings = JSON.parse(fs.readFileSync(path.join(root, 'audit/lighthouse-settings.json'), 'utf8'))
const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const outputDir = path.join(root, 'audit/results')
fs.rmSync(outputDir, { recursive: true, force: true })
fs.mkdirSync(outputDir, { recursive: true })

const scores = {}
const median = values => { const sorted = [...values].sort((a, b) => a - b); return sorted[Math.floor(sorted.length / 2)] }
const run = (pageName, pagePath, profile, iteration) => {
  const base = path.join(outputDir, `${pageName}-${profile}-${iteration}`)
  const url = `${settings.urlBase}${pagePath}`
  const args = [url, '--quiet', '--output=html', '--output=json', `--output-path=${base}`, `--chrome-path=${chrome}`, `--only-categories=${settings.categories.join(',')}`, '--disable-storage-reset=false']
  if (profile === 'desktop') args.push('--preset=desktop')
  else args.push('--form-factor=mobile', '--screenEmulation.mobile', '--screenEmulation.width=390', '--screenEmulation.height=844', '--screenEmulation.deviceScaleFactor=2')
  const result = spawnSync(process.execPath, ['node_modules/lighthouse/cli/index.js', ...args], { cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 })
  if (result.status !== 0) throw new Error(`Lighthouse falhou em ${pageName}/${profile}/${iteration}: ${result.stderr || result.stdout}`)
  const report = JSON.parse(fs.readFileSync(`${base}.report.json`, 'utf8'))
  const key = `${pageName}/${profile}`
  scores[key] ??= { categories: {}, metrics: {} }
  for (const category of settings.categories) (scores[key].categories[category] ??= []).push(Math.round((report.categories[category]?.score ?? 0) * 100))
  for (const [metric, auditId] of [['LCP', 'largest-contentful-paint'], ['CLS', 'cumulative-layout-shift'], ['TBT', 'total-blocking-time']]) (scores[key].metrics[metric] ??= []).push(report.audits[auditId]?.numericValue ?? null)
}

for (const [pageName, pagePath] of Object.entries(settings.pages)) for (const profile of Object.keys(settings.profiles)) for (let iteration = 1; iteration <= settings.runsPerCombination; iteration += 1) run(pageName, pagePath, profile, iteration)

const summary = { generatedAt: new Date().toISOString(), settings, environment: { node: process.version, platform: process.platform, chrome }, combinations: {} }
for (const [key, value] of Object.entries(scores)) summary.combinations[key] = { categories: Object.fromEntries(Object.entries(value.categories).map(([name, values]) => [name, { runs: values, median: median(values) }])), metrics: Object.fromEntries(Object.entries(value.metrics).map(([name, values]) => [name, { runs: values, median: median(values) }])) }
fs.writeFileSync(path.join(outputDir, 'summary.json'), JSON.stringify(summary, null, 2))
console.log(JSON.stringify(summary, null, 2))
