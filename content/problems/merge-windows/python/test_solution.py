from solution import merge_windows


def test_merges_overlapping():
    assert merge_windows([(1, 3), (2, 6), (8, 10)]) == [(1, 6), (8, 10)]


def test_merges_touching():
    assert merge_windows([(60, 120), (120, 180)]) == [(60, 180)]


def test_keeps_gaps_and_sorts():
    assert merge_windows([(121, 180), (60, 120)]) == [(60, 120), (121, 180)]
