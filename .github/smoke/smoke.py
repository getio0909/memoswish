"""Test branch only: start the released and the test app at a real phone's size and print small pictures into the log."""
import base64, math, re, subprocess as sp, sys, time

NEW, OLD = "com.memoswish.app.preview", "com.memoswish.app"


def adb(*a, raw=False):
    r = sp.run(["adb", *a], capture_output=True, timeout=120)
    return r.stdout if raw else r.stdout.decode(errors="replace") + r.stderr.decode(errors="replace")


def sh(cmd):
    return adb("shell", cmd)


def shot(name):
    open("s.png", "wb").write(adb("exec-out", "screencap", "-p", raw=True))
    sp.run(["convert", "s.png", "-resize", "540x", "-quality", "70", "s.jpg"], check=True)
    data = base64.b64encode(open("s.jpg", "rb").read()).decode()
    for i in range(0, len(data), 4000):
        print(f"SHOT {name} {data[i:i + 4000]}")


def nodes():
    adb("shell", "uiautomator", "dump", "/sdcard/d.xml")
    x = adb("shell", "cat", "/sdcard/d.xml")
    out = []
    for m in re.finditer(r'<node [^>]*?text="([^"]*)"[^>]*?content-desc="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x):
        t = (m[1] or m[2]).replace("&#10;", " / ")
        if t:
            out.append((t, (int(m[3]) + int(m[5])) // 2, (int(m[4]) + int(m[6])) // 2))
    return out


def tap(*texts, wait=3):
    found = nodes()
    for text in texts:
        for t, x, y in reversed(found):
            if text in t:
                sh(f"input tap {x} {y}")
                time.sleep(wait)
                return True
    print("NOT FOUND", texts, [t for t, *_ in found])
    return False


def start(pkg, wait=10):
    sh(f"am force-stop {pkg}")
    print(sh(f"am start -W -n {pkg}/com.memoswish.app.MainActivity").split("\n")[-3:])
    time.sleep(wait)



def arc(x, y, rx, a, b, ry=None, n=10):
    ry = ry or rx
    return [(x + rx * math.cos(math.radians(a + (b - a) * i / n)), y + ry * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]


def house():
    """The word as a learner might write it, in a 0..400 by 0..115 box."""
    return [
        [(12, 5), (12, 60), (12, 112)],
        [(12, 75), *arc(35, 75, 22, -180, 0), (57, 112)],
        arc(105, 82, 30, -60, -420),
        [(165, 52), (165, 85), *arc(188, 85, 23, 180, 0, 27), (211, 52), (211, 112)],
        [*arc(262, 66, 18, -30, -250, 14), *arc(258, 96, 20, -70, 150, 16)],
        [(312, 82), (366, 82), *arc(339, 82, 27, 0, -310, 30)],
    ]


def draw(x, y, w, h):
    k = min((w - 80) / 366, (h - 200) / 115)
    ox, oy = x + (w - 366 * k) / 2, y + (h - 115 * k) / 2
    for stroke in house():
        cmd = []
        for i, (a, b) in enumerate(stroke):
            cmd.append(f"input motionevent {'DOWN' if i == 0 else 'MOVE'} {ox + a * k:.0f} {oy + b * k:.0f}")
        a, b = stroke[-1]
        cmd.append(f"input motionevent UP {ox + a * k:.0f} {oy + b * k:.0f}")
        sh(";".join(cmd))


def say(name):
    sp.Popen(["paplay", "--raw", "--format=s16le", "--rate=16000", "--channels=1", "--device=mic", f"test/engine/practice_voice/{name}.pcm"])


def show(name):
    print("TEXTS", name, [t for t, *_ in nodes()])
    shot(name)


print("INSTALL", adb("install", sys.argv[1]).strip()[-80:])
sh("svc wifi disable; svc data disable; cmd uimode night no")
sh("wm size 1080x2400; wm density 440; settings put system font_scale 0.8")
print(sh(f"cmd locale set-app-locales {NEW} --locales zh-CN"))
print("HOSTMIC", adb("emu", "avd", "hostmicon"))
print("CONFIG", [l.strip() for l in open(sys.argv[2]) if "audio" in l.lower()])
adb("logcat", "-c")
start(NEW, 14)
tap("离线", "offline", wait=6)
show("01-study")
tap("更多", "More")
show("02-more")
tap("手写这个词", wait=6)
show("04-dictation")
draw(40, 620, 1000, 1480)
show("05-written")
tap("核对", wait=8)
show("06-checked")
tap("完成", "看看结果", "下一个", wait=4)
show("07-after")
if not any("更多操作" == t for t, *_ in nodes()):
    sh("input keyevent 4")
    time.sleep(3)
tap("更多", wait=3)
tap("跟读这个词", wait=5)
show("08-speaking")
tap("开始读", "Tap and speak", wait=3)
show("09-permission")
if not tap("While using", wait=1):
    print("no permission dialog")
time.sleep(1)
say("house")
time.sleep(0.4)
print("LISTENING", sp.run("pactl list short source-outputs; pactl list short sources", shell=True, capture_output=True, text=True).stdout)
time.sleep(7)
show("10-heard")
print("SOURCES", sp.run("pactl list short sources; pactl list short source-outputs", shell=True, capture_output=True, text=True).stdout)
if tap("再读一遍", "开始读", "Say it again", wait=1):
    say("tree")
    time.sleep(6)
    show("11-other-word")
sh("input keyevent 4"); time.sleep(3)
sh("input keyevent 4"); time.sleep(3)
print("RUNNING", sh(f"pidof {NEW}").strip())
print("MEMORY", sh(f"dumpsys meminfo {NEW} | grep -E 'TOTAL|Native Heap' | head -3"))
print("EMULATOR", open("emu.log").read()[-3000:])
print("LOG", adb("logcat", "-d", "-s", "flutter:*", "AndroidRuntime:E", "DEBUG:F")[-4000:])
