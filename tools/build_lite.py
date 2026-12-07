import os, json, shutil, random, zipfile, io, sys
from PIL import Image, ImageDraw

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(BASE, "build", "lite")
SRC = os.path.join(BASE, "sources")
C3P = os.path.join(BASE, "construct", "Nocturne-Circus-Lite.c3p")

shutil.rmtree(OUT, ignore_errors=True)
for d in ("images", "objectTypes", "layouts", "eventSheets", "icons"):
    os.makedirs(os.path.join(OUT, d), exist_ok=True)

_sids = set()
def sid():
    while True:
        v = random.randint(100000000000000, 899999999999999)
        if v not in _sids:
            _sids.add(v)
            return v

def write_json(rel, obj):
    with open(os.path.join(OUT, rel), "w", encoding="utf-8", newline="\n") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")

def copy_img(src, name):
    im = Image.open(src).convert("RGBA")
    im.save(os.path.join(OUT, "images", name))
    return im.size

# ---- images ----
bg = copy_img(os.path.join(SRC, "circus-bg.png"), "background-default-000.png")
cage = copy_img(os.path.join(SRC, "obstacle-cage.png"), "cage-default-000.png")
crates = copy_img(os.path.join(SRC, "obstacle-crates.png"), "crates-default-000.png")
clown_anims = {"Walk_Right": 1, "Walk_Left": 1, "Walk_Down": 1, "Walk_Up": 1}
for ai, anim in enumerate(clown_anims):
    im = Image.open(os.path.join(SRC, "clown-sprite.png")).convert("RGBA")
    im.putpixel((0, 0), (ai * 13 + 1, ai * 7 + 3, ai * 5 + 5, 1))
    im.save(os.path.join(OUT, "images", "clown-%s-000.png" % anim.lower()))
melee = ["melee-01-gearbrawler.png", "melee-02-pipewrench-automaton.png", "melee-03-spring-hammer-toy.png"]
for i, fn in enumerate(melee):
    copy_img(os.path.join(SRC, fn), "enemy-variants-%03d.png" % i)
Image.new("RGBA", (27, 42), (0, 0, 0, 0)).save(os.path.join(OUT, "images", "player_base-default-000.png"))

