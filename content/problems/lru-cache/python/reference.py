import threading


class _Node:
    __slots__ = ("key", "value", "prev", "next")

    def __init__(self, key: str = "", value: int = 0):
        self.key = key
        self.value = value
        self.prev: "_Node" = self
        self.next: "_Node" = self


class LRUCache:
    """Fixed-capacity least-recently-used cache. Thread-safe, O(1) get/put."""

    def __init__(self, capacity: int):
        self._capacity = capacity
        self._items: dict[str, _Node] = {}
        self._head = _Node()  # sentinel: head.next is most recent, head.prev least
        self._lock = threading.Lock()

    def _unlink(self, node: _Node) -> None:
        node.prev.next = node.next
        node.next.prev = node.prev

    def _push_front(self, node: _Node) -> None:
        node.next = self._head.next
        node.prev = self._head
        self._head.next.prev = node
        self._head.next = node

    def get(self, key: str) -> int | None:
        with self._lock:
            node = self._items.get(key)
            if node is None:
                return None
            self._unlink(node)
            self._push_front(node)
            return node.value

    def put(self, key: str, value: int) -> None:
        with self._lock:
            node = self._items.get(key)
            if node is not None:
                node.value = value
                self._unlink(node)
                self._push_front(node)
                return
            if self._capacity <= 0:
                return
            if len(self._items) >= self._capacity:
                oldest = self._head.prev
                self._unlink(oldest)
                del self._items[oldest.key]
            node = _Node(key, value)
            self._items[key] = node
            self._push_front(node)

    def __len__(self) -> int:
        with self._lock:
            return len(self._items)
