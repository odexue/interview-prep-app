from solution import top_error_services


def test_top_one():
    lines = [
        "t1 ERROR checkout timeout",
        "t2 ERROR search index missing",
        "t3 WARN checkout slow",
        "t4 ERROR checkout timeout",
    ]
    assert top_error_services(lines, 1) == ["checkout"]


def test_ordered_by_count():
    lines = ["t ERROR a x", "t ERROR b x", "t ERROR b x", "t ERROR c x", "t ERROR c x", "t ERROR c x"]
    assert top_error_services(lines, 3) == ["c", "b", "a"]
