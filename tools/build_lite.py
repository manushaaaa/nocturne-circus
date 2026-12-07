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

def crop(src, box=None):
    im = Image.open(src).convert("RGBA")
    if box:
        im = im.crop(box)
    else:
        b = im.getbbox()
        if b:
            im = im.crop(b)
    return im

def save(im, name):
    im.save(os.path.join(OUT, "images", name))
    return im.size

def shifted(img, dx, dy):
    canvas = Image.new("RGBA", img.size, (0, 0, 0, 0))
    canvas.paste(img, (dx, dy))
    return canvas

# ---- background / obstacles ----
bg = save(Image.open(os.path.join(SRC, "circus-bg.png")).convert("RGBA"), "background-default-000.png")
cage = save(crop(os.path.join(SRC, "obstacle-cage.png")), "cage-default-000.png")
crates = save(crop(os.path.join(SRC, "obstacle-crates.png"), (102, 176, 1205, 833)), "crates-default-000.png")

# ---- clown: cropped, multi-frame animations ----
clown_base = crop(os.path.join(SRC, "clown-sprite.png"))
CW, CH = clown_base.size

def clown_frames(seq):
    out = []
    for dx, dy in seq:
        out.append(shifted(clown_base, dx, dy))
    return out

clown_defs = {
    "Walk_Right": (clown_frames([(0, 0), (5, -12), (0, 0), (-4, -9)]), True, 9),
    "Walk_Left": (clown_frames([(0, 0), (-5, -12), (0, 0), (4, -9)]), True, 9),
    "Walk_Down": (clown_frames([(0, 0), (0, -5)]), True, 3),
    "Walk_Up": (clown_frames([(0, -8), (0, -16)]), False, 6),
    "Attack": (clown_frames([(0, 0), (16, -8), (7, -3)]), False, 14),
}
clown_frames_paths = {}
next_id = 100
for name, (frames, loop, speed) in clown_defs.items():
    for i, im in enumerate(frames):
        fn = "clown-%s-%03d.png" % (name.lower(), i)
        save(im, fn)
        clown_frames_paths.setdefault(name, []).append((fn, im.size))
        next_id += 1

# ---- enemies: crop each variant ----
enemy_sizes = []
for i, fn in enumerate(["melee-01-gearbrawler.png", "melee-02-pipewrench-automaton.png", "melee-03-spring-hammer-toy.png"]):
    enemy_sizes.append(save(crop(os.path.join(SRC, fn)), "enemy-variants-%03d.png" % i))

# ---- boss ----
boss_size = save(crop(os.path.join(SRC, "boss-harlequin.png")), "boss-default-000.png")

# ---- player base / gear / ground ----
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
clown_anims = []
for name, (frames, loop, speed) in clown_defs.items():
    fs = []
    for fn, (w, h) in clown_frames_paths[name]:
        fs.append(frame(w, h, 0.5, 1, next_id))
        next_id += 1
    clown_anims.append(anim(name, fs, loop, speed))
objects["Clown"] = sprite("Clown", clown_anims)
objects["Gear"] = sprite("Gear", [anim("Default", [frame(32, 32, 0.5, 0.5, 30)], loop=True, speed=8)])
objects["Enemy"] = sprite("Enemy", [anim("Variants", [frame(w, h, 0.5, 1, 200 + i) for i, (w, h) in enumerate(enemy_sizes)])],
                          [("Sin", "Sine")], [{"name": "hp", "type": "number", "desc": "HP", "sid": sid()}])
