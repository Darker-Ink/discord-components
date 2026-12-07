---
'@discord-mana/messages': patch
---

Stop the profile's custom status bubble from clipping its text. It measured its text while the profile modal was still scaling in, so the bubble was cut to a scaled-down height; it now waits for the modal to finish opening, measures layout heights that transforms don't change, and measures again when the text rewraps (fonts or emoji images that load late). The bubble also animates its height like the client's.
