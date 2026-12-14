# How AURA works

## The idea

Scoring many responses is slow enough that a web request should not wait for it.
So the **web app** only accepts the job, and a separate **worker** does it in the background.

```
Browser -> Next.js API -> Redis: main queue
                              |
                        distributor            (fan-out: 1 task -> 5 jobs)
                              |
        instruction  hallucination  assumption  coherence  accuracy    (5 queues)
                              |
                    scorers: long-running Python processes
                              |
                        results queue
                              |
                        aggregator             (fan-in: 5 scores -> 1 evaluation)
                              |
                           MongoDB  <- Next.js API <- Browser
```

## Follow one upload

| Step | File | What happens |
|---|---|---|
| 1 | `src/app/api/upload/upload/route.js` | Receives the file |
| 2 | `src/lib/parser.js` | Parses CSV/JSON and validates each row |
| 3 | `src/lib/batches.js` | Saves the batch and responses, pushes one task per row |
| 4 | `worker/distributor.js` | Copies the task onto the five dimension queues |
| 5 | `worker/scorer.js`, `worker/pythonScorer.js` | Sends one line of JSON to a running Python process, reads one line back |
| 6 | `scorers/run.py` | Calls the right `score()` function |
| 7 | `worker/aggregator.js` | Waits for all five, takes the weighted average, saves it |
| 8 | `src/lib/results.js` | Leaderboard and results queries |

`worker/consume.js` is the loop all queue readers share. Read it before steps 4 to 7.

## Data

**MongoDB**: `batches` (one per upload), `responses` (one per row, with a status:
`pending -> queued -> processing -> completed | failed`), `evaluations` (the scores).

**Redis**:

| Key | Type | Purpose |
|---|---|---|
| `main_evaluation_tasks`, `dimension_queue:*`, `dimension_results` | list | Queues (`RPUSH` in, `LPOP` out) |
| `task:<id>:results` | hash | Scores collected so far; `HLEN` says when all five are in |
| `worker:<id>:status` | string with 60s TTL | Heartbeat: a dead worker disappears by itself |

## Final score

`0.25 hallucination + 0.2 instruction + 0.2 assumption + 0.2 accuracy + 0.15 coherence`

## Design choices, and their cost

| Choice | Why | Cost |
|---|---|---|
| Separate worker | Uploads return quickly; scoring can be restarted on its own | Two processes to run |
| Redis lists as queues | Simple, and several readers can share a queue | A popped job is lost if the worker crashes |
| Polling with `LPOP` | One Redis connection is enough | Wasted calls while idle; `BLPOP` avoids them |
| Long-running Python processes, one job each | No start-up cost, and a fixed limit on work in progress | Must handle a process dying (it is restarted on the next job) |
| Task tracking in memory | Simple | Only one worker process can run, and a restart loses in-flight tasks |

## Measured

On an Apple M4 laptop, with Redis and MongoDB running locally and short sample texts.

| | New Python process per job | Long-running processes |
|---|---|---|
| Time for one score (`scripts/benchmark-scorers.js`) | about 16 ms | under 0.1 ms |
| Responses scored per second, end to end (`scripts/load-test.js`) | about 50 | about 220 to 280 |

Larger batches, 100 agents, long-running processes (`scripts/load-test.js`):

| Responses | Upload request | All scored | Per second |
|---|---|---|---|
| 1,000 | 0.4 s | 5 s | about 200 |
| 5,000 | 0.3 s | 28 s | about 178 |
| 10,000 | 0.5 s | 62 s | about 160 |

The rate falls a little as batches grow. A likely cause, not yet profiled, is that batch progress is
recounted after every response.

The end-to-end gain is much smaller than the per-score gain because the time is now spent elsewhere:
Redis polling and database writes. One process per dimension is enough; two added about 10%.

## Questions to prepare

1. Why not score inside the upload request?
2. How do you know all five scores have arrived?
3. Why is the end-to-end speedup so much smaller than the per-score speedup?
4. What limits how much work is in progress, and where do waiting jobs sit?
5. What happens if the worker crashes halfway? (`LMOVE` with acknowledgements, or Redis Streams.)
6. How would you run two workers? (Move task tracking out of memory.)
7. Why is it "heuristic" scoring, and what would real models change?
