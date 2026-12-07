import base64, os, re, sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(BASE, "sources")

html = open(os.path.join(SRC, "index.html"), encoding="utf-8").read()
css = open(os.path.join(SRC, "style.css"), encoding="utf-8").read()
js = open(os.path.join(SRC, "game.js"), encoding="utf-8").read()

for name in sorted(os.listdir(SRC)):
    if not name.endswith(".png"):
        continue
    raw = open(os.path.join(SRC, name), "rb").read()
    uri = "data:image/png;base64," + base64.b64encode(raw).decode("ascii")
    js = js.replace("'%s'" % name, "'%s'" % uri)

html = html.replace('<link rel="stylesheet" href="style.css">', "<style>\n%s\n</style>" % css)
html = html.replace('<script src="game.js"></script>', "<script>\n%s\n</script>" % js)

out = os.path.join(BASE, "index.html")
open(out, "w", encoding="utf-8", newline="\n").write(html)
print("single-file:", out, os.path.getsize(out), "bytes")