objects["Boss"] = sprite("Boss", [anim("Default", [frame(boss_size[0], boss_size[1], 0.5, 1, 300)])],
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

def text_props(t, size=18, align="left", visible=True):
    return {"text": t, "enable-bbcode": False, "font": "Arial", "size": size, "line-height": 0,
            "bold": False, "italic": False, "color": [1, 0.86, 0.62, 1],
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

def sine_b(mag=55, period=3):
    return {"Sine": {"properties": {"movement": "horizontal", "wave": "sine", "period": period,
                                    "period-random": 0, "period-offset": 0, "period-offset-random": 0,
                                    "magnitude": mag, "magnitude-random": 0, "enabled": True,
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

def base_objects():
    return [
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

def level_layout(name, objects_list):
    objs = list(objects_list)
    objs.insert(0, objs.pop())  # background first
    ui = [
        text_inst("HUD_Gears", "ШЕСТЕРЁНКИ: 0 / 5", 20, 14, 380, 26),
        text_inst("HUD_HP", "♥♥♥", 20, 42, 200, 26),
        text_inst("HUD_Hint", "A / D — идти · ПРОБЕЛ — прыжок · J — удар", 20, 70, 620, 22, 13),
        text_inst("Win_Text", "ПАРК ПРОСНУЛСЯ", 300, 300, 680, 80, 44, "center", visible=False),
    ]
    return {"name": name, "layers": [layer("Scene", objs), layer("UI", ui, 0)],
            "sid": sid(), "nonworld-instances": [], "effectTypes": [], "width": 1280, "height": 720,
            "unboundedScrolling": False, "eventSheet": "Game"}

L1 = level_layout("Level 1", base_objects())

L2_objects = [
    inst("Ground", 0, 600, 520, 120, 0, 0, props=dict(TILED_PROPS), behaviors=solid_b()),
    inst("Ground", 640, 600, 640, 120, 0, 0, props=dict(TILED_PROPS), behaviors=solid_b()),
    inst("Ground", 250, 470, 220, 24, 0, 0, props=dict(TILED_PROPS), behaviors=solid_b()),
    inst("Ground", 760, 410, 200, 24, 0, 0, props=dict(TILED_PROPS), behaviors=solid_b()),
    inst("Ground", 1000, 330, 180, 24, 0, 0, props=dict(TILED_PROPS), behaviors=solid_b()),
    inst("Ground", 520, 300, 160, 24, 0, 0, props=dict(TILED_PROPS), behaviors=solid_b()),
    inst("Cage", 440, 600, 220, 152, 0.5, 1, behaviors=solid_b()),
    inst("Cage", 900, 600, 220, 152, 0.5, 1, behaviors=solid_b()),
    inst("Crates", 150, 600, 110, 76, 0.5, 1, behaviors=solid_b()),
    inst("Crates", 1120, 600, 110, 76, 0.5, 1, behaviors=solid_b()),
    inst("Gear", 300, 430, 32, 32, 0.5, 0.5),
    inst("Gear", 800, 370, 32, 32, 0.5, 0.5),
    inst("Gear", 1040, 290, 32, 32, 0.5, 0.5),
    inst("Gear", 560, 260, 32, 32, 0.5, 0.5),
    inst("Gear", 240, 556, 32, 32, 0.5, 0.5),
    inst("Gear", 1190, 556, 32, 32, 0.5, 0.5),
    inst("Enemy", 720, 600, 98, 130, 0.5, 1, behaviors=sine_b(), anim_name="Variants"),
    inst("Enemy", 1000, 600, 98, 130, 0.5, 1, behaviors=sine_b(), anim_name="Variants"),
    inst("Enemy", 330, 470, 98, 130, 0.5, 1, behaviors=sine_b(45), anim_name="Variants"),
    inst("Player_Base", 90, 600, 27, 42, 0.5, 1, behaviors=platform_b()),
    inst("Clown", 90, 600, 118, 158, 0.5, 1, anim_name="Walk_Down"),
    inst("Background", 0, 0, 1280, 720, 0, 0),
]
L2 = level_layout("Level 2", L2_objects)

L3_objects = [
    inst("Ground", 0, 600, 1280, 120, 0, 0, props=dict(TILED_PROPS), behaviors=solid_b()),
    inst("Cage", 300, 600, 220, 152, 0.5, 1, behaviors=solid_b()),
    inst("Cage", 800, 600, 220, 152, 0.5, 1, behaviors=solid_b()),
    inst("Enemy", 600, 600, 98, 130, 0.5, 1, behaviors=sine_b(), anim_name="Variants"),
    inst("Enemy", 760, 600, 98, 130, 0.5, 1, behaviors=sine_b(), anim_name="Variants"),
    inst("Boss", 1080, 600, 150, 250, 0.5, 1, behaviors=sine_b(50, 4)),
    inst("Player_Base", 90, 600, 27, 42, 0.5, 1, behaviors=platform_b()),
    inst("Clown", 90, 600, 118, 158, 0.5, 1, anim_name="Walk_Down"),
    inst("Background", 0, 0, 1280, 720, 0, 0),
]
L3 = level_layout("Level 3", L3_objects)

for lv in (L1, L2, L3):
    write_json(os.path.join("layouts", lv["name"] + ".json"), lv)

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

def layout_is(name):
    return c("compare-two-values", "System", {"first-value": "LayoutName", "comparison": 0,
                                              "second-value": '"%s"' % name})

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
    block([c("on-start-of-layout"), layout_is("Level 3")], [
        setinst("Boss", "hp", "20"),
    ]),
]))

events.append(group("Управление", "Движение, прыжок и анимации.", [
    block([key_down(37), key_down(65)], [sim("left"),
        a("set-animation", "Clown", {"animation": '"Walk_Left"', "from": "current-frame"})], is_or=True),
    block([key_down(39), key_down(68)], [sim("right"),
        a("set-animation", "Clown", {"animation": '"Walk_Right"', "from": "current-frame"})], is_or=True),
    block([key_pressed(32), key_pressed(38), key_pressed(87)], [sim("jump")], is_or=True),
    block([c("on-jump", "Player_Base", behavior="Platform")], [
        a("set-animation", "Clown", {"animation": '"Walk_Up"', "from": "beginning"})]),
    block([c("on-landed", "Player_Base", behavior="Platform")], [
        a("set-animation", "Clown", {"animation": '"Walk_Down"', "from": "beginning"})]),
    block([c("every-tick")], [a("set-position", "Clown", {"x": "Player_Base.X", "y": "Player_Base.Y"})]),
]))

events.append(group("Шестерёнки", "Сбор и счётчик.", [
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Gear"})], [
        a("destroy", "Gear"),
        setinst("Player_Base", "gears", "Player_Base.gears + 1"),
        a("set-text", "HUD_Gears", {"text": '"ШЕСТЕРЁНКИ: " & Player_Base.gears & " / 5"'}),
    ]),
]))

events.append(group("Удар", "J: анимация удара; на третьем уровне бьёт босса.", [
    block([key_pressed(74)], [
        a("set-animation", "Clown", {"animation": '"Attack"', "from": "beginning"}),
    ], children=[
        block([c("compare-two-values", "System", {"first-value": "distance(Player_Base.X, Player_Base.Y, Boss.X, Boss.Y)",
                                                  "comparison": 2, "second-value": "150"})], [
            setinst("Boss", "hp", "Boss.hp - 1"),
        ], children=[
            block([c("compare-instance-variable", "Boss", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
                a("destroy", "Boss"),
                a("set-visible", "Win_Text", {"visibility": "visible"}),
            ]),
        ]),
    ]),
    block([c("on-animation-finished", "Clown", {"animation": '"Attack"'})], [
        a("set-animation", "Clown", {"animation": '"Walk_Down"', "from": "beginning"}),
    ]),
]))

events.append(group("Урон", "Враг отнимает сердце; падение — рестарт.", [
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Enemy"})], [
        setinst("Player_Base", "hp", "Player_Base.hp - 1"),
        a("set-text", "HUD_HP", {"text": 'left("♥♥♥", max(Player_Base.hp, 0))'}),
        a("set-position", "Player_Base", {"x": "90", "y": "600"}),
    ], children=[
        block([c("compare-instance-variable", "Player_Base", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("restart-layout")]),
    ]),
    block([c("compare-y", "Player_Base", {"comparison": 4, "y-co-ordinate": "LayoutHeight + 80"})], [a("restart-layout")]),
]))

events.append(group("Финиш", "1-2 уровни: 5 шестерёнок и правый край. 3-й — босс.", [
    block([c("compare-x", "Player_Base", {"comparison": 4, "x-co-ordinate": "1150"}),
           c("compare-instance-variable", "Player_Base", {"instance-variable": "gears", "comparison": 5, "value": "5"}),
           layout_is("Level 1")], [a("go-to-layout", "System", {"layout": "Level 2"})]),
    block([c("compare-x", "Player_Base", {"comparison": 4, "x-co-ordinate": "1150"}),
           c("compare-instance-variable", "Player_Base", {"instance-variable": "gears", "comparison": 5, "value": "5"}),
           layout_is("Level 2")], [a("go-to-layout", "System", {"layout": "Level 3"})]),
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
    "layouts": {"items": ["Level 1", "Level 2", "Level 3"], "subfolders": []},
    "eventSheets": {"items": ["Game"], "subfolders": []},
    "rootFileFolders": {"script": {"items": [], "subfolders": []}, "sound": {"items": [], "subfolders": []},
                        "music": {"items": [], "subfolders": []}, "video": {"items": [], "subfolders": []},
                        "font": {"items": [], "subfolders": []}, "icon": {"items": icons, "subfolders": []},
                        "general": {"items": [], "subfolders": []}},
    "timelines": {"items": [], "subfolders": [{"items": [], "subfolders": []}]},
    "properties": {
        "description": "Nocturne Circus Lite: три уровня, анимации, враги и босс. Версия под лимиты Free Edition.",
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
