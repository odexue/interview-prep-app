from solution import top_error_services


def test_hidden_ties_by_name():
    assert top_error_services(["t ERROR zeta x", "t ERROR alpha x", "t ERROR mid x"], 2) == ["alpha", "mid"]


def test_hidden_malformed_lines():
    lines = ["", "garbage", "t ERROR", "t ERROR api boom", "   "]
    assert top_error_services(lines, 5) == ["api"]


def test_hidden_k_larger_than_services():
    assert len(top_error_services(["t ERROR a x", "t ERROR b x"], 10)) == 2


def test_hidden_k_zero():
    assert top_error_services(["t ERROR a x"], 0) == []


def test_hidden_exact_level():
    lines = ["t error a x", "t ERRORS a x", "t Error a x", "t ERROR b x"]
    assert top_error_services(lines, 5) == ["b"]


def test_hidden_large():
    lines = [f"t ERROR svc{i % 100} boom" for i in range(200_000)]
    lines.append("t ERROR svc42 extra")
    assert top_error_services(lines, 1) == ["svc42"]
