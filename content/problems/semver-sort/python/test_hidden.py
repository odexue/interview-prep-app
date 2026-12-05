import pytest

from solution import sort_versions


def test_hidden_numeric_before_alpha():
    got = sort_versions(["1.0.0-alpha.beta", "1.0.0-alpha.1", "1.0.0-1", "1.0.0-alpha"])
    assert got == ["1.0.0-1", "1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-alpha.beta"]


def test_hidden_build_ignored_stable():
    got = sort_versions(["1.0.0+build.2", "v1.0.0", "1.0.0+build.1", "0.1.0"])
    assert got == ["0.1.0", "1.0.0+build.2", "v1.0.0", "1.0.0+build.1"]


def test_hidden_large_numbers():
    got = sort_versions(["1.0.0-rc.10", "1.0.0-rc.9", "10.0.0", "9.99.999"])
    assert got == ["1.0.0-rc.9", "1.0.0-rc.10", "9.99.999", "10.0.0"]


@pytest.mark.parametrize(
    "bad", ["1.0", "01.0.0", "1.0.0-", "1.0.0-alpha..1", "1.0.0-01", "1.0.0+", "a.b.c", "1.0.0 ", "", "vv1.0.0"]
)
def test_hidden_invalid(bad):
    with pytest.raises(ValueError):
        sort_versions(["1.0.0", bad])


def test_hidden_valid_edge_cases():
    sort_versions(["0.0.0", "1.0.0-0.3.7", "1.0.0-x.7.z.92", "1.0.0-x-y-z.--", "1.0.0-alpha+001"])
