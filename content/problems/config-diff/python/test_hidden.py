from solution import Change, diff


def test_hidden_removed():
    assert diff({"a": 1, "b": 2}, {"a": 1}) == [Change("b", "removed", 2, None)]


def test_hidden_whole_map_added_and_removed():
    got = diff({"old": {"x": 1, "y": 2}}, {"new": {"z": 3}})
    assert got == [Change("new", "added", None, {"z": 3}), Change("old", "removed", {"x": 1, "y": 2}, None)]


def test_hidden_map_replaced_by_scalar():
    assert diff({"tls": {"enabled": True}}, {"tls": False}) == [Change("tls", "changed", {"enabled": True}, False)]


def test_hidden_lists_whole():
    got = diff({"hosts": ["a", "b"], "same": [1, 2]}, {"hosts": ["a", "c"], "same": [1, 2]})
    assert got == [Change("hosts", "changed", ["a", "b"], ["a", "c"])]


def test_hidden_sorted_and_deep():
    old = {"z": 1, "a": {"b": {"c": 1, "d": 1}}, "m": 1}
    new = {"z": 2, "a": {"b": {"c": 2, "d": 1, "e": 1}}, "m": 2}
    assert [c.path for c in diff(old, new)] == ["a.b.c", "a.b.e", "m", "z"]


def test_hidden_identical():
    assert diff({"a": {"b": [1]}, "c": "x"}, {"a": {"b": [1]}, "c": "x"}) == []
