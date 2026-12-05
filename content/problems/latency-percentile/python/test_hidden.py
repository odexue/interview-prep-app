import pytest

from solution import percentile


def test_hidden_empty():
    with pytest.raises(ValueError):
        percentile([], 50)


@pytest.mark.parametrize("p", [0, -1, 100.5, 1000])
def test_hidden_invalid_p(p):
    with pytest.raises(ValueError):
        percentile([1, 2, 3], p)


def test_hidden_single_value():
    for p in (0.1, 50, 100):
        assert percentile([42], p) == 42


def test_hidden_no_mutation():
    values = [5, 1, 4]
    percentile(values, 50)
    assert values == [5, 1, 4]


def test_hidden_rank_boundaries():
    values = list(range(1, 101))
    for p, want in {99: 99, 99.5: 100, 1: 1, 0.5: 1, 95: 95}.items():
        assert percentile(values, p) == want
