import pytest

from solution import CycleError, deploy_order


def test_example():
    deps = {"checkout": ["payments", "inventory"], "payments": ["auth"], "inventory": []}
    assert deploy_order(deps) == ["auth", "inventory", "payments", "checkout"]


def test_cycle():
    with pytest.raises(CycleError):
        deploy_order({"a": ["b"], "b": ["a"]})
