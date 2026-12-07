"""The index page's source as the source-shape tests read it."""
from pathlib import Path

from dashboard.build import BOARD_SCRIPTS

_ROOT = Path(__file__).parent.parent
INDEX_TEMPLATE = _ROOT / "dashboard" / "templates" / "index.html.j2"
ASSETS_DIR = _ROOT / "dashboard" / "assets"


def index_source() -> str:
    """index.html.j2 followed by the board scripts it loads, in load order."""
    parts = [INDEX_TEMPLATE.read_text(encoding="utf-8")]
    parts += [(ASSETS_DIR / name).read_text(encoding="utf-8") for name in BOARD_SCRIPTS]
    return "\n".join(parts)
