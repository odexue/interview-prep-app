from solution import sort_versions


def test_example():
    given = ["1.0.0", "1.0.0-rc.1", "1.0.0-alpha", "0.9.12", "1.0.0-alpha.1", "1.0.0-beta.11", "1.0.0-beta.2"]
    assert sort_versions(given) == [
        "0.9.12", "1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0",
    ]


def test_numeric_core_comparison():
    assert sort_versions(["1.10.0", "1.2.0", "1.9.9"]) == ["1.2.0", "1.9.9", "1.10.0"]
