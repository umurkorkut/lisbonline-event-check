import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { checkEvents } from '../src/check.mjs'

const sample = { title: 'Jazz no Pátio', venue: 'Casa da Lua', startsAt: '2027-07-10T20:00:00+01:00' }
const cli = fileURLToPath(new URL('../bin/event-check.mjs', import.meta.url))
const fixture = fileURLToPath(new URL('../examples/events.json', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })

test('accepts empty input and valid events without modifying them', () => {
  assert.deepEqual(checkEvents([]), { checked: 0, issues: [], duplicateGroups: [] })
  assert.deepEqual(checkEvents([Object.freeze(sample)]), { checked: 1, issues: [], duplicateGroups: [] })
})

test('rejects non-array input', () => assert.throws(() => checkEvents({}), TypeError))

test('reports invalid records and missing required fields with one-based row numbers', () => {
  const { issues } = checkEvents([null, {}, sample])
  assert.deepEqual(issues.map(({ row, code }) => [row, code]), [
    [1, 'invalid_record'], [2, 'invalid_title'], [2, 'invalid_venue'], [2, 'invalid_start']
  ])
})

test('rejects impossible dates, missing offsets, and 24:00', () => {
  const bad = ['2027-02-29T12:00:00Z', '2027-04-31T12:00:00Z', '2027-07-10T20:00:00',
    '2027-07-10T24:00:00Z', '2027-07-10T20:00:00+00:60', '2027-07-10T20:00:00-00:00']
  assert.deepEqual(checkEvents(bad.map(startsAt => ({ ...sample, startsAt }))).issues.map(i => i.code),
    bad.map(() => 'invalid_start'))
  assert.equal(checkEvents([{ ...sample, startsAt: '2028-02-29T12:00:00.123Z' }]).issues.length, 0)
})

test('checks optional end times using the same clock', () => {
  const results = checkEvents([
    { ...sample, endsAt: '2027-07-10T18:59:59Z' },
    { ...sample, endsAt: '2027-07-10T19:00:00Z' },
    { ...sample, endsAt: 'tomorrow' }
  ])
  assert.deepEqual(results.issues.map(i => i.code), ['end_before_start', 'invalid_end'])
})

test('groups punctuation, accent, case and offset variants without matching different times or venues', () => {
  const variants = [
    sample,
    { ...sample, title: ' JAZZ NO PATIO! ', startsAt: '2027-07-10T19:00:00Z' },
    { ...sample, startsAt: '2027-07-10T20:00:00Z' },
    { ...sample, venue: 'Outro Local' },
    { ...sample, title: 'Jazz no Pátio.' }
  ]
  assert.deepEqual(checkEvents(variants).duplicateGroups, [[1, 2, 5]])
})

test('CLI reports duplicates without failing by default', () => {
  const result = run(fixture)
  assert.equal(result.status, 0)
  assert.deepEqual(JSON.parse(result.stdout).duplicateGroups, [[1, 2]])
})

test('CLI can fail when duplicates are found', () => {
  assert.equal(run(fixture, '--fail-on-duplicates').status, 1)
})

test('CLI reports usage and unreadable input errors', () => {
  assert.equal(run('--help').status, 0)
  assert.equal(run().status, 2)
  assert.equal(run(fixture, '--unknown').status, 2)
  assert.equal(run(fixture + '.missing').status, 2)
})
