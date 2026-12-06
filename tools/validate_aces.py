import zipfile, json, io, sys, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
C3P = r"C:\Users\Дом\NocturneCircus_Project\construct\Nocturne-Circus-Events.c3p"
z = zipfile.ZipFile(C3P)
proj = json.loads(z.read("project.c3proj").decode("utf-8"))
plug = json.load(open(r"C:\Users\Дом\AppData\Local\Temp\plug_aces.json", encoding="utf-8"))
beh = json.load(open(r"C:\Users\Дом\AppData\Local\Temp\beh_aces.json", encoding="utf-8"))

def aces_for(objclass, behavior):
    if behavior:
        if behavior not in beh:
            return None
        d = beh[behavior]
    elif objclass == "System":
        d = plug["system"]
    else:
        ot = json.loads(z.read("objectTypes/%s.json" % objclass.lower()).decode("utf-8"))
        pid = ot["plugin-id"]
        if pid not in plug:
            return None
        d = plug[pid]
    out = {}
    for sub, a in d.items():
        for sec in ("conditions", "actions"):
            for x in a.get(sec, []):
                out[(sec, x["id"])] = set(p["id"] for p in x.get("params", []))
    return out

COMMON = {
    ("conditions", "compare-x"): {"comparison", "x-co-ordinate"},
    ("conditions", "compare-y"): {"comparison", "y-co-ordinate"},
    ("conditions", "compare-instance-variable"): {"instance-variable", "comparison", "value"},
    ("conditions", "is-overlapping-another-object"): {"object"},
    ("conditions", "on-collision-with-another-object"): {"object"},
    ("actions", "set-size"): {"width", "height"},
    ("actions", "set-position"): {"x", "y"},
    ("actions", "set-x"): {"x"},
    ("actions", "set-y"): {"y"},
    ("actions", "set-visible"): {"visibility"},
    ("actions", "set-opacity"): {"opacity"},
    ("actions", "destroy"): set(),
    ("actions", "set-instvar-value"): {"instance-variable", "value"},
    ("actions", "subtract-from-instvar"): {"instance-variable", "value"},
    ("actions", "add-to-instvar"): {"instance-variable", "value"},
    ("actions", "set-animation"): {"animation", "from"},
    ("actions", "set-animation-frame"): {"frame-number"},
    ("actions", "set-text"): {"text"},
    ("actions", "callFunction"): None,
}

errors = []
def check(kind, obj, behavior, o, where):
    i = o.get("id")
    if not i:
        return
    params = set((o.get("parameters") or {}).keys())
    allowed = aces_for(obj, behavior)
    if allowed is None:
        errors.append("unknown behavior/plugin for %s %s (%s)" % (obj, behavior, where)); return
    key = (kind, i)
    if key in allowed:
        extra = params - allowed[key]
        if extra:
            errors.append("%s %s: extra params %s (allowed %s) at %s" % (kind, i, extra, allowed[key], where))
        return
    if key in COMMON and COMMON[key] is not None:
        extra = params - COMMON[key]
        if extra:
            errors.append("%s %s: extra params %s at %s" % (kind, i, extra, where))
        return
    if key in COMMON:
        return
    errors.append("UNKNOWN %s %s (%s, behavior=%s) at %s" % (kind, i, obj, behavior, where))

sheet = json.loads(z.read("eventSheets/Game.json").decode("utf-8"))
def walk(ev, path):
    for c in ev.get("conditions", []) or []:
        check("conditions", c.get("objectClass"), c.get("behaviorType"), c, path + "/c")
    for a in ev.get("actions", []) or []:
        if "callFunction" in a:
            continue
        check("actions", a.get("objectClass"), a.get("behaviorType"), a, path + "/a")
    for n, ch in enumerate(ev.get("children", []) or []):
        walk(ch, path + "/" + str(n))
for n, ev in enumerate(sheet["events"]):
    walk(ev, str(n))

print("errors", len(errors))
for e in errors[:40]:
    print("  ", e)
