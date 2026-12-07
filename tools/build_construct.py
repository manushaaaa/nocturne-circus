import os, json, shutil, random, zipfile, io, sys
from PIL import Image, ImageDraw

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(BASE, "build", "construct")
SRC = os.path.join(BASE, "sources")
C3P = os.path.join(BASE, "construct", "Nocturne-Circus-Events.c3p")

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

# ---------------- images ----------------
def copy_img(src, name):
    im = Image.open(src).convert("RGBA")
    im.save(os.path.join(OUT, "images", name))
    return im.size

IB = {}
IB["bg"] = copy_img(os.path.join(SRC, "circus-bg.png"), "background-default-000.png")
IB["cage"] = copy_img(os.path.join(SRC, "obstacle-cage.png"), "cage-default-000.png")
IB["crates"] = copy_img(os.path.join(SRC, "obstacle-crates.png"), "crates-default-000.png")
IB["carousel"] = copy_img(os.path.join(SRC, "obstacle-carousel.png"), "carousel-default-000.png")
IB["boss"] = copy_img(os.path.join(SRC, "boss-harlequin.png"), "boss-default-000.png")

def clown_crop():
    im = Image.open(os.path.join(SRC, "clown-sprite.png")).convert("RGBA")
    b = im.getbbox()
    return im.crop(b) if b else im

def shift_img(img, dx, dy):
    canvas = Image.new("RGBA", img.size, (0, 0, 0, 0))
    canvas.paste(img, (dx, dy))
    return canvas

# clown: несколько кадров на анимацию, чтобы ходьба/прыжок/падение/удар читались
clown_base = clown_crop()
clown_defs = {
    "Walk_Right": ([(0, 0), (5, -12), (0, 0), (-4, -9)], True, 9),
    "Walk_Left": ([(0, 0), (-5, -12), (0, 0), (4, -9)], True, 9),
    "Walk_Down": ([(0, 0), (0, -5)], True, 3),
    "Walk_Up": ([(0, -8), (0, -16)], False, 6),
    "Fall": ([(0, -4), (0, 2)], True, 6),
    "Attack": ([(0, 0), (16, -8), (7, -3)], False, 14),
}
CLOWN_SIZES = {}
_clown_img_id = 100
for _anim, (_seq, _loop, _speed) in clown_defs.items():
    CLOWN_SIZES[_anim] = []
    for i, (dx, dy) in enumerate(_seq):
        im = shift_img(clown_base, dx, dy)
        im.save(os.path.join(OUT, "images", "clown-%s-%03d.png" % (_anim.lower(), i)))
        CLOWN_SIZES[_anim].append(im.size)

# enemies: three melee variants
enemy_frames = ["melee-01-gearbrawler.png", "melee-02-pipewrench-automaton.png", "melee-03-spring-hammer-toy.png"]
for i, fn in enumerate(enemy_frames):
    copy_img(os.path.join(SRC, fn), "enemy-variants-%03d.png" % i)
IB["enemy"] = (1086, 1448)

# ranged enemies: three variants
ranged_frames = ["ranged-01-firework-mortar.png", "ranged-02-gear-slinger.png", "ranged-03-ferris-launcher.png"]
for i, fn in enumerate(ranged_frames):
    copy_img(os.path.join(SRC, fn), "shooter-variants-%03d.png" % i)
IB["shooter"] = (1086, 1448)

# transparent player base 27x42
Image.new("RGBA", (27, 42), (0, 0, 0, 0)).save(os.path.join(OUT, "images", "player_base-default-000.png"))

