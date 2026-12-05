import pytest

from solution import CycleError, deploy_order


def test_hidden_alphabetical_ties():
    assert deploy_order({"zeta": [], "alpha": [], "mid": ["alpha"], "beta": []}) == ["alpha", "beta", "mid", "zeta"]


def test_hidden_dependency_only_services():
    assert deploy_order({"api": ["db", "cache"]}) == ["cache", "db", "api"]


def test_hidden_self_dependency():
    with pytest.raises(CycleError):
        deploy_order({"a": ["a"]})


def test_hidden_partial_cycle():
    with pytest.raises(CycleError):
        deploy_order({"ok": [], "x": ["y"], "y": ["z"], "z": ["x"], "w": ["ok"]})


def test_hidden_duplicate_deps():
    assert deploy_order({"a": ["b", "b"], "b": []}) == ["b", "a"]


def test_hidden_large_chain():
    deps = {f"s{i:05d}": [f"s{i - 1:05d}"] for i in range(1, 20_000)}
    got = deploy_order(deps)
    assert len(got) == 20_000 and got[0] == "s00000" and got[-1] == "s19999"


def test_hidden_empty():
    assert deploy_order({}) == []
