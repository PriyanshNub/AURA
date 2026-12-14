# Known limitations

## Open bugs

| Problem | Where |
|---|---|
| Cancelling a batch does not stop queued work | `src/lib/batches.js` |
| Results are not sorted by final score by default | `src/lib/results.js` |

## Limits

- No login or authorisation, and no rate limit.
- The advertised 10,000 row limit is not enforced.
- If the worker crashes or restarts mid-batch, jobs in progress are lost and the batch never completes.
