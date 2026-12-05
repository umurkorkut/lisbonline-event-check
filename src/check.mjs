const timestampPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/u

function parseTimestamp(value) {
  if (typeof value !== 'string') return null
  const match = timestampPattern.exec(value)
  if (!match || match[0] !== value) return null
  const [, year, month, day, hour, minute, second, , zone] = match
  const y = Number(year), m = Number(month), d = Number(day)
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)
  const maxDays = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  if (y === 0 || m < 1 || m > 12 || d < 1 || d > maxDays[m - 1]) return null
  if (Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return null
  if (zone !== 'Z' && (zone === '-00:00' || Number(zone.slice(1, 3)) > 23 || Number(zone.slice(4)) > 59)) return null
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

const isText = value => typeof value === 'string' && value.trim().length > 0
const normalize = value => value.normalize('NFKD').toLowerCase()
  .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function checkEvents(events) {
  if (!Array.isArray(events)) throw new TypeError('Expected a JSON array of events.')
  const issues = []
  const groups = new Map()
  events.forEach((event, index) => {
    const row = index + 1
    const add = (code, field, message) => issues.push({ row, severity: 'error', code, field, message })
    if (!event || typeof event !== 'object' || Array.isArray(event)) {
      add('invalid_record', null, 'Expected an event object.')
      return
    }
    const { title, venue, startsAt, endsAt } = event
    for (const [field, value] of [['title', title], ['venue', venue]]) {
      if (!isText(value) || !normalize(value)) add('invalid_' + field, field, 'Provide a name containing letters or numbers.')
    }
    const start = parseTimestamp(startsAt)
    if (start === null) add('invalid_start', 'startsAt', 'Provide a valid timestamp with an explicit UTC offset.')
    if (endsAt !== undefined && endsAt !== null) {
      const end = parseTimestamp(endsAt)
      if (end === null) add('invalid_end', 'endsAt', 'Provide a valid timestamp with an explicit UTC offset.')
      else if (start !== null && end < start) add('end_before_start', 'endsAt', 'End time is earlier than start time.')
    }
    if (start === null || !isText(title) || !isText(venue)) return
    const titleKey = normalize(title), venueKey = normalize(venue)
    if (!titleKey || !venueKey) return
    const key = JSON.stringify([titleKey, venueKey, start])
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(row)
  })
  const duplicateGroups = [...groups.values()].filter(rows => rows.length > 1)
  return { checked: events.length, issues, duplicateGroups }
}
