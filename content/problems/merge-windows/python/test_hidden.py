import random

from solution import merge_windows


def test_hidden_empty():
    assert merge_windows([]) == []


def test_hidden_contained():
    assert merge_windows([(1, 10), (2, 3), (4, 5), (9, 12)]) == [(1, 12)]


def test_hidden_does_not_mutate_input():
    windows = [(5, 7), (1, 5)]
    merge_windows(windows)
    assert windows == [(5, 7), (1, 5)]


def test_hidden_large_random():
    rng = random.Random(7)
    windows = []
    for _ in range(50_000):
        s = rng.randrange(20_000)
        windows.append((s, min(20_000, s + rng.randrange(3))))
    got = merge_windows(windows)
    for (_, prev_end), (start, _) in zip(got, got[1:]):
        assert start > prev_end, "adjacent output windows should have been merged"
    covered = set()
    for s, e in got:
        covered.update(range(s, e + 1))
    for s, e in windows:
        assert s in covered and e in covered
