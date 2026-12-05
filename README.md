# Lisbonline Event Check

A small, dependency-free tool for checking event data before publication. Built around a problem that comes up in Lisbonline, a free community guide: event listings arriving from different sources can be incomplete, inconsistent or duplicated.

## Quick start

With Node.js 20 or later, from this directory:

```sh
node bin/event-check.mjs examples/events.json
npm test
```

The example is fictional. It returns no validation errors and flags records 1 and 2 as a possible duplicate. The tool reads the input file locally without making network calls or modifying the input.

## Input and output

Pass a JSON array containing one object per event:

| Field | Required | Format |
| --- | --- | --- |
| `title` | Yes | Text containing letters or numbers |
| `venue` | Yes | Text containing letters or numbers |
| `startsAt` | Yes | `YYYY-MM-DDTHH:mm:ss[.SSS]Z` or the same format with an explicit offset such as `+01:00` |
| `endsAt` | No | The same format as `startsAt`, or null |

Other fields are ignored. The JSON report includes the number checked, validation issues, and groups of possible duplicates. Record numbers start at 1 and refer to positions in the input array, not lines in the file.

Possible duplicates share a normalized title and venue and exactly the same start instant. The comparison ignores case, accents, punctuation and whitespace differences. This is a review signal only. Translated titles, venue aliases and slightly different start times will not match.

Exit codes: **0** for no validation errors, **1** for validation errors, **2** for unreadable input, invalid JSON, a non-array input or incorrect usage. Add `--fail-on-duplicates` to also return **1** for possible duplicates.

To use the checker in code:

```js
import { checkEvents } from './src/check.mjs'
const report = checkEvents(events)
```

## License

MIT. This repository contains only the standalone checker and fictional examples, not the Lisbonline application or its event data.