def gear_img():
    s = 4
    im = Image.new("RGBA", (32 * s, 32 * s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cx = cy = 16 * s
    gold, dark = (214, 164, 78, 255), (120, 78, 36, 255)
    import math
    for k in range(8):
        a = math.pi * 2 * k / 8
        x, y = cx + math.cos(a) * 12.5 * s, cy + math.sin(a) * 12.5 * s
        d.rectangle([x - 3.2 * s, y - 3.2 * s, x + 3.2 * s, y + 3.2 * s], fill=gold)
    d.ellipse([cx - 11 * s, cy - 11 * s, cx + 11 * s, cy + 11 * s], fill=gold, outline=dark, width=s)
    d.ellipse([cx - 4.5 * s, cy - 4.5 * s, cx + 4.5 * s, cy + 4.5 * s], fill=(20, 16, 30, 255), outline=dark, width=s)
    return im.resize((32, 32), Image.LANCZOS)
gear_img().save(os.path.join(OUT, "images", "gear-default-000.png"))

def ground_img():
    im = Image.new("RGBA", (64, 64), (26, 21, 40, 255)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 63, 5], fill=(58, 47, 82, 255))
    d.rectangle([0, 0, 63, 1], fill=(96, 80, 128, 255))
    for x in range(0, 64, 16):
        d.line([x, 6, x, 63], fill=(20, 16, 32, 255))
    d.line([0, 32, 63, 32], fill=(20, 16, 32, 255))
    return im
ground_img().save(os.path.join(OUT, "images", "ground.png"))

for fn in os.listdir(os.path.join(BASE, "assets", "icons")):
    shutil.copy2(os.path.join(BASE, "assets", "icons", fn), os.path.join(OUT, "icons", fn))

# ---- helpers ----
def frame(w, h, ox, oy, iid, coll=True):
    return {"width": w, "height": h, "originX": ox, "originY": oy, "originalSource": "",
            "exportFormat": "png", "exportQuality": 0.8, "imageSpriteId": iid,
            "useCollisionPoly": coll, "duration": 1}

def anim(name, frames, loop=False, speed=5):
    return {"frames": frames, "sid": sid(), "name": name, "isLooping": loop,
            "isPingPong": False, "repeatCount": 1, "repeatTo": 0, "speed": speed}

def sprite(name, anims, behaviors=(), instvars=()):
    return {"name": name, "plugin-id": "Sprite", "sid": sid(), "isGlobal": False,
            "instanceVariables": list(instvars),
            "behaviorTypes": [{"behaviorId": b, "name": n, "sid": sid()} for b, n in behaviors],
            "effectTypes": [], "animations": {"items": anims, "subfolders": []}}

def tiled(name, w, h, behaviors=()):
    return {"name": name, "plugin-id": "TiledBg", "sid": sid(), "isGlobal": False,
            "instanceVariables": [],
            "behaviorTypes": [{"behaviorId": b, "name": n, "sid": sid()} for b, n in behaviors],
            "effectTypes": [],
            "image": {"width": w, "height": h, "originX": 0, "originY": 0, "originalSource": "",
                      "exportFormat": "png", "exportQuality": 0.8, "imageSpriteId": 964,
                      "useCollisionPoly": True}}

def text(name):
    return {"name": name, "plugin-id": "Text", "sid": sid(), "isGlobal": False,
            "instanceVariables": [], "behaviorTypes": [], "effectTypes": []}

objects = {}
objects["Background"] = sprite("Background", [anim("Default", [frame(bg[0], bg[1], 0, 0, 1)])])
objects["Ground"] = tiled("Ground", 64, 64, [("solid", "Solid")])
objects["Cage"] = sprite("Cage", [anim("Default", [frame(cage[0], cage[1], 0.5, 1, 10)])], [("solid", "Solid")])
objects["Crates"] = sprite("Crates", [anim("Default", [frame(crates[0], crates[1], 0.5, 1, 11)])], [("solid", "Solid")])
objects["Player_Base"] = sprite("Player_Base", [anim("Default", [frame(27, 42, 0.5, 1, 20)])],
                                [("Platform", "Platform")], [
                                    {"name": "hp", "type": "number", "desc": "Сердца", "sid": sid()},
                                    {"name": "gears", "type": "number", "desc": "Шестерёнки", "sid": sid()},
                                ])
objects["Clown"] = sprite("Clown", [
    anim("Walk_Right", [frame(1086, 1448, 0.5, 1, 100)]),
    anim("Walk_Left", [frame(1086, 1448, 0.5, 1, 101)]),
    anim("Walk_Down", [frame(1086, 1448, 0.5, 1, 102)]),
    anim("Walk_Up", [frame(1086, 1448, 0.5, 1, 103)]),
])
objects["Gear"] = sprite("Gear", [anim("Default", [frame(32, 32, 0.5, 0.5, 30)], loop=True, speed=8)])
objects["Enemy"] = sprite("Enemy", [anim("Variants", [frame(1086, 1448, 0.5, 1, 200 + i) for i in range(3)])],
                          [("Sin", "Sine")], [{"name": "hp", "type": "number", "desc": "HP", "sid": sid()}])
for tn in ("HUD_Gears", "HUD_HP", "HUD_Hint", "Win_Text"):
    objects[tn] = text(tn)
objects["Keyboard"] = {"name": "Keyboard", "plugin-id": "Keyboard", "sid": sid(),
                       "singleglobal-inst": {"type": "Keyboard", "properties": {}, "uid": 9000}}
for name, obj in objects.items():
    write_json(os.path.join("objectTypes", name.lower() + ".json"), obj)

_uid = [0]
def next_uid():
    _uid[0] += 1
    return _uid[0]

SPRITE_PROPS = {"initially-visible": True, "initial-animation": "Default", "initial-frame": 0,
                "enable-collisions": True, "live-preview": False}
TILED_PROPS = {"initially-visible": True, "origin": "top-left", "image-offset-x": 0, "image-offset-y": 0,
               "image-scale-x": 1, "image-scale-y": 1, "image-angle": 0}

def text_props(text, size=18, align="left", visible=True, bold=False):
    return {"text": text, "enable-bbcode": False, "font": "Arial", "size": size, "line-height": 0,
            "bold": bold, "italic": False, "color": [1, 0.86, 0.62, 1],
            "horizontal-alignment": align, "vertical-alignment": "top", "wrapping": "word",
            "initially-visible": visible, "origin": "top-left"}

def inst(objtype, x, y, w, h, ox=0.5, oy=1, props=None, behaviors=None, anim_name=None):
    if props is None:
        props = dict(SPRITE_PROPS)
        props["initial-animation"] = anim_name or "Default"
    return {"type": objtype, "properties": props, "uid": next_uid(), "instanceVariables": {},
            "behaviors": behaviors or {},
            "world": {"x": x, "y": y, "width": w, "height": h, "originX": ox, "originY": oy,
                      "color": [1, 1, 1, 1], "angle": 0, "zElevation": 0}}

def solid_b():
    return {"Solid": {"properties": {"enabled": True, "tags": ""}}}

def platform_b():
    return {"Platform": {"properties": {"max-speed": 300, "acceleration": 1500, "deceleration": 1500,
                                        "jump-strength": 760, "gravity": 1500, "max-fall-speed": 1000,
                                        "double-jump": True, "jump-sustain": 0, "default-controls": False,
                                        "enabled": True}}}

def sine_b():
    return {"Sine": {"properties": {"movement": "horizontal", "wave": "sine", "period": 3,
                                    "period-random": 0, "period-offset": 0, "period-offset-random": 0,
                                    "magnitude": 55, "magnitude-random": 0, "enabled": True,
                                    "live-preview": False}}}

def text_inst(name, txt, x, y, w=400, h=30, size=18, align="left", visible=True):
    return inst(name, x, y, w, h, 0, 0, props=text_props(txt, size, align, visible), behaviors={})

def layer(name, instances, parallax=1.0):
    return {"name": name, "overriden": 0, "instances": instances, "sid": sid(), "effectTypes": [],
            "isInitiallyVisible": True, "color": [1, 1, 1, 1],
            "backgroundColor": [0.02, 0.01, 0.06, 1], "isTransparent": True,
            "parallaxX": parallax, "parallaxY": parallax, "scaleRate": 1,
            "forceOwnTexture": False, "useRenderCells": False, "blendMode": "normal",
            "global": False, "zElevation": 0}

game = [
    inst("Ground", 0, 600, 1280, 120, 0, 0, props=dict(TILED_PROPS), behaviors=solid_b()),
    inst("Cage", 420, 600, 220, 152, 0.5, 1, behaviors=solid_b()),
    inst("Cage", 980, 600, 220, 152, 0.5, 1, behaviors=solid_b()),
    inst("Crates", 700, 600, 110, 76, 0.5, 1, behaviors=solid_b()),
    inst("Gear", 200, 556, 32, 32, 0.5, 0.5),
    inst("Gear", 560, 556, 32, 32, 0.5, 0.5),
    inst("Gear", 640, 556, 32, 32, 0.5, 0.5),
    inst("Gear", 820, 556, 32, 32, 0.5, 0.5),
    inst("Gear", 1160, 480, 32, 32, 0.5, 0.5),
    inst("Gear", 1230, 556, 32, 32, 0.5, 0.5),
    inst("Enemy", 620, 600, 98, 130, 0.5, 1, behaviors=sine_b(), anim_name="Variants"),
    inst("Enemy", 900, 600, 98, 130, 0.5, 1, behaviors=sine_b(), anim_name="Variants"),
    inst("Player_Base", 90, 600, 27, 42, 0.5, 1, behaviors=platform_b()),
    inst("Clown", 90, 600, 118, 158, 0.5, 1, anim_name="Walk_Down"),
    inst("Background", 0, 0, 1280, 720, 0, 0),
]
# put background first so it draws under everything
game.insert(0, game.pop())
ui = [
    text_inst("HUD_Gears", "ШЕСТЕРЁНКИ: 0 / 5", 20, 14, 380, 26),
    text_inst("HUD_HP", "♥♥♥", 20, 42, 200, 26),
    text_inst("HUD_Hint", "A / D — идти · ПРОБЕЛ — прыжок · J — удар", 20, 70, 620, 22, 13),
    text_inst("Win_Text", "ПАРК ПРОСНУЛСЯ", 300, 300, 680, 80, 44, "center", visible=False),
]
layout = {"name": "Level 1", "layers": [layer("Scene", game), layer("UI", ui, 0)],
          "sid": sid(), "nonworld-instances": [], "effectTypes": [], "width": 1280, "height": 720,
          "unboundedScrolling": False, "eventSheet": "Game"}
write_json(os.path.join("layouts", "Level 1.json"), layout)

# ---- events ----
def c(i, obj="System", params=None, behavior=None, inverted=False):
    d = {"id": i, "objectClass": obj, "sid": sid()}
    if behavior:
        d["behaviorType"] = behavior
    if params:
        d["parameters"] = params
    if inverted:
        d["isInverted"] = True
    return d

def a(i, obj="System", params=None, behavior=None):
    d = {"id": i, "objectClass": obj, "sid": sid()}
    if behavior:
        d["behaviorType"] = behavior
    if params:
        d["parameters"] = params
    return d

def block(conds, acts, children=None, is_or=False):
    d = {"eventType": "block", "conditions": conds, "actions": acts, "sid": sid()}
    if children:
        d["children"] = children
    if is_or:
        d["isOrBlock"] = True
    return d

def comment(t):
    return {"eventType": "comment", "text": t}

def group(title, desc, children):
    return {"eventType": "group", "disabled": False, "title": title, "description": desc,
            "isActiveOnStart": True, "children": children, "sid": sid()}

def key_down(k):
    return c("key-is-down", "Keyboard", {"key": k})

def key_pressed(k):
    return c("on-key-pressed", "Keyboard", {"key": k})

def sim(control):
    return a("simulate-control", "Player_Base", {"control": control}, behavior="Platform")

def setinst(obj, var, val):
    return a("set-instvar-value", obj, {"instance-variable": var, "value": val})

events = []
events.append(group("Старт", "Инициализация уровня.", [
    block([c("on-start-of-layout")], [
        setinst("Player_Base", "hp", "3"),
        setinst("Player_Base", "gears", "0"),
        a("set-size", "Player_Base", {"width": "27", "height": "42"}),
        a("set-size", "Clown", {"width": "118", "height": "158"}),
        a("set-max-speed", "Player_Base", {"max-speed": "300"}, behavior="Platform"),
        a("set-jump-strength", "Player_Base", {"jump-strength": "760"}, behavior="Platform"),
        a("set-double-jump", "Player_Base", {"state": "enabled"}, behavior="Platform"),
        a("set-text", "HUD_Gears", {"text": '"ШЕСТЕРЁНКИ: 0 / 5"'}),
        a("set-text", "HUD_HP", {"text": '"♥♥♥"'}),
    ]),
]))

events.append(group("Управление", "Движение и прыжок.", [
    block([key_down(37), key_down(65)], [sim("left"), a("set-animation", "Clown", {"animation": '"Walk_Left"', "from": "current-frame"})], is_or=True),
    block([key_down(39), key_down(68)], [sim("right"), a("set-animation", "Clown", {"animation": '"Walk_Right"', "from": "current-frame"})], is_or=True),
    block([key_pressed(32), key_pressed(38), key_pressed(87)], [sim("jump")], is_or=True),
    block([c("on-jump", "Player_Base", behavior="Platform")], [a("set-animation", "Clown", {"animation": '"Walk_Up"', "from": "beginning"})]),
    block([c("on-landed", "Player_Base", behavior="Platform")], [a("set-animation", "Clown", {"animation": '"Walk_Down"', "from": "beginning"})]),
    block([c("every-tick")], [a("set-position", "Clown", {"x": "Player_Base.X", "y": "Player_Base.Y"})]),
]))

events.append(group("Шестерёнки", "Сбор и счётчик.", [
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Gear"})], [
        a("destroy", "Gear"),
        setinst("Player_Base", "gears", "Player_Base.gears + 1"),
        a("set-text", "HUD_Gears", {"text": '"ШЕСТЕРЁНКИ: " & Player_Base.gears & " / 5"'}),
    ]),
]))