# gear 32x32
def make_gear():
    s = 4
    im = Image.new("RGBA", (32 * s, 32 * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = cy = 16 * s
    gold, dark, light = (214, 164, 78, 255), (120, 78, 36, 255), (255, 224, 150, 255)
    for k in range(8):
        import math
        a = math.pi * 2 * k / 8
        x = cx + math.cos(a) * 12.5 * s
        y = cy + math.sin(a) * 12.5 * s
        d.rectangle([x - 3.2 * s, y - 3.2 * s, x + 3.2 * s, y + 3.2 * s], fill=gold)
    d.ellipse([cx - 11 * s, cy - 11 * s, cx + 11 * s, cy + 11 * s], fill=gold, outline=dark, width=s)
    d.ellipse([cx - 4.5 * s, cy - 4.5 * s, cx + 4.5 * s, cy + 4.5 * s], fill=(20, 16, 30, 255), outline=dark, width=s)
    d.arc([cx - 9 * s, cy - 9 * s, cx + 9 * s, cy + 9 * s], 200, 320, fill=light, width=s)
    return im.resize((32, 32), Image.LANCZOS)
make_gear().save(os.path.join(OUT, "images", "gear-default-000.png"))

# ground tile 64x64
def make_ground():
    import random as rnd
    im = Image.new("RGBA", (64, 64), (26, 21, 40, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 63, 5], fill=(58, 47, 82, 255))
    d.rectangle([0, 0, 63, 1], fill=(96, 80, 128, 255))
    for _ in range(40):
        x, y = rnd.randint(0, 60), rnd.randint(6, 60)
        d.point((x, y), fill=(40, 33, 58, 255))
    for x in range(0, 64, 16):
        d.line([x, 6, x, 63], fill=(20, 16, 32, 255))
    d.line([0, 32, 63, 32], fill=(20, 16, 32, 255))
    return im
make_ground().save(os.path.join(OUT, "images", "ground.png"))

# ---- extra sprites ----
def make_nose():
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([1, 1, 14, 14], fill=(226, 54, 74, 255), outline=(120, 20, 35, 255), width=2)
    d.ellipse([4, 3, 7, 6], fill=(255, 180, 170, 255))
    return im
make_nose().save(os.path.join(OUT, "images", "nose-default-000.png"))

def make_spark():
    im = Image.new("RGBA", (12, 12), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([2, 2, 9, 9], fill=(255, 190, 70, 255))
    d.ellipse([4, 4, 7, 7], fill=(255, 245, 200, 255))
    return im
make_spark().save(os.path.join(OUT, "images", "spark-default-000.png"))

def make_spike():
    im = Image.new("RGBA", (48, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i in range(4):
        x = i * 12
        d.polygon([(x, 24), (x + 6, 2), (x + 12, 24)], fill=(150, 150, 170, 255), outline=(70, 70, 90, 255))
    return im
make_spike().save(os.path.join(OUT, "images", "spike-default-000.png"))

def make_trampoline():
    im = Image.new("RGBA", (64, 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 12, 63, 19], fill=(80, 40, 90, 255))
    d.rectangle([2, 6, 61, 12], fill=(200, 70, 100, 255))
    for x in range(4, 60, 8):
        d.line([x, 6, x, 12], fill=(255, 210, 120, 255))
    return im
make_trampoline().save(os.path.join(OUT, "images", "trampoline-default-000.png"))

def make_rail():
    im = Image.new("RGBA", (64, 10), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 2, 63, 7], fill=(120, 130, 160, 255))
    d.line([0, 2, 63, 2], fill=(210, 220, 240, 255))
    d.line([0, 7, 63, 7], fill=(60, 65, 90, 255))
    return im
make_rail().save(os.path.join(OUT, "images", "rail-default-000.png"))

Image.new("RGBA", (60, 60), (0, 0, 0, 0)).save(os.path.join(OUT, "images", "hitbox-default-000.png"))

# icons from template
TPL = os.path.join(BASE, "assets", "icons")
for fn in os.listdir(TPL):
    shutil.copy2(os.path.join(TPL, fn), os.path.join(OUT, "icons", fn))

# ---------------- helpers ----------------
def frame(w, h, ox, oy, img_id, collision=True):
    return {
        "width": w, "height": h, "originX": ox, "originY": oy,
        "originalSource": "", "exportFormat": "png", "exportQuality": 0.8,
        "imageSpriteId": img_id, "useCollisionPoly": collision, "duration": 1,
    }

def animation(name, frames, loop=False, speed=5):
    return {"frames": frames, "sid": sid(), "name": name, "isLooping": loop,
            "isPingPong": False, "repeatCount": 1, "repeatTo": 0, "speed": speed}

def sprite_object(name, anims, behaviors=(), instvars=()):
    return {
        "name": name, "plugin-id": "Sprite", "sid": sid(), "isGlobal": False,
        "instanceVariables": list(instvars),
        "behaviorTypes": [{"behaviorId": b, "name": n, "sid": sid()} for b, n in behaviors],
        "effectTypes": [],
        "animations": {"items": anims, "subfolders": []},
    }

def tiled_object(name, w, h, behaviors=()):
    return {
        "name": name, "plugin-id": "TiledBg", "sid": sid(), "isGlobal": False,
        "instanceVariables": [],
        "behaviorTypes": [{"behaviorId": b, "name": n, "sid": sid()} for b, n in behaviors],
        "effectTypes": [],
        "image": {"width": w, "height": h, "originX": 0, "originY": 0,
                  "originalSource": "", "exportFormat": "png", "exportQuality": 0.8,
                  "imageSpriteId": 900 + w, "useCollisionPoly": True},
    }

def text_object(name):
    return {"name": name, "plugin-id": "Text", "sid": sid(), "isGlobal": False,
            "instanceVariables": [], "behaviorTypes": [], "effectTypes": []}

# ---------------- object types ----------------
objects = {}

objects["Background"] = sprite_object("Background", [
    animation("Default", [frame(IB["bg"][0], IB["bg"][1], 0, 0, 1, True)])
])
objects["Ground"] = tiled_object("Ground", 64, 64, [("solid", "Solid")])
objects["Cage"] = sprite_object("Cage", [
    animation("Default", [frame(IB["cage"][0], IB["cage"][1], 0.5, 1, 10, True)])
], [("solid", "Solid")])
objects["Crates"] = sprite_object("Crates", [
    animation("Default", [frame(IB["crates"][0], IB["crates"][1], 0.5, 1, 11, True)])
], [("solid", "Solid")])
objects["Carousel"] = sprite_object("Carousel", [
    animation("Default", [frame(IB["carousel"][0], IB["carousel"][1], 0.5, 1, 12, True)])
], [("solid", "Solid")])

objects["Player_Base"] = sprite_object("Player_Base", [
    animation("Default", [frame(27, 42, 0.5, 1, 20, True)])
], [("Platform", "Platform")], [
    {"name": "hp", "type": "number", "desc": "Сколько сердец осталось", "sid": sid()},
    {"name": "gears", "type": "number", "desc": "Собрано шестерёнок на уровне", "sid": sid()},
])

clown_anims = []
_clown_id = 100
for _anim, (_seq, _loop, _speed) in clown_defs.items():
    _frames = []
    for _i, (_w, _h) in enumerate(CLOWN_SIZES[_anim]):
        _frames.append(frame(_w, _h, 0.5, 1, _clown_id, True))
        _clown_id += 1
    clown_anims.append(animation(_anim, _frames, _loop, _speed))
objects["Clown"] = sprite_object("Clown", clown_anims)

objects["Gear"] = sprite_object("Gear", [
    animation("Default", [frame(32, 32, 0.5, 0.5, 30, True)], loop=True, speed=8)
])
objects["Enemy"] = sprite_object("Enemy", [
    animation("Variants", [frame(IB["enemy"][0], IB["enemy"][1], 0.5, 1, 200 + i, True) for i in range(3)])
], [("Sin", "Sine"), ("Timer", "Timer"), ("LOS", "LOS")], [
    {"name": "hp", "type": "number", "desc": "Здоровье врага", "sid": sid()},
])
objects["Boss"] = sprite_object("Boss", [
    animation("Default", [frame(IB["boss"][0], IB["boss"][1], 0.5, 1, 300, True)])
], [("Sin", "Sine"), ("Timer", "Timer")], [
    {"name": "hp", "type": "number", "desc": "Здоровье босса", "sid": sid()},
])

objects["Shooter"] = sprite_object("Shooter", [
    animation("Variants", [frame(IB["shooter"][0], IB["shooter"][1], 0.5, 1, 210 + i, True) for i in range(3)])
], [("LOS", "LOS"), ("Timer", "Timer")], [
    {"name": "hp", "type": "number", "desc": "Здоровье стрелка", "sid": sid()},
])
objects["Nose"] = sprite_object("Nose", [
    animation("Default", [frame(16, 16, 0.5, 0.5, 400, True)])
], [("Bullet", "Bullet")])
objects["Spark"] = sprite_object("Spark", [
    animation("Default", [frame(12, 12, 0.5, 0.5, 401, True)])
], [("Bullet", "Bullet")])
objects["Spike"] = sprite_object("Spike", [
    animation("Default", [frame(48, 24, 0.5, 1, 402, True)])
])
objects["Trampoline"] = sprite_object("Trampoline", [
    animation("Default", [frame(64, 20, 0.5, 1, 403, True)])
])
objects["Rail"] = sprite_object("Rail", [
    animation("Default", [frame(64, 10, 0.5, 1, 404, True)])
])
objects["HitBox"] = sprite_object("HitBox", [
    animation("Default", [frame(60, 60, 0.5, 0.5, 405, True)])
], [("Timer", "Timer")], [
    {"name": "hit", "type": "number", "desc": "Уже попал", "sid": sid()},
])

for tn in ("HUD_Gears", "HUD_HP", "HUD_Hint", "Boss_HP", "Win_Text", "Win_Sub",
           "Menu_Title", "Menu_Sub", "Menu_New", "Menu_Continue", "Menu_Settings", "Menu_Hint",
           "Diary_Title", "Diary_Text", "Diary_Next",
           "Shop_Title", "Shop_Coins", "Shop_HP", "Shop_Speed", "Shop_Damage", "Shop_Next",
           "Win_Title", "Win_Menu", "Pause_Text",
           "Settings_Title", "Settings_Text", "Settings_Back"):
    objects[tn] = text_object(tn)

objects["Keyboard"] = {"name": "Keyboard", "plugin-id": "Keyboard", "sid": sid(),
                       "singleglobal-inst": {"type": "Keyboard", "properties": {}, "uid": 9000}}
objects["Mouse"] = {"name": "Mouse", "plugin-id": "Mouse", "sid": sid(),
                    "singleglobal-inst": {"type": "Mouse", "properties": {}, "uid": 9001}}
objects["LocalStorage"] = {"name": "LocalStorage", "plugin-id": "LocalStorage", "sid": sid(),
                           "singleglobal-inst": {"type": "LocalStorage", "properties": {}, "uid": 9002}}

for name, obj in objects.items():
    write_json(os.path.join("objectTypes", name.lower() + ".json"), obj)

# ---------------- instance helpers ----------------
_uid = [0]
def next_uid():
    _uid[0] += 1
    return _uid[0]

SPRITE_PROPS = {"initially-visible": True, "initial-animation": "Default", "initial-frame": 0,
                "enable-collisions": True, "live-preview": False}
TILED_PROPS = {"initially-visible": True, "origin": "top-left", "image-offset-x": 0, "image-offset-y": 0,
               "image-scale-x": 1, "image-scale-y": 1, "image-angle": 0}

def text_props(text, size=18, color=(1, 0.86, 0.62, 1), align="left", bold=False):
    return {"text": text, "enable-bbcode": False, "font": "Arial", "size": size, "line-height": 0,
            "bold": bold, "italic": False, "color": list(color), "horizontal-alignment": align,
            "vertical-alignment": "top", "wrapping": "word", "initially-visible": True,
            "origin": "top-left"}

def draw_instance(objtype, x, y, w, h, ox=0.5, oy=1, props=None, behaviors=None, anim=None):
    if props is None:
        props = dict(SPRITE_PROPS)
        props["initial-animation"] = anim or "Default"
    world = {"x": x, "y": y, "width": w, "height": h, "originX": ox, "originY": oy,
             "color": [1, 1, 1, 1], "angle": 0, "zElevation": 0}
    return {"type": objtype, "properties": props, "uid": next_uid(), "instanceVariables": {},
            "behaviors": behaviors or {}, "world": world}

def solid_b():
    return {"Solid": {"properties": {"enabled": True, "tags": ""}}}

def platform_b():
    return {"Platform": {"properties": {
        "max-speed": 300, "acceleration": 1500, "deceleration": 1500, "jump-strength": 760,
        "gravity": 1500, "max-fall-speed": 1000, "double-jump": False, "jump-sustain": 0,
        "default-controls": False, "enabled": True}}}

def sine_b(magnitude, period=3.0, movement="horizontal"):
    return {"Sine": {"properties": {
        "movement": movement, "wave": "sine", "period": period, "period-random": 0,
        "period-offset": 0, "period-offset-random": 0, "magnitude": magnitude,
        "magnitude-random": 0, "enabled": True, "live-preview": False}}}

def timer_b():
    return {"Timer": {"properties": {}}}

def los_b(range_=410):
    return {"LOS": {"properties": {"obstacles": "solids", "range": range_, "cone-of-view": 360,
                                   "use-collision-cells": True}}}

def text_instance(name, text, x, y, w=400, h=30, size=18, align="left", bold=False, visible=True):
    p = text_props(text, size, align=align, bold=bold)
    p["initially-visible"] = visible
    return draw_instance(name, x, y, w, h, 0, 0, props=p, behaviors={})

def layer(name, instances, parallax=1.0, transparent=True):
    return {"name": name, "overriden": 0, "instances": instances, "sid": sid(), "effectTypes": [],
            "isInitiallyVisible": True, "color": [1, 1, 1, 1], "backgroundColor": [0.02, 0.01, 0.06, 1],
            "isTransparent": transparent, "parallaxX": parallax, "parallaxY": parallax, "scaleRate": 1,
            "forceOwnTexture": False, "useRenderCells": False, "blendMode": "normal",
            "global": False, "zElevation": 0}

def layout(name, layers, sheet="Game"):
    return {"name": name, "layers": layers, "sid": sid(), "nonworld-instances": [], "effectTypes": [],
            "width": 1280, "height": 720, "unboundedScrolling": False, "eventSheet": sheet}

# ---------------- level 1 ----------------
def background():
    return draw_instance("Background", 0, 0, 1280, 720, 0, 0)

def ground_seg(x, w):
    return draw_instance("Ground", x, 600, w, 120, 0, 0, props=dict(TILED_PROPS), behaviors=solid_b())

def cage(x):
    return draw_instance("Cage", x, 600, 220, 152, 0.5, 1, behaviors=solid_b())

def crates(x):
    return draw_instance("Crates", x, 600, 110, 76, 0.5, 1, behaviors=solid_b())

def carousel(x):
    return draw_instance("Carousel", x, 600, 280, 195, 0.5, 1, behaviors=solid_b())

def gear(x, y):
    return draw_instance("Gear", x, y, 32, 32, 0.5, 0.5, behaviors={})

def enemy(x, y=600, mag=60, period=3.0):
    return draw_instance("Enemy", x, y, 98, 130, 0.5, 1, behaviors={**sine_b(mag, period), **timer_b(), **los_b(320)}, anim="Variants")

def shooter(x, y=600):
    return draw_instance("Shooter", x, y, 98, 130, 0.5, 1, behaviors={**los_b(), **timer_b()}, anim="Variants")

def spike(x, y=600):
    return draw_instance("Spike", x, y, 48, 24, 0.5, 1, behaviors={})

def trampoline(x, y=600):
    return draw_instance("Trampoline", x, y, 64, 20, 0.5, 1, behaviors={})

def rail(x, w=120, y=600):
    return draw_instance("Rail", x, y, w, 10, 0.5, 1, behaviors={})

def player(x=90, y=600):
    return draw_instance("Player_Base", x, y, 27, 42, 0.5, 1, behaviors=platform_b())

def clown(x=90, y=600):
    return draw_instance("Clown", x, y, 118, 158, 0.5, 1, anim="Walk_Down")

def platform(x, y, w, h=24):
    return draw_instance("Ground", x, y, w, h, 0, 0, props=dict(TILED_PROPS), behaviors=solid_b())

L1_game = [ground_seg(0, 1280), cage(400), cage(1000), carousel(700), crates(1150),
           rail(150, 100), spike(530), trampoline(250), shooter(1250),
           gear(200, 556), gear(480, 556), gear(900, 556), gear(1160, 480), gear(1230, 556),
           enemy(620), enemy(900), enemy(1210), player(), clown()]
L1_ui = [text_instance("HUD_Gears", "ШЕСТЕРЁНКИ: 0 / 5", 20, 14, 380, 26),
         text_instance("HUD_HP", "♥♥♥", 20, 42, 200, 26),
         text_instance("HUD_Hint", "A / D — идти · ПРОБЕЛ — прыжок · J — удар", 20, 70, 620, 22, size=13),
         text_instance("Pause_Text", "ПАУЗА", 540, 320, 200, 50, size=34, align="center", visible=False)]

L1 = layout("Level 1", [layer("Scene", [background()] + L1_game), layer("UI", L1_ui, 0)])

# ---------------- level 2 ----------------
L2_game = [ground_seg(0, 520), ground_seg(640, 640),
           platform(250, 470, 220), platform(760, 410, 200), platform(1000, 330, 180), platform(520, 300, 160),
           cage(440), cage(900), crates(150), crates(1120),
           rail(200, 140), spike(480), trampoline(700), shooter(1200), shooter(850, 410),
           gear(300, 430), gear(800, 370), gear(1040, 290), gear(560, 260), gear(240, 556), gear(1190, 556),
           enemy(720), enemy(1000), enemy(330, 470, 50), player(), clown()]
L2_ui = [text_instance("HUD_Gears", "ШЕСТЕРЁНКИ: 0 / 5", 20, 14, 380, 26),
         text_instance("HUD_HP", "♥♥♥", 20, 42, 200, 26),
         text_instance("HUD_Hint", "Тут есть яма. Прыгай с разбега.", 20, 70, 620, 22, size=13),
         text_instance("Pause_Text", "ПАУЗА", 540, 320, 200, 50, size=34, align="center", visible=False)]
L2 = layout("Level 2", [layer("Scene", [background()] + L2_game), layer("UI", L2_ui, 0)])

# ---------------- level 3 ----------------
L3_game = [ground_seg(0, 1280), cage(300), cage(800),
           spike(500), trampoline(650), shooter(950),
           enemy(600), enemy(760),
           player(), clown(), draw_instance("Boss", 1120, 600, 96, 160, 0.5, 1, behaviors={**sine_b(60, 4.0), **timer_b()})]
L3_ui = [text_instance("HUD_HP", "♥♥♥", 20, 42, 200, 26),
         text_instance("Boss_HP", "ХРАНИТЕЛЬ ТИШИНЫ: 52", 430, 18, 500, 30, size=20, align="center"),
         text_instance("HUD_Hint", "J — удар вблизи. Прыгай, когда он летит на тебя.", 20, 70, 700, 22, size=13),
         text_instance("Win_Text", "ПАРК ПРОСНУЛСЯ", 100, 260, 1080, 80, size=54, align="center", bold=True, visible=False),
         text_instance("Win_Sub", "Клёпа вернул радость. Спасибо, что дошёл до конца.", 100, 350, 1080, 40, size=18, align="center", visible=False),
         text_instance("Pause_Text", "ПАУЗА", 540, 320, 200, 50, size=34, align="center", visible=False)]
L3 = layout("Level 3", [layer("Scene", [background()] + L3_game), layer("UI", L3_ui, 0)])

for lv in (L1, L2, L3):
    write_json(os.path.join("layouts", lv["name"] + ".json"), lv)

# ---------------- menu ----------------
MENU = layout("Menu", [
    layer("Scene", [background()]),
    layer("UI", [
        text_instance("Menu_Title", "NOCTURNE CIRCUS", 140, 150, 1000, 90, size=54, align="left", bold=True),
        text_instance("Menu_Sub", "последний клоун ночного цирка", 145, 245, 700, 30, size=18),
        text_instance("Menu_New", "НОВАЯ ИГРА", 460, 340, 360, 46, size=22, align="center"),
        text_instance("Menu_Continue", "ПРОДОЛЖИТЬ", 460, 400, 360, 46, size=22, align="center"),
        text_instance("Menu_Settings", "НАСТРОЙКИ", 460, 460, 360, 46, size=22, align="center"),
        text_instance("Menu_Hint", "A/D — идти · ПРОБЕЛ — прыжок · SHIFT — форма · J — удар", 140, 640, 1000, 24, size=13),
    ], 0),
])

# ---------------- diary ----------------
DIARY = layout("Diary", [
    layer("Scene", [background()]),
    layer("UI", [
        text_instance("Diary_Title", "ДНЕВНИК СОЗДАТЕЛЯ ПАРКА", 120, 90, 1040, 40, size=22, bold=True),
        text_instance("Diary_Text", "", 120, 150, 1040, 380, size=17),
        text_instance("Diary_Next", "ДАЛЕЕ", 500, 580, 280, 46, size=22, align="center"),
    ], 0),
])

# ---------------- shop ----------------
SHOP = layout("Shop", [
    layer("Scene", [background()]),
    layer("UI", [
        text_instance("Shop_Title", "ЛАВКА У КАРУСЕЛИ", 120, 70, 1040, 44, size=30, bold=True),
        text_instance("Shop_Coins", "ШЕСТЕРЁНКИ: 0", 120, 130, 500, 30, size=18),
        text_instance("Shop_HP", "СЕРДЦА +1 — 3", 120, 200, 900, 40, size=20),
        text_instance("Shop_Speed", "СКОРОСТЬ +10% — 3", 120, 260, 900, 40, size=20),
        text_instance("Shop_Damage", "УРОН +1 — 4", 120, 320, 900, 40, size=20),
        text_instance("Shop_Next", "ДАЛЬШЕ", 500, 580, 280, 46, size=22, align="center"),
    ], 0),
])

# ---------------- win ----------------
WIN = layout("Win", [
    layer("Scene", [background()]),
    layer("UI", [
        text_instance("Win_Title", "ПАРК ПРОСНУЛСЯ", 100, 240, 1080, 90, size=54, align="center", bold=True),
        text_instance("Win_Sub", "Клёпа вернул радость. Спасибо, что дошёл до конца.", 100, 340, 1080, 40, size=18, align="center"),
        text_instance("Win_Menu", "В МЕНЮ", 500, 460, 280, 46, size=22, align="center"),
    ], 0),
])

for lv in (MENU, DIARY, SHOP, WIN):
    write_json(os.path.join("layouts", lv["name"] + ".json"), lv)

# ---------------- settings ----------------
SETTINGS = layout("Settings", [
    layer("Scene", [background()]),
    layer("UI", [
        text_instance("Settings_Title", "УПРАВЛЕНИЕ", 120, 90, 1040, 50, size=32, bold=True),
        text_instance("Settings_Text", "A / D или стрелки — идти\nПРОБЕЛ или W / вверх — прыжок\nSHIFT — сменить форму\nJ или ЛКМ — удар\nESC — пауза\n\nМаленький Клёпа: 3 сердца, быстрый, двойной прыжок,\nбросает нос. Большой: 6 сердец, сильный удар,\nно не прыгает.", 120, 170, 1040, 330, size=18),
        text_instance("Settings_Back", "НАЗАД", 500, 580, 280, 46, size=22, align="center"),
    ], 0),
])
write_json(os.path.join("layouts", "Settings.json"), SETTINGS)

# ---------------- event sheet ----------------
def c(id, obj="System", params=None, behavior=None, inverted=False):
    d = {"id": id, "objectClass": obj, "sid": sid()}
    if behavior:
        d["behaviorType"] = behavior
    if params:
        d["parameters"] = params
    if inverted:
        d["isInverted"] = True
    return d

def a(id, obj="System", params=None, behavior=None, disabled=False):
    d = {"id": id, "objectClass": obj, "sid": sid()}
    if behavior:
        d["behaviorType"] = behavior
    if params:
        d["parameters"] = params
    if disabled:
        d["disabled"] = True
    return d

def block(conds, acts, children=None, is_or=False):
    d = {"eventType": "block", "conditions": conds, "actions": acts, "sid": sid()}
    if children:
        d["children"] = children
    if is_or:
        d["isOrBlock"] = True
    return d

def comment(text):
    return {"eventType": "comment", "text": text}

def group(title, desc, children):
    return {"eventType": "group", "disabled": False, "title": title, "description": desc,
            "isActiveOnStart": True, "children": children, "sid": sid()}

def key_down(code):
    return c("key-is-down", "Keyboard", {"key": code})

def key_pressed(code):
    return c("on-key-pressed", "Keyboard", {"key": code})

def sim(control):
    return a("simulate-control", "Player_Base", {"control": control}, behavior="Platform")

events = []

def static_var(name, value, comment=""):
    return {"eventType": "variable", "name": name, "type": "number", "initialValue": str(value),
            "comment": comment, "isStatic": True, "isConstant": False, "sid": sid()}

def static_str(name, value, comment=""):
    return {"eventType": "variable", "name": name, "type": "string", "initialValue": str(value),
            "comment": comment, "isStatic": True, "isConstant": False, "sid": sid()}

events += [
    static_var("form", 0, "0 — маленький, 1 — большой"),
    static_var("hp", 3, "Текущие сердца"),
    static_var("maxhp", 3, "Максимум сердец"),
    static_var("gears", 0, "Собрано шестерёнок на уровне"),
    static_var("coins", 0, "Всего шестерёнок за игру"),
    static_var("levelStartCoins", 0, "Шестерёнки на старте уровня (для отката при смерти)"),
    static_var("upg_hp", 0, "Улучшение здоровья"),
    static_var("upg_spd", 0, "Улучшение скорости"),
    static_var("upg_dmg", 0, "Улучшение урона"),
    static_var("dir", 1, "Куда смотрит клоун"),
    static_var("baseSpeed", 300, "Базовая скорость формы"),
    static_var("paused", 0, "Пауза"),
    static_str("targetLayout", "Level 1", "Куда идти после дневника/магазина"),
]

def set_var(name, value):
    return a("set-eventvar-value", "System", {"variable": name, "value": value})

def cmp_var(name, comparison, value):
    return c("compare-eventvar", "System", {"variable": name, "comparison": comparison, "value": value})

def layout_is(name):
    return c("compare-two-values", "System", {"first-value": "LayoutName", "comparison": 0, "second-value": '"%s"' % name})

def dist_lt(a_obj, b_obj, value):
    return c("compare-two-values", "System", {
        "first-value": "distance(%s.X, %s.Y, %s.X, %s.Y)" % (a_obj, a_obj, b_obj, b_obj),
        "comparison": 2, "second-value": str(value)})

def call(fn, params=None):
    d = {"callFunction": fn, "sid": sid(), "parameters": params or []}
    return d

def heart_text():
    return 'left("♥♥♥♥♥♥", max(hp, 0))'

# ---------------- start ----------------
events.append(group("Старт уровня", "Сброс формы, здоровья и HUD при входе в сцену.", [
    block([c("on-start-of-layout")], [
        set_var("gears", "0"),
        set_var("levelStartCoins", "coins"),
        set_var("form", "0"),
        set_var("dir", "1"),
        set_var("baseSpeed", "300 * (1 + upg_spd * 0.1)"),
        set_var("maxhp", "3 + upg_hp"),
        set_var("hp", "maxhp"),
        set_var("paused", "0"),
        a("set-time-scale", "System", {"time-scale": "1"}),
        a("set-visible", "Pause_Text", {"visibility": "invisible"}),
        a("set-size", "Player_Base", {"width": "27", "height": "42"}),
        a("set-size", "Clown", {"width": "118", "height": "158"}),
        a("set-max-speed", "Player_Base", {"max-speed": "300 * (1 + upg_spd * 0.1)"}, behavior="Platform"),
        a("set-jump-strength", "Player_Base", {"jump-strength": "760"}, behavior="Platform"),
        a("set-double-jump", "Player_Base", {"state": "enabled"}, behavior="Platform"),
        a("set-text", "HUD_Gears", {"text": '"ШЕСТЕРЁНКИ: 0 / 5"'}),
        a("set-text", "HUD_HP", {"text": heart_text()}),
        a("set-text", "HUD_Hint", {"text": '"A / D — идти · ПРОБЕЛ — прыжок · SHIFT — форма · J — удар"'}),
    ]),
    block([c("on-start-of-layout"), layout_is("Level 3")], [
        a("set-instvar-value", "Boss", {"instance-variable": "hp", "value": "52"}),
        a("set-text", "Boss_HP", {"text": '"ХРАНИТЕЛЬ ТИШИНЫ: 52"'}),
    ]),
    block([c("on-start-of-layout"),
           c("compare-two-values", "System", {"first-value": "left(LayoutName, 5)", "comparison": 0,
                                              "second-value": '"Level"'})], [
        a("set-item", "LocalStorage", {
            "key": '"save"',
            "value": 'LayoutName & "|" & hp & "|" & maxhp & "|" & form & "|" & coins & "|" & upg_hp & "|" & upg_spd & "|" & upg_dmg'}),
    ]),
]))

# ---------------- forms ----------------
events.append(group("Формы", "Shift: маленький Клёпа быстрый и прыгучий, большой — прочный, но не прыгает.", [
    block([key_pressed(16), cmp_var("form", 0, "0")], [
        set_var("form", "1"),
        set_var("baseSpeed", "220 * (1 + upg_spd * 0.1)"),
        set_var("maxhp", "6 + upg_hp"),
        set_var("hp", "min(hp * 2, maxhp)"),
        a("set-size", "Player_Base", {"width": "39", "height": "58"}),
        a("set-position", "Player_Base", {"x": "Self.X", "y": "Self.Y - 16"}),
        a("set-size", "Clown", {"width": "150", "height": "200"}),
        a("set-max-speed", "Player_Base", {"max-speed": "220 * (1 + upg_spd * 0.1)"}, behavior="Platform"),
        a("set-jump-strength", "Player_Base", {"jump-strength": "0"}, behavior="Platform"),
        a("set-double-jump", "Player_Base", {"state": "disabled"}, behavior="Platform"),
        a("set-text", "HUD_HP", {"text": heart_text()}),
        a("set-animation", "Clown", {"animation": '"Walk_Down"', "from": "beginning"}),
    ]),
    block([key_pressed(16), cmp_var("form", 1, "1")], [
        set_var("form", "0"),
        set_var("baseSpeed", "300 * (1 + upg_spd * 0.1)"),
        set_var("maxhp", "3 + upg_hp"),
        set_var("hp", "max(1, floor(hp / 2))"),
        a("set-size", "Player_Base", {"width": "27", "height": "42"}),
        a("set-position", "Player_Base", {"x": "Self.X", "y": "Self.Y + 16"}),
        a("set-size", "Clown", {"width": "118", "height": "158"}),
        a("set-max-speed", "Player_Base", {"max-speed": "300 * (1 + upg_spd * 0.1)"}, behavior="Platform"),
        a("set-jump-strength", "Player_Base", {"jump-strength": "760"}, behavior="Platform"),
        a("set-double-jump", "Player_Base", {"state": "enabled"}, behavior="Platform"),
        a("set-text", "HUD_HP", {"text": heart_text()}),
        a("set-animation", "Clown", {"animation": '"Walk_Down"', "from": "beginning"}),
    ]),
]))

# ---------------- controls ----------------
events.append(group("Управление", "Стрелки или WASD. Прыжок — пробел, вверх или W. J — удар.", [
    block([key_down(37), key_down(65)], [set_var("dir", "-1"), sim("left")], is_or=True),
    block([key_down(39), key_down(68)], [set_var("dir", "1"), sim("right")], is_or=True),
    block([key_pressed(32), key_pressed(38), key_pressed(87)], [sim("jump")], is_or=True),
    comment("Отталкивание от стены: маленький Клёпа может прыгнуть от неё в воздухе."),
    block([key_pressed(32), c("is-on-floor", "Player_Base", behavior="Platform", inverted=True),
           c("is-by-wall", "Player_Base", {"side": "left"}, behavior="Platform")], [
        a("set-vector-y", "Player_Base", {"vector-y": "-700"}, behavior="Platform"),
        a("set-vector-x", "Player_Base", {"vector-x": "320"}, behavior="Platform"),
    ]),
    block([key_pressed(38), c("is-on-floor", "Player_Base", behavior="Platform", inverted=True),
           c("is-by-wall", "Player_Base", {"side": "left"}, behavior="Platform")], [
        a("set-vector-y", "Player_Base", {"vector-y": "-700"}, behavior="Platform"),
        a("set-vector-x", "Player_Base", {"vector-x": "320"}, behavior="Platform"),
    ]),
    block([key_pressed(87), c("is-on-floor", "Player_Base", behavior="Platform", inverted=True),
           c("is-by-wall", "Player_Base", {"side": "left"}, behavior="Platform")], [
        a("set-vector-y", "Player_Base", {"vector-y": "-700"}, behavior="Platform"),
        a("set-vector-x", "Player_Base", {"vector-x": "320"}, behavior="Platform"),
    ]),
    block([key_pressed(32), c("is-on-floor", "Player_Base", behavior="Platform", inverted=True),
           c("is-by-wall", "Player_Base", {"side": "right"}, behavior="Platform")], [
        a("set-vector-y", "Player_Base", {"vector-y": "-700"}, behavior="Platform"),
        a("set-vector-x", "Player_Base", {"vector-x": "-320"}, behavior="Platform"),
    ]),
    block([key_pressed(38), c("is-on-floor", "Player_Base", behavior="Platform", inverted=True),
           c("is-by-wall", "Player_Base", {"side": "right"}, behavior="Platform")], [
        a("set-vector-y", "Player_Base", {"vector-y": "-700"}, behavior="Platform"),
        a("set-vector-x", "Player_Base", {"vector-x": "-320"}, behavior="Platform"),
    ]),
    block([key_pressed(87), c("is-on-floor", "Player_Base", behavior="Platform", inverted=True),
           c("is-by-wall", "Player_Base", {"side": "right"}, behavior="Platform")], [
        a("set-vector-y", "Player_Base", {"vector-y": "-700"}, behavior="Platform"),
        a("set-vector-x", "Player_Base", {"vector-x": "-320"}, behavior="Platform"),
    ]),
    block([key_pressed(37), key_pressed(65)], [
        a("set-animation", "Clown", {"animation": '"Walk_Left"', "from": "beginning"})
    ], is_or=True),
    block([key_pressed(39), key_pressed(68)], [
        a("set-animation", "Clown", {"animation": '"Walk_Right"', "from": "beginning"})
    ], is_or=True),
    block([c("on-jump", "Player_Base", behavior="Platform")], [
        a("set-animation", "Clown", {"animation": '"Walk_Up"', "from": "beginning"})
    ]),
    block([c("on-landed", "Player_Base", behavior="Platform")], [
        a("set-animation", "Clown", {"animation": '"Walk_Down"', "from": "beginning"})
    ]),
    block([c("is-falling", "Player_Base", behavior="Platform")], [
        a("set-animation", "Clown", {"animation": '"Fall"', "from": "current-frame"})
    ]),
    block([c("every-tick")], [
        a("set-position", "Clown", {"x": "Player_Base.X", "y": "Player_Base.Y"})
    ]),
]))

# ---------------- attack ----------------
events.append(group("Атака", "Маленький бросает нос, большой бьёт пружиной вблизи.", [
    block([key_pressed(74), cmp_var("form", 0, "0")], [
        a("set-animation", "Clown", {"animation": '"Attack"', "from": "beginning"}),
        a("create-object", "System", {
            "object-to-create": "Nose", "layer": '"Scene"',
            "x": "Player_Base.X + dir * 24", "y": "Player_Base.Y - 25",
            "create-hierarchy": False, "template-name": '""'}),
        a("set-angle-of-motion", "Nose", {"angle": "dir > 0 ? 0 : 180"}, behavior="Bullet"),
        a("set-speed", "Nose", {"speed": "420"}, behavior="Bullet"),
    ]),
    block([key_pressed(74), cmp_var("form", 1, "1")], [
        a("set-animation", "Clown", {"animation": '"Attack"', "from": "beginning"}),
        a("create-object", "System", {
            "object-to-create": "HitBox", "layer": '"Scene"',
            "x": "Player_Base.X + dir * 40", "y": "Player_Base.Y - 30",
            "create-hierarchy": False, "template-name": '""'}),
        a("start-timer", "HitBox", {"duration": "0.12", "type": "once", "tag": '"hit"'}, behavior="Timer"),
    ]),
    block([c("on-animation-finished", "Clown", {"animation": '"Attack"'})], [
        a("set-animation", "Clown", {"animation": '"Walk_Down"', "from": "beginning"})
    ]),
]))

# ---------------- projectiles ----------------
events.append(group("Снаряды", "Нос и чужие искры: попадания, смерть врагов, границы сцены.", [
    block([c("on-collision-with-another-object", "Nose", {"object": "Enemy"})], [
        a("set-instvar-value", "Enemy", {"instance-variable": "hp", "value": "Enemy.hp - (1 + upg_dmg)"}),
        a("destroy", "Nose"),
    ], children=[
        block([c("compare-instance-variable", "Enemy", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Enemy"),
            set_var("coins", "coins + 1"),
        ])
    ]),
    block([c("on-collision-with-another-object", "Nose", {"object": "Shooter"})], [
        a("set-instvar-value", "Shooter", {"instance-variable": "hp", "value": "Shooter.hp - (1 + upg_dmg)"}),
        a("destroy", "Nose"),
    ], children=[
        block([c("compare-instance-variable", "Shooter", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Shooter"),
            set_var("coins", "coins + 1"),
        ])
    ]),
    block([c("on-collision-with-another-object", "Nose", {"object": "Boss"})], [
        a("set-instvar-value", "Boss", {"instance-variable": "hp", "value": "Boss.hp - (1 + upg_dmg)"}),
        a("set-text", "Boss_HP", {"text": '"ХРАНИТЕЛЬ ТИШИНЫ: " & max(Boss.hp, 0)'}),
        a("destroy", "Nose"),
    ], children=[
        block([c("compare-instance-variable", "Boss", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Boss"),
            a("wait", "System", {"seconds": "1.5", "use-timescale": True}),
            a("go-to-layout", "System", {"layout": "Win"}),
        ])
    ]),
    block([c("on-collision-with-another-object", "Nose", {"object": "Cage"})], [a("destroy", "Nose")]),
    block([c("on-collision-with-another-object", "Nose", {"object": "Crates"})], [a("destroy", "Nose")]),
    block([c("on-collision-with-another-object", "Nose", {"object": "Ground"})], [a("destroy", "Nose")]),
    block([c("compare-x", "Nose", {"comparison": 4, "x-co-ordinate": "1330"})], [a("destroy", "Nose")]),
    block([c("compare-x", "Nose", {"comparison": 2, "x-co-ordinate": "-50"})], [a("destroy", "Nose")]),

    block([c("on-collision-with-another-object", "HitBox", {"object": "Enemy"}),
           c("compare-instance-variable", "HitBox", {"instance-variable": "hit", "comparison": 0, "value": "0"})], [
        a("set-instvar-value", "HitBox", {"instance-variable": "hit", "value": "1"}),
        a("set-instvar-value", "Enemy", {"instance-variable": "hp", "value": "Enemy.hp - (1 + upg_dmg)"}),
    ], children=[
        block([c("compare-instance-variable", "Enemy", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Enemy"),
            set_var("coins", "coins + 1"),
        ])
    ]),
    block([c("on-collision-with-another-object", "HitBox", {"object": "Shooter"}),
           c("compare-instance-variable", "HitBox", {"instance-variable": "hit", "comparison": 0, "value": "0"})], [
        a("set-instvar-value", "HitBox", {"instance-variable": "hit", "value": "1"}),
        a("set-instvar-value", "Shooter", {"instance-variable": "hp", "value": "Shooter.hp - (1 + upg_dmg)"}),
    ], children=[
        block([c("compare-instance-variable", "Shooter", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Shooter"),
            set_var("coins", "coins + 1"),
        ])
    ]),
    block([c("on-collision-with-another-object", "HitBox", {"object": "Boss"}),
           c("compare-instance-variable", "HitBox", {"instance-variable": "hit", "comparison": 0, "value": "0"})], [
        a("set-instvar-value", "HitBox", {"instance-variable": "hit", "value": "1"}),
        a("set-instvar-value", "Boss", {"instance-variable": "hp", "value": "Boss.hp - (1 + upg_dmg)"}),
        a("set-text", "Boss_HP", {"text": '"ХРАНИТЕЛЬ ТИШИНЫ: " & max(Boss.hp, 0)'}),
    ], children=[
        block([c("compare-instance-variable", "Boss", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Boss"),
            a("wait", "System", {"seconds": "1.5", "use-timescale": True}),
            a("go-to-layout", "System", {"layout": "Win"}),
        ])
    ]),
    block([c("on-timer", "HitBox", {"tag": '"hit"'}, behavior="Timer")], [a("destroy", "HitBox")]),
]))

# ---------------- gears ----------------
events.append(group("Шестерёнки", "Сбор шестерёнок и счётчик.", [
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Gear"})], [
        a("destroy", "Gear"),
        set_var("gears", "gears + 1"),
        set_var("coins", "coins + 1"),
        a("set-text", "HUD_Gears", {"text": '"ШЕСТЕРЁНКИ: " & gears & " / 5"'}),
    ]),
]))

# ---------------- health ----------------
events.append(group("Здоровье", "Сердца, урон и рестарт.", [
    {"eventType": "function-block", "functionName": "HurtPlayer",
     "functionDescription": "Отнимает сердце и возвращает игрока на старт.",
     "functionReturnType": "none", "functionParameters": [], "conditions": [],
     "actions": [
         set_var("hp", "hp - 1"),
         a("set-text", "HUD_HP", {"text": heart_text()}),
         a("set-position", "Player_Base", {"x": "90", "y": "600"}),
     ],
     "children": [
         block([cmp_var("hp", 3, "0")], [set_var("coins", "levelStartCoins"), set_var("gears", "0"), a("restart-layout")]),
     ],
     "sid": sid()},
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Enemy"})], [call("HurtPlayer")]),
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Shooter"})], [call("HurtPlayer")]),
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Boss"})], [call("HurtPlayer")]),
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Spike"})], [call("HurtPlayer")]),
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Spark"})], [
        a("destroy", "Spark"),
        call("HurtPlayer"),
    ]),
    block([c("compare-y", "Player_Base", {"comparison": 4, "y-co-ordinate": "LayoutHeight + 80"})], [
        set_var("coins", "levelStartCoins"), set_var("gears", "0"), a("restart-layout")]),
]))

# ---------------- hazards ----------------
events.append(group("Опасности", "Батут подбрасывает, рельсы ускоряют.", [
    block([c("on-collision-with-another-object", "Player_Base", {"object": "Trampoline"})], [
        a("set-vector-y", "Player_Base", {"vector-y": "-950"}, behavior="Platform"),
    ]),
    block([c("every-tick"), c("is-overlapping-another-object", "Player_Base", {"object": "Rail"})], [
        a("set-max-speed", "Player_Base", {"max-speed": "baseSpeed * 1.6"}, behavior="Platform"),
    ]),
    block([c("every-tick"), c("is-overlapping-another-object", "Player_Base", {"object": "Rail"}, inverted=True)], [
        a("set-max-speed", "Player_Base", {"max-speed": "baseSpeed"}, behavior="Platform"),
    ]),
]))

# ---------------- enemies ----------------
events.append(group("Враги", "Ближний бой видит игрока и замахивается, дальний стреляет искрами.", [
    block([c("every-tick"), c("has-los-to-object", "Enemy", {"object": "Player_Base", "image-point": "0"}, behavior="LOS"),
           dist_lt("Enemy", "Player_Base", 320)], [
        a("set-x", "Enemy", {"x": "Self.X + sign(Player_Base.X - Self.X) * 70 * dt"}),
        a("set-mirrored", "Enemy", {"state": "Self.X < Player_Base.X ? \"not-mirrored\" : \"mirrored\""}),
    ]),
    block([c("every-tick"), c("has-los-to-object", "Enemy", {"object": "Player_Base", "image-point": "0"}, behavior="LOS"),
           dist_lt("Enemy", "Player_Base", 80),
           c("is-timer-running", "Enemy", {"tag": '"atk"'}, behavior="Timer", inverted=True)], [
        a("start-timer", "Enemy", {"duration": "0.35", "type": "once", "tag": '"atk"'}, behavior="Timer"),
    ]),
    block([c("on-timer", "Enemy", {"tag": '"atk"'}, behavior="Timer"), dist_lt("Enemy", "Player_Base", 95)], [
        call("HurtPlayer"),
    ]),
    block([c("every-x-seconds", "System", {"interval-seconds": "1.45"}),
           c("has-los-to-object", "Shooter", {"object": "Player_Base", "image-point": "0"}, behavior="LOS"),
           dist_lt("Shooter", "Player_Base", 410)], [
        a("create-object", "System", {
            "object-to-create": "Spark", "layer": '"Scene"',
            "x": "Shooter.X", "y": "Shooter.Y - 60",
            "create-hierarchy": False, "template-name": '""'}),
        a("set-angle-of-motion", "Spark", {"angle": "angle(Shooter.X, Shooter.Y - 60, Player_Base.X, Player_Base.Y - 20)"}, behavior="Bullet"),
        a("set-speed", "Spark", {"speed": "305"}, behavior="Bullet"),
    ]),
    block([c("on-collision-with-another-object", "Spark", {"object": "Cage"})], [a("destroy", "Spark")]),
    block([c("on-collision-with-another-object", "Spark", {"object": "Crates"})], [a("destroy", "Spark")]),
    block([c("on-collision-with-another-object", "Spark", {"object": "Ground"})], [a("destroy", "Spark")]),
]))

# ---------------- boss ----------------
events.append(group("Босс", "Хранитель Тишины: залпы искр, вторая фаза после половины здоровья.", [
    block([c("every-x-seconds", "System", {"interval-seconds": "2.0"}), layout_is("Level 3")], [
        a("create-object", "System", {
            "object-to-create": "Spark", "layer": '"Scene"',
            "x": "Boss.X", "y": "Boss.Y - 90",
            "create-hierarchy": False, "template-name": '""'}),
        a("set-angle-of-motion", "Spark", {"angle": "angle(Boss.X, Boss.Y - 90, Player_Base.X, Player_Base.Y - 20) - 12"}, behavior="Bullet"),
        a("set-speed", "Spark", {"speed": "240"}, behavior="Bullet"),
        a("create-object", "System", {
            "object-to-create": "Spark", "layer": '"Scene"',
            "x": "Boss.X", "y": "Boss.Y - 90",
            "create-hierarchy": False, "template-name": '""'}),
        a("set-angle-of-motion", "Spark", {"angle": "angle(Boss.X, Boss.Y - 90, Player_Base.X, Player_Base.Y - 20)"}, behavior="Bullet"),
        a("set-speed", "Spark", {"speed": "240"}, behavior="Bullet"),
        a("create-object", "System", {
            "object-to-create": "Spark", "layer": '"Scene"',
            "x": "Boss.X", "y": "Boss.Y - 90",
            "create-hierarchy": False, "template-name": '""'}),
        a("set-angle-of-motion", "Spark", {"angle": "angle(Boss.X, Boss.Y - 90, Player_Base.X, Player_Base.Y - 20) + 12"}, behavior="Bullet"),
        a("set-speed", "Spark", {"speed": "240"}, behavior="Bullet"),
    ]),
    block([c("every-x-seconds", "System", {"interval-seconds": "1.1"}), layout_is("Level 3"),
           c("compare-instance-variable", "Boss", {"instance-variable": "hp", "comparison": 3, "value": "26"})], [
        a("create-object", "System", {
            "object-to-create": "Spark", "layer": '"Scene"',
            "x": "Boss.X", "y": "Boss.Y - 70",
            "create-hierarchy": False, "template-name": '""'}),
        a("set-angle-of-motion", "Spark", {"angle": "angle(Boss.X, Boss.Y - 70, Player_Base.X, Player_Base.Y - 20)"}, behavior="Bullet"),
        a("set-speed", "Spark", {"speed": "300"}, behavior="Bullet"),
    ]),
    block([c("every-tick"), layout_is("Level 3"),
           c("compare-x", "Boss", {"comparison": 4, "x-co-ordinate": "1180"})], [
        a("set-position", "Boss", {"x": "1180", "y": "Boss.Y"})]),
    block([c("every-tick"), layout_is("Level 3"),
           c("compare-x", "Boss", {"comparison": 2, "x-co-ordinate": "960"})], [
        a("set-position", "Boss", {"x": "960", "y": "Boss.Y"})]),
]))

# ---------------- finish ----------------
events.append(group("Финиш уровня", "Дойти до правого края и собрать минимум 5 шестерёнок.", [
    block([c("compare-x", "Player_Base", {"comparison": 4, "x-co-ordinate": "1150"}),
           cmp_var("gears", 5, "5"), layout_is("Level 1")], [
        set_var("targetLayout", '"Level 2"'),
        a("go-to-layout", "System", {"layout": "Shop"}),
    ]),
    block([c("compare-x", "Player_Base", {"comparison": 4, "x-co-ordinate": "1150"}),
           cmp_var("gears", 5, "5"), layout_is("Level 2")], [
        set_var("targetLayout", '"Level 3"'),
        a("go-to-layout", "System", {"layout": "Shop"}),
    ]),
]))


events.append(group("Пауза", "Esc останавливает игру и показывает плашку.", [
    block([key_pressed(27), cmp_var("paused", 0, "0")], [
        set_var("paused", "1"),
        a("set-time-scale", "System", {"time-scale": "0"}),
        a("set-visible", "Pause_Text", {"visibility": "visible"}),
    ]),
    block([key_pressed(27), cmp_var("paused", 1, "1")], [
        set_var("paused", "0"),
        a("set-time-scale", "System", {"time-scale": "1"}),
        a("set-visible", "Pause_Text", {"visibility": "invisible"}),
    ]),
]))

def click_obj(name):
    return c("on-object-clicked", "Mouse", {
        "mouse-button": "left", "click-type": "clicked", "object-clicked": name})

events.append(group("Меню", "Главное меню: новая игра и продолжение.", [
    block([c("on-start-of-layout"), layout_is("Menu")], [
        set_var("targetLayout", '"Level 1"'),
        a("check-item-exists", "LocalStorage", {"key": '"save"'}),
    ]),
    block([c("on-item-exists", "LocalStorage", {"key": '"save"'})], [
        a("set-text", "Menu_Continue", {"text": '"ПРОДОЛЖИТЬ"'}),
    ]),
    block([c("on-item-missing", "LocalStorage", {"key": '"save"'})], [
        a("set-text", "Menu_Continue", {"text": '"ПРОДОЛЖИТЬ (нет сохранения)"'}),
    ]),
    block([click_obj("Menu_Settings")], [
        a("go-to-layout", "System", {"layout": "Settings"}),
    ]),
    block([click_obj("Menu_New")], [
        set_var("coins", "0"), set_var("upg_hp", "0"), set_var("upg_spd", "0"), set_var("upg_dmg", "0"),
        set_var("form", "0"), set_var("maxhp", "3"), set_var("hp", "3"),
        set_var("targetLayout", '"Level 1"'),
        a("remove-item", "LocalStorage", {"key": '"save"'}),
        a("go-to-layout", "System", {"layout": "Diary"}),
    ]),
    block([click_obj("Menu_Continue")], [
        a("get-item", "LocalStorage", {"key": '"save"'}),
    ]),
    block([c("on-item-get", "LocalStorage", {"key": '"save"'})], [
        set_var("targetLayout", 'tokenat(LocalStorage.itemvalue, 0, "|")'),
        set_var("hp", 'tokenat(LocalStorage.itemvalue, 1, "|")'),
        set_var("maxhp", 'tokenat(LocalStorage.itemvalue, 2, "|")'),
        set_var("form", 'tokenat(LocalStorage.itemvalue, 3, "|")'),
        set_var("coins", 'tokenat(LocalStorage.itemvalue, 4, "|")'),
        set_var("upg_hp", 'tokenat(LocalStorage.itemvalue, 5, "|")'),
        set_var("upg_spd", 'tokenat(LocalStorage.itemvalue, 6, "|")'),
        set_var("upg_dmg", 'tokenat(LocalStorage.itemvalue, 7, "|")'),
        a("go-to-layout", "System", {"layout": "Diary"}),
    ]),
]))

events.append(group("Дневник", "Запись создателя парка перед каждым уровнем.", [
    block([c("on-start-of-layout"), layout_is("Diary"), cmp_var("targetLayout", 0, '"Level 1"')], [
        a("set-text", "Diary_Title", {"text": '"ЗАПИСЬ ПЕРВАЯ"'}),
        a("set-text", "Diary_Text", {"text": '"Двенадцатое марта. Сегодня я в последний раз завёл Главную карусель Радости — и она запела. Люди говорят, будто я построил парк. Неправда: я построил место, где город учился смеяться. Каждую шестерёнку я вытачивал сам и прятал по аттракционам — пусть радость достаётся тем, кто не боится заглянуть в тёмный угол. Мои заводные помощники разносят смех по аллеям, а клоун Клёпа — лучшая моя работа. Пока карусель крутится, тьме сюда не пройти."'}),
    ]),
    block([c("on-start-of-layout"), layout_is("Diary"), cmp_var("targetLayout", 0, '"Level 2"')], [
        a("set-text", "Diary_Title", {"text": '"ЗАПИСЬ ВТОРАЯ. ПОСЛЕДНЯЯ"'}),
        a("set-text", "Diary_Text", {"text": '"Оно пришло в ночь большого представления. Не через ворота — через нас: через усталость, зависть и зевки в последних рядах. Хранитель Тишины вырос из тени под каруселью и за один час заглушил смех. Механизмы заржавели, помощники потухли и встали стражами пустых аллей. Я успел лишь разбросать шестерёнки по парку и остановить Главную карусель, запечатав её сердце. Если ты читаешь это, Клёпа, — прости. Собери шестерёнки, пройди парк и запусти карусель. Верни радость. Ты последний, кто помнит, как она звучит."'}),
    ]),
    block([c("on-start-of-layout"), layout_is("Diary"), cmp_var("targetLayout", 0, '"Level 3"')], [
        a("set-text", "Diary_Title", {"text": '"ЗАПИСЬ ТРЕТЬЯ. ШПРЕХШТАЛМЕЙСТЕР"'}),
        a("set-text", "Diary_Text", {"text": '"Оно выбрало себе лицо. Хранитель Тишины не всегда был безымянным: когда-то он выходил на манеж в цилиндре и с улыбкой до ушей, и весь парк хлопал. Потом аплодисменты стихли, и он остался один в пустом шатре. Теперь он ходит, бегает и прыгает по арене, раскрывает над головой рваный купол, а когда ему мало — уходит в землю, как в люк. У него есть паузы: после прыжка, после выныривания и после того, как сложит купол. В эти секунды он стоит, будто ждёт аплодисментов. Это твой момент: бей в маску. Клёпа, он не устаёт — но у него есть паузы."'}),
    ]),
    block([click_obj("Diary_Next")], [
        a("go-to-layout-by-name", "System", {"layout": "targetLayout"}),
    ]),
]))

events.append(group("Магазин", "Улучшения за шестерёнки между уровнями.", [
    block([c("on-start-of-layout"), layout_is("Shop")], [
        a("set-text", "Shop_Coins", {"text": '"ШЕСТЕРЁНКИ: " & coins'}),
        a("set-text", "Shop_HP", {"text": '"СЕРДЦА +1 — 3   (куплено: " & upg_hp & ")"'}),
        a("set-text", "Shop_Speed", {"text": '"СКОРОСТЬ +10% — 3   (куплено: " & upg_spd & ")"'}),
        a("set-text", "Shop_Damage", {"text": '"УРОН +1 — 4   (куплено: " & upg_dmg & ")"'}),
    ]),
    block([click_obj("Shop_HP"), cmp_var("coins", 5, "3"), cmp_var("upg_hp", 3, "2")], [
        set_var("coins", "coins - 3"), set_var("upg_hp", "upg_hp + 1"), set_var("maxhp", "3 + upg_hp"), set_var("hp", "maxhp"),
        a("set-text", "Shop_Coins", {"text": '"ШЕСТЕРЁНКИ: " & coins'}),
        a("set-text", "Shop_HP", {"text": '"СЕРДЦА +1 — 3   (куплено: " & upg_hp & ")"'}),
    ]),
    block([click_obj("Shop_Speed"), cmp_var("coins", 5, "3"), cmp_var("upg_spd", 3, "2")], [
        set_var("coins", "coins - 3"), set_var("upg_spd", "upg_spd + 1"),
        a("set-text", "Shop_Coins", {"text": '"ШЕСТЕРЁНКИ: " & coins'}),
        a("set-text", "Shop_Speed", {"text": '"СКОРОСТЬ +10% — 3   (куплено: " & upg_spd & ")"'}),
    ]),
    block([click_obj("Shop_Damage"), cmp_var("coins", 5, "4"), cmp_var("upg_dmg", 3, "2")], [
        set_var("coins", "coins - 4"), set_var("upg_dmg", "upg_dmg + 1"),
        a("set-text", "Shop_Coins", {"text": '"ШЕСТЕРЁНКИ: " & coins'}),
        a("set-text", "Shop_Damage", {"text": '"УРОН +1 — 4   (куплено: " & upg_dmg & ")"'}),
    ]),
    block([click_obj("Shop_Next")], [
        a("go-to-layout-by-name", "System", {"layout": "targetLayout"}),
    ]),
]))

events.append(group("Победа", "Финальный экран.", [
    block([c("on-start-of-layout"), layout_is("Win")], [
        a("remove-item", "LocalStorage", {"key": '"save"'}),
    ]),
    block([click_obj("Win_Menu")], [
        a("go-to-layout", "System", {"layout": "Menu"}),
    ]),
]))

events.append(group("Настройки", "Экран с раскладкой управления.", [
    block([click_obj("Settings_Back")], [
        a("go-to-layout", "System", {"layout": "Menu"}),
    ]),
]))

sheet = {"name": "Game", "events": events, "sid": sid()}
write_json(os.path.join("eventSheets", "Game.json"), sheet)

# ---------------- project ----------------
icons = []
for fn, s in (("icon-16.png", 1), ("icon-32.png", 2), ("icon-114.png", 3), ("icon-128.png", 4),
              ("icon-256.png", 5), ("loading-logo.png", 6)):
    icons.append({"name": fn, "type": "image/png", "sid": sid()})

used = [
    ("plugin", "Sprite", "Sprite"), ("plugin", "TiledBg", "Tiled Background"),
    ("plugin", "Text", "Text"), ("plugin", "Keyboard", "Keyboard"), ("plugin", "Mouse", "Mouse"),
    ("plugin", "LocalStorage", "Local storage"),
    ("behavior", "Platform", "Platform"), ("behavior", "solid", "Solid"), ("behavior", "Sin", "Sine"),
    ("behavior", "Bullet", "Bullet"), ("behavior", "LOS", "Line of sight"),
    ("behavior", "Timer", "Timer"),
]
project = {
    "projectFormatVersion": 1, "savedWithRelease": 18400, "name": "Nocturne Circus",
    "runtime": "c3", "useWorker": False, "bundleAddons": False,
    "usedAddons": [{"type": t, "id": i, "name": n, "author": "Scirra", "version": "r184", "bundled": False}
                   for t, i, n in used],
    "uniqueId": "nc7circus1840",
    "objectTypes": {"items": list(objects.keys()), "subfolders": []},
    "autosaveData": None, "containers": [], "families": {"items": [], "subfolders": []},
    "layouts": {"items": ["Menu", "Diary", "Level 1", "Level 2", "Level 3", "Shop", "Win", "Settings"], "subfolders": []},
    "eventSheets": {"items": ["Game"], "subfolders": []},
    "rootFileFolders": {
        "script": {"items": [], "subfolders": []}, "sound": {"items": [], "subfolders": []},
        "music": {"items": [], "subfolders": []}, "video": {"items": [], "subfolders": []},
        "font": {"items": [], "subfolders": []},
        "icon": {"items": icons, "subfolders": []},
        "general": {"items": [], "subfolders": []},
    },
    "timelines": {"items": [], "subfolders": [{"items": [], "subfolders": []}]},
    "properties": {
        "description": "Ночной цирк: платформер про клоуна Клёпу. Три уровня и бой с Хранителем Тишины. Логика собрана событиями Construct.",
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
    "viewportWidth": 1280, "viewportHeight": 720, "firstLayout": "Menu",
}
write_json("project.c3proj", project)

# ---------------- zip ----------------
c3p_path = C3P
if os.path.exists(c3p_path):
    os.remove(c3p_path)
with zipfile.ZipFile(c3p_path, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for root, dirs, files in os.walk(OUT):
        for fn in sorted(files):
            full = os.path.join(root, fn)
            rel = os.path.relpath(full, OUT).replace("\\", "/")
            z.write(full, rel)
print("c3p:", c3p_path, os.path.getsize(c3p_path))
print("objects:", len(objects), "sids:", len(_sids))
