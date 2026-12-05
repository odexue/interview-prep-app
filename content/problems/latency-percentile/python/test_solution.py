from solution import percentile


def test_examples():
    values = [15, 20, 35, 40, 50]
    assert percentile(values, 30) == 20
    assert percentile(values, 100) == 50
    assert percentile(values, 50) == 35


def test_unsorted_input():
    assert percentile([3, 1, 2], 50) == 2
