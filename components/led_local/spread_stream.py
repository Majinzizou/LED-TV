"""Before compiling: send the state of the box one entity per loop.

When a page opens, ESPHome queues every state the socket cannot take, then builds them all in a single pass once it
can. On this chip that holds the picture back for about 0.1 s.
"""

from pathlib import Path

Import("env")  # noqa: F821  (given by PlatformIO)

EDITS = [
    (
        "      deferred_queue_.erase(deferred_queue_.begin());\n    } else {",
        "      deferred_queue_.erase(deferred_queue_.begin());\n      return;  // led_local: one per pass\n    } else {",
    ),
    (
        "  this->entities_iterator_.try_advance(1);",
        "  if (this->deferred_queue_.empty())  // led_local: never pile them up\n    this->entities_iterator_.try_advance(1);",
    ),
]
source = Path(env.subst("$PROJECT_SRC_DIR")) / "esphome/components/web_server/event_source.cpp"  # noqa: F821
text = source.read_text() if source.exists() else ""
if "led_local: one per pass" not in text:
    if all(text.count(old) == 1 for old, _ in EDITS):
        for old, new in EDITS:
            text = text.replace(old, new)
        source.write_text(text)
        print("led_local: page states spread over several loops")
    else:
        print("led_local: WARNING, this ESPHome version changed: opening the page may hold the LEDs for 0.1 s")
