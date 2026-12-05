#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { checkEvents } from '../src/check.mjs'

const args = process.argv.slice(2)
const usage = 'Usage: lisbonline-event-check <events.json> [--fail-on-duplicates]'
if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
  console.log(usage)
} else if (args.length < 1 || args.length > 2 || args[0].startsWith('-') ||
           (args.length === 2 && args[1] !== '--fail-on-duplicates')) {
  console.error(usage)
  process.exitCode = 2
} else {
  try {
    const report = checkEvents(JSON.parse(await readFile(args[0], 'utf8')))
    console.log(JSON.stringify(report, null, 2))
    if (report.issues.length || (args[1] && report.duplicateGroups.length)) process.exitCode = 1
  } catch (error) {
    console.error('Unable to check events: ' + error.message)
    process.exitCode = 2
  }
}
