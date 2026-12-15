# Fastest Top-10 Word Frequency Sprint in Node

Top-10 word frequency in one pass over the raw bytes: an open-addressing hash table in typed arrays keyed by (start, length) into the input buffer, a rolling FNV hash while scanning, quickselect to find the tenth-place count without sorting every distinct word, and no string allocation until the final ten words. Ties break lexicographically by byte comparison. All four kit examples pass; a 3.8 MB / 600k-word local benchmark runs in about 0.32 s including Node startup.

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/viseweb3/wordfreq-makefun-20261215/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/viseweb3/wordfreq-makefun-20261215/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

## Run

```bash
node main.ts
```

Reads `/input/<id>.in` and writes `/output/<id>.out`, one `<word> <count>` line per word, count descending then word ascending. Standard library only.