events.append(group("Бой и урон", "Враг отнимает сердце, J убивает врага вблизи.", [
    block([key_pressed(74), c("compare-two-values", "System", {
        "first-value": "distance(Player_Base.X, Player_Base.Y, Enemy.X, Enemy.Y)",
        "comparison": 2, "second-value": "90"})], [a("destroy", "Enemy")]),
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Enemy"})], [
        setinst("Player_Base", "hp", "Player_Base.hp - 1"),
        a("set-text", "HUD_HP", {"text": 'left("♥♥♥", max(Player_Base.hp, 0))'}),
        a("set-position", "Player_Base", {"x": "90", "y": "600"}),
    ], children=[
        block([c("compare-instance-variable", "Player_Base", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [a("restart-layout")]),
    ]),
    block([c("compare-y", "Player_Base", {"comparison": 4, "y-co-ordinate": "LayoutHeight + 80"})], [a("restart-layout")]),
]))

events.append(group("Финиш", "5 шестерёнок и правый край.", [
    block([c("compare-x", "Player_Base", {"comparison": 4, "x-co-ordinate": "1150"}),
           c("compare-instance-variable", "Player_Base", {"instance-variable": "gears", "comparison": 5, "value": "5"})], [
        a("set-visible", "Win_Text", {"visibility": "visible"}),
    ]),
]))

