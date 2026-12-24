#!/usr/bin/env python3
"""Drive the game in a private headless Chrome and take pictures. Standard library only.

  python3 tools/play.py [--size 1280x720] [--url 'dev.html?x'] step step step ...

Steps, run in order:
  wait:2            seconds (real time)
  js:EXPR           evaluate (promises are awaited), print the result
  file:PATH         evaluate a file
  shot:NAME         save shots/NAME.png, print the path
  down:KeyW up:KeyW tap:KeyE        keyboard, by KeyboardEvent.code
  click:X,Y         mouse click in css pixels
  until:EXPR        wait (max 40s) until the expression is truthy
Console errors and uncaught exceptions are printed as they happen. Exit code 1 if there were any.
"""
import base64, json, os, re, shutil, socket, struct, subprocess, sys, tempfile, time, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

class WS:
    def __init__(s, host, port, path):
        s.k = socket.create_connection((host, port)); s.k.settimeout(170); s.buf = b""
        key = base64.b64encode(os.urandom(16)).decode()
        s.k.sendall(f"GET {path} HTTP/1.1\r\nHost: {host}:{port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n".encode())
        while b"\r\n\r\n" not in s.buf: s.buf += s.k.recv(4096)
        s.buf = s.buf.split(b"\r\n\r\n", 1)[1]
    def _n(s, n):
        while len(s.buf) < n:
            d = s.k.recv(1 << 20)
            if not d: raise EOFError
            s.buf += d
        r, s.buf = s.buf[:n], s.buf[n:]; return r
    def send(s, t):
        b = t.encode(); m = os.urandom(4); n = len(b)
        h = b"\x81" + (bytes([0x80 | n]) if n < 126 else b"\xfe" + struct.pack(">H", n) if n < 65536 else b"\xff" + struct.pack(">Q", n))
        s.k.sendall(h + m + bytes(c ^ m[i & 3] for i, c in enumerate(b)))
    def recv(s):
        out = b""
        while True:
            a, b = s._n(2); n = b & 127
            if n == 126: n = struct.unpack(">H", s._n(2))[0]
            elif n == 127: n = struct.unpack(">Q", s._n(8))[0]
            d = s._n(n); op = a & 15
            if op == 8: raise EOFError
            if op in (0, 1, 2):
                out += d
                if a & 128: return out.decode()

def main():
    a = sys.argv[1:]; size, url = "1280x720", "dev.html"
    while a and a[0].startswith("--"):
        o = a.pop(0); v = a.pop(0)
        if o == "--size": size = v
        elif o == "--url": url = v
    w, h = map(int, size.split("x"))
    if "://" not in url:
        f, _, q = url.partition("?"); url = (ROOT / f).as_uri() + ("?" + q if q else "")
    prof = tempfile.mkdtemp(prefix="blue-"); bad = 0
    p = subprocess.Popen([CHROME, "--headless=new", f"--user-data-dir={prof}", "--remote-debugging-port=0", "--no-first-run", "--disable-extensions",
        "--use-angle=metal", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--allow-file-access-from-files", "--hide-scrollbars", f"--window-size={w},{h}", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        pf = pathlib.Path(prof) / "DevToolsActivePort"
        for _ in range(200):
            if pf.exists() and pf.read_text().count("\n"): break
            time.sleep(.05)
        port, path = pf.read_text().split("\n")[:2]
        ws = WS("127.0.0.1", int(port), path); ids = [0]; sess = [None]
        def note(m):
            nonlocal bad
            e = m.get("method"); q = m.get("params", {})
            if e == "Runtime.exceptionThrown":
                d = q["exceptionDetails"]; bad += 1
                print("!! EXCEPTION", d.get("exception", {}).get("description") or d.get("text"), d.get("url", ""), d.get("lineNumber"))
            elif e == "Runtime.consoleAPICalled" and q["type"] in ("error", "warning", "assert"):
                bad += q["type"] != "warning"
                print("!!", q["type"], " ".join(str(x.get("value", x.get("description", ""))) for x in q["args"])[:1500])
        def cmd(m, **kw):
            ids[0] += 1; i = ids[0]; d = {"id": i, "method": m, "params": kw}
            if sess[0]: d["sessionId"] = sess[0]
            ws.send(json.dumps(d))
            while True:
                r = json.loads(ws.recv())
                if r.get("id") == i:
                    if "error" in r: print("!! devtools", m, r["error"].get("message")); return {}
                    return r["result"]
                note(r)
        t = cmd("Target.createTarget", url="about:blank")["targetId"]
        sess[0] = cmd("Target.attachToTarget", targetId=t, flatten=True)["sessionId"]
        for d in ("Runtime", "Page"): cmd(d + ".enable")
        cmd("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=w < 600)
        if w < 600: cmd("Emulation.setTouchEmulationEnabled", enabled=True)
        cmd("Page.navigate", url=url)
        def ev(x):
            r = cmd("Runtime.evaluate", expression=x, awaitPromise=True, returnByValue=True, userGesture=True)
            if "exceptionDetails" in r: return "!! " + str(r["exceptionDetails"].get("exception", {}).get("description"))
            return r.get("result", {}).get("value")
        def key(kind, c):
            k = {"Space": " ", "Enter": "Enter", "Escape": "Escape", "Tab": "Tab", "ShiftLeft": "Shift"}.get(c) or (c[3:].lower() if c.startswith("Key") else c[5:] if c.startswith("Digit") else c)
            vk = {"Space": 32, "Enter": 13, "Escape": 27, "Tab": 9, "ShiftLeft": 16, "ArrowLeft": 37, "ArrowUp": 38, "ArrowRight": 39, "ArrowDown": 40}.get(c) or ord(k[0].upper())
            cmd("Input.dispatchKeyEvent", type=kind, code=c, key=k, windowsVirtualKeyCode=vk)
        def rest(s):
            end = time.time() + s
            while time.time() < end: cmd("Runtime.evaluate", expression="0"); time.sleep(min(.1, max(0, end - time.time())))
        for st in a:
            op, _, v = st.partition(":")
            if op == "wait": rest(float(v))
            elif op == "js":
                r = ev(v); print(r if isinstance(r, str) else json.dumps(r))
            elif op == "file":
                r = ev((ROOT / v).read_text()); print(r if isinstance(r, str) else json.dumps(r))
            elif op == "until":
                end = time.time() + 40; r = None
                while time.time() < end:
                    r = ev(v)
                    if r and not str(r).startswith("!!"): break
                    rest(.15)
                else: print("!! never became true:", v, r); bad += 1
            elif op == "shot":
                d = cmd("Page.captureScreenshot", format="png").get("data")
                if d:
                    f = ROOT / "shots" / (v + ".png"); f.parent.mkdir(exist_ok=True); f.write_bytes(base64.b64decode(d)); print(f)
            elif op == "down": key("keyDown", v)
            elif op == "up": key("keyUp", v)
            elif op == "tap": key("keyDown", v); rest(.06); key("keyUp", v)
            elif op == "click":
                x, y = map(float, v.split(","))
                for k in ("mouseMoved", "mousePressed", "mouseReleased"): cmd("Input.dispatchMouseEvent", type=k, x=x, y=y, button="none" if k == "mouseMoved" else "left", clickCount=0 if k == "mouseMoved" else 1)
            else: print("?? unknown step", st)
        rest(.05)
    finally:
        p.terminate()
        try: p.wait(5)
        except Exception: p.kill()
        shutil.rmtree(prof, ignore_errors=True)
    sys.exit(1 if bad else 0)
main()
