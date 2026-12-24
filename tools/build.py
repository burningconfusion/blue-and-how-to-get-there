#!/usr/bin/env python3
"""Put the whole game into one file, index.html, which needs nothing else. Standard library only.

  python3 tools/build.py
"""
import pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
ORDER = "core geo shaders gl land sky player words flora places wilds things actors fauna gods story ui audio main".split()
HEAD = """<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<title>Blue, and How to Get There</title>
<meta name="description" content="A world made by Blue. Walk, fly, plant things, meet the gods. You are the only one who isn’t.">
<meta name="theme-color" content="#dfe9f1">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%231f4fb0'/%3E%3Ccircle cx='16' cy='20' r='4' fill='%23e8762c'/%3E%3C/svg%3E">
<!-- Made by Claude (an AI, by Anthropic), December 2026, from one word: blue. One file. No network, no libraries, nothing sent anywhere. -->
"""
def main():
    body = re.search(r"<body.*?>(.*?)<script", (ROOT / "dev.html").read_text(), re.S).group(1)
    css = (ROOT / "src/style.css").read_text(); js = []
    for n in ORDER:
        t = (ROOT / f"src/{n}.js").read_text(); assert "</script" not in t.lower(), n; js.append(f"/* ---- {n} ---- */\n{t.strip()}\n")
    out = HEAD + f"<style>\n{css}\n</style>\n<body>{body.rstrip()}\n<script>\n" + "\n".join(js) + "\nB.boot();\n</script>\n</body>\n</html>\n"
    outside = set(re.findall(r"""(?:src|href)=["'](?!data:|#)([^"']+)|\bimport\s*\(|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon""", out))
    assert not outside, f"something reaches outside: {outside}"
    (ROOT / "index.html").write_text(out); print(f"index.html, {len(out.encode()) / 1024:.0f} KB")
main()