sheet = {"name": "Game", "events": events, "sid": sid()}
write_json(os.path.join("eventSheets", "Game.json"), sheet)

icons = []
for fn in ("icon-16.png", "icon-32.png", "icon-114.png", "icon-128.png", "icon-256.png", "loading-logo.png"):
    icons.append({"name": fn, "type": "image/png", "sid": sid()})

used = [("plugin", "Sprite", "Sprite"), ("plugin", "TiledBg", "Tiled Background"),
        ("plugin", "Text", "Text"), ("plugin", "Keyboard", "Keyboard"),
        ("behavior", "Platform", "Platform"), ("behavior", "solid", "Solid"), ("behavior", "Sin", "Sine")]
project = {
    "projectFormatVersion": 1, "savedWithRelease": 18400, "name": "Nocturne Circus Lite",
    "runtime": "c3", "useWorker": False, "bundleAddons": False,
    "usedAddons": [{"type": t, "id": i, "name": n, "author": "Scirra", "version": "r184", "bundled": False} for t, i, n in used],
    "uniqueId": "nclite1840abc",
    "objectTypes": {"items": list(objects.keys()), "subfolders": []},
    "autosaveData": None, "containers": [], "families": {"items": [], "subfolders": []},
    "layouts": {"items": ["Level 1"], "subfolders": []},
    "eventSheets": {"items": ["Game"], "subfolders": []},
    "rootFileFolders": {"script": {"items": [], "subfolders": []}, "sound": {"items": [], "subfolders": []},
                        "music": {"items": [], "subfolders": []}, "video": {"items": [], "subfolders": []},
                        "font": {"items": [], "subfolders": []}, "icon": {"items": icons, "subfolders": []},
                        "general": {"items": [], "subfolders": []}},
    "timelines": {"items": [], "subfolders": [{"items": [], "subfolders": []}]},
    "properties": {
        "description": "Nocturne Circus Lite: один уровень, платформер на событиях. Урезанная версия под лимиты Free Edition.",
        "version": "1.0.0.0", "author": "", "authorEmail": "", "authorWebsite": "", "appId": "",
        "pixelRounding": False, "useLoaderLayout": False, "fullscreenMode": "letterbox-scale",
        "fullscreenQuality": "high", "viewportFit": "auto", "backgroundColor": [0.02, 0.01, 0.06, 1],
        "splashColor": [0.02, 0.01, 0.06, 1], "useThemeColor": False, "themeColor": [1, 1, 1, 0],
        "useHighDpi": True, "orientations": "landscape", "enableWebGL": True,
        "gpuPreference": "high-performance", "framerateMode": "vsync", "compositingMode": "standard",
        "sampling": "trilinear", "downscaling": "medium", "maxSpriteSheetSize": 2048,
        "loaderStyle": "progress-logo", "preloadSounds": True, "clearBackground": True,
        "enhancedAccelerationPrecision": True,
    },
    "viewportWidth": 1280, "viewportHeight": 720, "firstLayout": "Level 1",
}
write_json("project.c3proj", project)

if os.path.exists(C3P):
    os.remove(C3P)
with zipfile.ZipFile(C3P, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for root, dirs, files in os.walk(OUT):
        for fn in sorted(files):
            full = os.path.join(root, fn)
            z.write(full, os.path.relpath(full, OUT).replace("\\", "/"))
print("lite:", C3P, os.path.getsize(C3P))
print("objects", len(objects), "events", len(events))
