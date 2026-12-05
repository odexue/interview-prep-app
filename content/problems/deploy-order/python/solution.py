class CycleError(Exception):
    pass


def deploy_order(deps: dict[str, list[str]]) -> list[str]:
    """Order services so each comes after its dependencies (alphabetical ties)."""
    # TODO: implement
    return []
