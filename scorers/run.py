"""A long-running scorer process.

Usage: python3 run.py <dimension>
Reads one response per line (JSON) on stdin and writes one result per line on stdout:
{"score": ..., "details": ...}, plus "error" if scoring failed. Exits when stdin closes.
"""

import json
import sys
import time

import accuracy
import assumption
import coherence
import hallucination
import instruction

SCORERS = {
    'instruction': instruction.score,
    'hallucination': hallucination.score,
    'assumption': assumption.score,
    'coherence': coherence.score,
    'accuracy': accuracy.score,
}


def handle(score_response, line):
    try:
        start = time.time()
        data = json.loads(line)
        if not data:
            raise ValueError("No input data")

        score, details = score_response(data)
        details['processing_time'] = round(time.time() - start, 3)
        return {'score': max(0.0, min(1.0, float(score))), 'details': details}
    except Exception as error:
        # One bad response must not stop the process
        return {'score': 0.0, 'error': str(error), 'details': {}}


def main():
    score_response = SCORERS[sys.argv[1]]
    for line in sys.stdin:
        print(json.dumps(handle(score_response, line)), flush=True)


if __name__ == '__main__':
    main()
