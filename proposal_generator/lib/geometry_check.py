"""Bounding-box sanity check for a generated .pptx.

Not a substitute for visual QA, but catches gross layout bugs: shapes
placed off-slide (negative coords or beyond the page), and text boxes
whose estimated wrapped-text height exceeds the box height (a rough
overflow signal, since python-pptx can't measure real glyph metrics).
"""
import sys
from pptx import Presentation
from pptx.util import Emu

EMU_PER_IN = 914400


def in_(emu):
    return emu / EMU_PER_IN


def check(path):
    prs = Presentation(path)
    page_w = in_(prs.slide_width)
    page_h = in_(prs.slide_height)
    print(f"Page: {page_w:.3f} x {page_h:.3f} in, {len(prs.slides)} slides")
    issues = 0
    for si, slide in enumerate(prs.slides, start=1):
        for shp in slide.shapes:
            if shp.left is None or shp.top is None:
                continue
            l, t = in_(shp.left), in_(shp.top)
            w = in_(shp.width) if shp.width else 0
            h = in_(shp.height) if shp.height else 0
            r, b = l + w, t + h
            tol = 0.05
            if l < -tol or t < -tol or r > page_w + tol or b > page_h + tol:
                print(
                    f"  [slide {si}] OFF-SLIDE: '{getattr(shp, 'name', '?')}' "
                    f"x={l:.2f} y={t:.2f} w={w:.2f} h={h:.2f} "
                    f"(right={r:.2f}, bottom={b:.2f}, page={page_w:.2f}x{page_h:.2f})"
                )
                issues += 1
            if shp.has_text_frame:
                text = shp.text_frame.text
                if text.strip():
                    # crude est: assume ~0.09in/char at 12pt avg, ~0.2in per line
                    approx_chars_per_line = max(1, w / 0.075)
                    explicit_lines = text.count("\n") + 1
                    wrapped_lines = sum(
                        max(1, len(line) / approx_chars_per_line)
                        for line in text.split("\n")
                    )
                    est_h = wrapped_lines * 0.22
                    if h and est_h > h * 1.6:
                        print(
                            f"  [slide {si}] POSSIBLE OVERFLOW: '{text[:40]!r}...' "
                            f"box h={h:.2f} est_text_h={est_h:.2f} (w={w:.2f})"
                        )
                        issues += 1
    print(f"\n{issues} potential issue(s) found.")
    return issues


if __name__ == "__main__":
    n = check(sys.argv[1])
    sys.exit(1 if n else 0)
