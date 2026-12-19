# -*- coding: utf-8 -*-
"""Build Nocturne Circus Hybrid (Construct objects + JS gameplay + event-sheet UI).

Input : ИТОГ_NocturneCircus-Native.c3p (native objects/sprites, no embedded HTML)
Output: ИТОГ_NocturneCircus-Hybrid.c3p

The output is a real Construct 3 project:
  * scripts/main.js  - ASCII-packed JavaScript gameplay module;
  * eventSheets/Game.json - editable Construct events for every UI screen;
  * layouts/*.json - reconstructed UI screens and overlay layers.
No iframe, no embed, no external HTML.
"""
from __future__ import annotations
import copy, json, random, struct, zlib, zipfile
from collections import OrderedDict
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
BASE = ROOT / "ИТОГ_NocturneCircus-Native.c3p"
OUT = ROOT / "ИТОГ_NocturneCircus-Hybrid.c3p"
SCRIPT_SRC = HERE / "main.js"
V3 = ROOT / "NocturneCircus-v3"

rng = random.Random(20261218)
used_sids = set()
def sid():
    while True:
        v = rng.randrange(500_000_000_000_000, 899_999_999_999_999)
        if v not in used_sids:
            used_sids.add(v); return v

uid_counter = 20000
def uid():
    global uid_counter
    uid_counter += 1
    return uid_counter

# Palette from style.css
INK = [1, 0.878, 0.678, 1]
ORANGE = [1, 0.604, 0.4, 1]
RED = [1, 0.322, 0.431, 1]
DIM = [0.741, 0.569, 0.635, 1]
BODY = [0.83, 0.78, 0.7, 1]
MUTED = [0.66, 0.61, 0.52, 1]
NIGHT = [0.063, 0.047, 0.106, 1]
NIGHT2 = [0.10, 0.075, 0.17, 1]
BORDER = [0.78, 0.424, 0.384, 1]
PRIMARY = [0.50, 0.176, 0.286, 1]
PRIMARY_HI = [0.27, 0.17, 0.28, 1]
BACKDROP = [0.025, 0.028, 0.06, 0.80]
SOFT_BACKDROP = [0.03, 0.03, 0.065, 0.72]
PANEL_DARK = [0.071, 0.052, 0.125, 1]

NEW_TEXT = [
    "UI_Text", "Diary_Page", "Shop_BigJump",
    "Pause_Resume", "Pause_SaveExit", "Pause_Settings", "Pause_Menu",
    "Death_Text", "Death_Cause", "Death_Stats", "Death_Retry", "Death_Menu",
    "Settings_Reset", "Bind_Left", "Bind_Right", "Bind_Jump", "Bind_Attack", "Bind_Size", "Bind_Interact",
    "Brightness_Label", "Brightness_Down", "Brightness_Up", "Volume_Label", "Volume_Down", "Volume_Up",
]
NEW_PANEL = ["UI_Panel", "Pause_Panel", "Death_Panel", "Settings_Panel", "Brightness_Dim", "Brightness_Boost"]

def text_obj(t, text, x, y, w, h, size, color=INK, *, bold=False, italic=False, font="Arial", align="left", valign="top", visible=True):
    return {
        "type": t,
        "properties": {
            "text": text, "enable-bbcode": False, "font": font, "size": size, "line-height": 0,
            "bold": bool(bold), "italic": bool(italic), "color": list(color),
            "horizontal-alignment": align, "vertical-alignment": valign,
            "wrapping": "word", "initially-visible": bool(visible), "origin": "top-left"
        },
        "uid": uid(), "instanceVariables": {}, "behaviors": {},
        "world": {"x": x, "y": y, "width": w, "height": h, "originX": 0, "originY": 0, "color": [1, 1, 1, 1], "angle": 0, "zElevation": 0}
    }

def panel_obj(t, x, y, w, h, color, visible=True):
    return {
        "type": t,
        "properties": {"initially-visible": bool(visible), "initial-animation": "Default", "initial-frame": 0, "enable-collisions": True, "live-preview": False},
        "uid": uid(), "instanceVariables": {}, "behaviors": {},
        "world": {"x": x, "y": y, "width": w, "height": h, "originX": 0, "originY": 0, "color": list(color), "angle": 0, "zElevation": 0}
    }

def card(instances, panel_type, x, y, w, h, fill=NIGHT, border=BORDER, border_w=3, visible=True, label=None):
    """Bordered dialog card made from two stretched tinted sprites."""
    instances.append(panel_obj(panel_type, x - border_w, y - border_w, w + border_w * 2, h + border_w * 2, border, visible))
    instances.append(panel_obj(panel_type, x, y, w, h, fill, visible))

def button_bg(instances, panel_type, x, y, w, h, primary=False, visible=True):
    # thin border + fill
    instances.append(panel_obj(panel_type, x - 2, y - 2, w + 4, h + 4, ORANGE if primary else [0.70, 0.42, 0.48, 1], visible))
    instances.append(panel_obj(panel_type, x, y, w, h, PRIMARY if primary else [0.09, 0.067, 0.149, 1], visible))

def scale_ui(instances, factor=0.75):
    """Convert the 1280x720 design space to the project's 960x540 UI layouts.

    Construct's runtime viewport is 960x540.  layout.scale=0.75 shrinks content
    around the centre (bad: black stripes/clipping); scaling the actual layout
    instances keeps scale=1 and fills all 960x540 pixels exactly.
    """
    out = copy.deepcopy(instances)
    for inst in out:
        w = inst.get("world")
        if w:
            for k in ("x", "y", "width", "height"):
                if k in w: w[k] = round(w[k] * factor, 4)
        p = inst.get("properties", {})
        if "size" in p:
            p["size"] = max(1, int(round(p["size"] * factor)))
    return out

# ---------------------------------------------------------------------------
# 1. Menu
# ---------------------------------------------------------------------------
def menu_ui():
    a = []
    a.append(panel_obj("UI_Panel", 0, 0, 1280, 720, [0.03, 0.025, 0.07, 0.72]))
    a.append(panel_obj("UI_Panel", 0, 0, 800, 720, [0.045, 0.03, 0.09, 0.58]))
    a.append(text_obj("UI_Text", "ЛУНА ВЫШЛА · ШОУ НАЧИНАЕТСЯ", 92, 42, 760, 26, 15, ORANGE, bold=True))
    # Construct's Text plugin clips a multi-line static initial value in this
    # build, so the two huge poster lines are two independent text instances.
    a.append(text_obj("Menu_Title", "NOCTURNE", 82, 70, 920, 118, 98, INK, bold=True, font="Courier New"))
    a.append(text_obj("UI_Text", "CIRCUS", 82, 185, 920, 118, 98, RED, bold=True, font="Courier New"))
    a.append(text_obj("Menu_Sub", "последний клоун ночного цирка", 94, 303, 800, 34, 17, [0.894, 0.663, 0.529, 1]))
    # buttons
    for i, (nm, label, y, primary) in enumerate([
        ("Menu_New", "НОВАЯ ИГРА   ↗", 356, True),
        ("Menu_Continue", "ЗАГРУЗИТЬ СОХРАНЕНИЕ   ↘", 412, False),
        ("Menu_Settings", "НАСТРОЙКИ   ⚙", 468, False),
    ]):
        button_bg(a, "UI_Panel", 94, y, 410, 48, primary)
        a.append(text_obj(nm, label, 110, y + 9, 378, 34, 17, INK, bold=True))
    a.append(text_obj("Menu_Hint", "A / D ИЛИ ← / → — ДВИЖЕНИЕ   ПРОБЕЛ / ↑ — ПРЫЖОК · SHIFT — РАЗМЕР · J — АТАКА", 94, 560, 1090, 38, 12, [0.67, 0.64, 0.58, 1]))
    # Entry-page issue badge ("Nº 02") removed at the user's request.
    a.append(text_obj("UI_Text", "✦ ЦИРК НЕ СПИТ ✦", 94, 676, 360, 22, 10, DIM))
    return a

# ---------------------------------------------------------------------------
# 2. Diary
# ---------------------------------------------------------------------------
def diary_ui():
    a = []
    a.append(panel_obj("UI_Panel", 0, 0, 1280, 720, BACKDROP))
    card(a, "UI_Panel", 308, 52, 664, 616)
    a.append(text_obj("UI_Text", "ДНЕВНИК СОЗДАТЕЛЯ ПАРКА", 346, 82, 590, 24, 13, ORANGE, bold=True))
    a.append(text_obj("Diary_Title", "Запись первая", 346, 111, 590, 46, 32, INK, bold=True))
    a.append(text_obj("Diary_Text", "…", 346, 174, 590, 354, 15, BODY))
    a.append(text_obj("Diary_Page", "СТРАНИЦА 1 / 4 · УРОВЕНЬ 1 / 3", 346, 538, 590, 24, 12, DIM))
    button_bg(a, "UI_Panel", 346, 590, 590, 48, True)
    a.append(text_obj("Diary_Next", "ПРОДОЛЖИТЬ   ↗", 360, 598, 562, 34, 18, INK, bold=True))
    return a

# ---------------------------------------------------------------------------
# 3. Shop
# ---------------------------------------------------------------------------
def shop_ui():
    a = []
    a.append(panel_obj("UI_Panel", 0, 0, 1280, 720, BACKDROP))
    card(a, "UI_Panel", 218, 52, 844, 616)
    a.append(text_obj("UI_Text", "МЕЖДУ АКТАМИ · ЛАВКА ШЕСТЕРЁНОК", 264, 80, 550, 24, 13, ORANGE, bold=True))
    a.append(text_obj("Shop_Title", "ЛАВКА", 262, 106, 480, 56, 40, INK, bold=True))
    a.append(text_obj("Shop_Coins", "⚙ У ТЕБЯ: 0 ШЕСТЕРОК", 730, 120, 296, 34, 16, ORANGE, bold=True, align="right"))
    rows = [("Shop_HP", 190), ("Shop_Speed", 260), ("Shop_Damage", 330), ("Shop_BigJump", 400)]
    for nm, y in rows:
        a.append(panel_obj("UI_Panel", 264, y, 752, 60, NIGHT2))
        a.append(panel_obj("UI_Panel", 264, y, 4, 60, BORDER))
        a.append(text_obj(nm, "УЛУЧШЕНИЕ — 4 ⚙", 286, y + 14, 704, 32, 17, INK))
    a.append(text_obj("UI_Text", "Каждое улучшение стоит 4 шестерёнки", 264, 602, 470, 26, 12, MUTED))
    button_bg(a, "UI_Panel", 870, 585, 150, 48, True)
    a.append(text_obj("Shop_Next", "ДАЛЬШЕ   ↗", 878, 592, 132, 38, 18, INK, bold=True))
    return a

# ---------------------------------------------------------------------------
# 4. Win
# ---------------------------------------------------------------------------
def win_ui():
    a = []
    a.append(panel_obj("UI_Panel", 0, 0, 1280, 720, [0.025, 0.025, 0.055, 0.80]))
    card(a, "UI_Panel", 300, 135, 680, 450)
    a.append(text_obj("UI_Text", "ФИНАЛ · ГЛАВНАЯ КАРУСЕЛЬ РАДОСТИ", 340, 164, 600, 24, 13, ORANGE, bold=True, align="center"))
    a.append(text_obj("Win_Title", "ПАРК", 340, 194, 600, 72, 54, RED, bold=True, align="center"))
    a.append(text_obj("UI_Text", "ПРОСНУЛСЯ", 340, 256, 600, 78, 54, RED, bold=True, align="center"))
    a.append(text_obj("Win_Sub", "Хранитель Тишины повержен. Карусель снова поёт, огоньки горят, а Клёпа дарит смех.", 350, 357, 580, 64, 15, BODY, align="center"))
    button_bg(a, "UI_Panel", 490, 477, 300, 50, True)
    a.append(text_obj("Win_Menu", "В ГЛАВНОЕ МЕНЮ   ↗", 506, 486, 268, 34, 17, INK, bold=True))
    return a

# ---------------------------------------------------------------------------
# 5. Settings (also copied, hidden, into each level as an inline pause overlay)
# ---------------------------------------------------------------------------
def settings_ui(visible=True):
    a = []
    a.append(panel_obj("Settings_Panel", 0, 0, 1280, 720, BACKDROP, visible))
    card(a, "Settings_Panel", 305, 28, 670, 664, visible=visible)
    a.append(text_obj("Settings_Title", "НАСТРОЙКИ", 344, 48, 590, 52, 36, INK, bold=True, visible=visible))
    a.append(text_obj("Settings_Text", "УПРАВЛЕНИЕ — НАЖМИ НА КНОПКУ, ЗАТЕМ НА НУЖНУЮ КЛАВИШУ", 344, 106, 592, 26, 12, [0.86, 0.72, 0.72, 1], bold=True, visible=visible))
    # Original HTML sliders are represented by − / + controls; values are shared
    # globals and the labels are rendered by the event sheet every tick.
    for label_obj, label, y, down_obj, up_obj in [
        ("Brightness_Label", "ЯРКОСТЬ: 100%", 134, "Brightness_Down", "Brightness_Up"),
        ("Volume_Label", "ГРОМКОСТЬ: 35%", 176, "Volume_Down", "Volume_Up"),
    ]:
        a.append(panel_obj("Settings_Panel", 342, y, 600, 36, NIGHT2, visible))
        a.append(panel_obj("Settings_Panel", 342, y, 3, 36, BORDER, visible))
        a.append(text_obj(label_obj, label, 356, y + 4, 400, 28, 16, INK, visible=visible))
        a.append(text_obj(down_obj, "−", 802, y + 1, 52, 32, 22, ORANGE, bold=True, align="center", visible=visible))
        a.append(text_obj(up_obj, "+", 862, y + 1, 52, 32, 22, ORANGE, bold=True, align="center", visible=visible))
    actions = [("left", "ВЛЕВО", "Bind_Left"), ("right", "ВПРАВО", "Bind_Right"), ("jump", "ПРЫЖОК", "Bind_Jump"),
               ("attack", "АТАКА", "Bind_Attack"), ("size", "РАЗМЕР", "Bind_Size"), ("interact", "ПОДОБРАТЬ", "Bind_Interact")]
    for i, (act, label, obj) in enumerate(actions):
        y = 222 + i * 42
        a.append(panel_obj("Settings_Panel", 342, y, 600, 36, NIGHT2, visible))
        a.append(panel_obj("Settings_Panel", 342, y, 3, 36, BORDER, visible))
        a.append(text_obj(obj, f"{label}: —", 356, y + 5, 570, 28, 16, INK, bold=False, visible=visible))
    button_bg(a, "Settings_Panel", 342, 484, 600, 42, primary=True, visible=visible)
    a.append(text_obj("Settings_Reset", "СБРОСИТЬ УПРАВЛЕНИЕ   ↺", 356, 489, 570, 32, 16, INK, bold=True, visible=visible))
    button_bg(a, "Settings_Panel", 342, 572, 600, 48, primary=True, visible=visible)
    a.append(text_obj("Settings_Back", "НАЗАД   ↗", 356, 581, 570, 34, 18, INK, bold=True, visible=visible))
    return a

# ---------------------------------------------------------------------------
# 6. Pause / death overlays (instances live on every Level layout)
# ---------------------------------------------------------------------------
PAUSE_TYPES = ["Pause_Panel", "Pause_Text", "Pause_Resume", "Pause_SaveExit", "Pause_Settings", "Pause_Menu"]
DEATH_TYPES = ["Death_Panel", "Death_Text", "Death_Cause", "Death_Stats", "Death_Retry", "Death_Menu"]
BIND_TYPES = ["Bind_Left", "Bind_Right", "Bind_Jump", "Bind_Attack", "Bind_Size", "Bind_Interact"]
SETTINGS_TYPES = ["Settings_Panel", "Settings_Title", "Settings_Text", "Settings_Reset", "Settings_Back",
                  "Brightness_Label", "Brightness_Down", "Brightness_Up", "Volume_Label", "Volume_Down", "Volume_Up"] + BIND_TYPES

def pause_overlay():
    a = []
    a.append(panel_obj("Pause_Panel", 0, 0, 1280, 720, BACKDROP, False))
    card(a, "Pause_Panel", 398, 104, 484, 514, visible=False)
    a.append(text_obj("Pause_Text", "АНТРАКТ", 438, 132, 404, 24, 13, ORANGE, bold=True, visible=False))
    a.append(text_obj("Pause_Text", "ПЕРЕДЫШКА", 436, 158, 410, 62, 40, INK, bold=True, visible=False))
    for nm, label, y, primary in [
        ("Pause_Resume", "ПРОДОЛЖИТЬ   ↗", 240, True),
        ("Pause_SaveExit", "СОХРАНИТЬ И ВЫЙТИ В МЕНЮ   ↴", 300, False),
        ("Pause_Settings", "НАСТРОЙКИ   ⚙", 360, False),
        ("Pause_Menu", "ВЫЙТИ В МЕНЮ   ←", 420, False),
    ]:
        button_bg(a, "Pause_Panel", 438, y, 404, 46, primary, visible=False)
        a.append(text_obj(nm, label, 454, y + 8, 372, 32, 17, INK, bold=True, visible=False))
    a.append(text_obj("Pause_Text", "Esc — закрыть меню паузы", 438, 566, 404, 24, 12, MUTED, align="center", visible=False))
    return a

def death_overlay():
    a = []
    a.append(panel_obj("Death_Panel", 0, 0, 1280, 720, [0.025, 0.025, 0.06, 0.82], False))
    card(a, "Death_Panel", 338, 48, 604, 624, visible=False)
    a.append(text_obj("Death_Text", "АНТРАКТ ОКОНЧЕН", 390, 82, 500, 24, 13, ORANGE, bold=True, visible=False))
    a.append(text_obj("Death_Text", "ТИШИНА", 388, 112, 510, 60, 46, RED, bold=True, visible=False))
    a.append(text_obj("Death_Text", "ПОБЕДИЛА", 388, 160, 510, 62, 46, RED, bold=True, visible=False))
    a.append(text_obj("Death_Cause", "—", 390, 258, 500, 32, 19, ORANGE, bold=True, visible=False))
    a.append(text_obj("Death_Stats", "ВРЕМЯ 0:00   ·   ШЕСТЕРЁНКИ 0 / 3   ·   СМЕРТЕЙ 1", 390, 309, 500, 60, 13, BODY, visible=False))
    button_bg(a, "Death_Panel", 390, 428, 500, 48, True, visible=False)
    a.append(text_obj("Death_Retry", "ПОВТОРИТЬ УРОВЕНЬ   ↻", 406, 437, 468, 34, 18, INK, bold=True, visible=False))
    button_bg(a, "Death_Panel", 390, 492, 500, 46, False, visible=False)
    a.append(text_obj("Death_Menu", "В ГЛАВНОЕ МЕНЮ   ←", 406, 501, 468, 32, 17, [0.88, 0.8, 0.72, 1], bold=True, visible=False))
    a.append(text_obj("Death_Text", "ШЕСТЕРЁНКИ, СОБРАННЫЕ НА УРОВНЕ, СБРАСЫВАЮТСЯ", 380, 626, 520, 24, 10, MUTED, align="center", visible=False))
    return a

def level_overlay():
    return pause_overlay() + death_overlay() + settings_ui(visible=False)

# ===========================================================================
# Event sheet "Game"
# ===========================================================================
def event_var(name, typ, init, comment):
    return {"eventType": "variable", "name": name, "type": typ, "initialValue": str(init), "comment": comment, "isStatic": True, "isConstant": False, "sid": sid()}

def cond(ace, obj="System", params=None, **extra):
    c = {"id": ace, "objectClass": obj, "sid": sid()}
    if params: c["parameters"] = params
    c.update(extra)
    return c

def act(ace, obj="System", params=None, **extra):
    a = {"id": ace, "objectClass": obj, "sid": sid()}
    if params: a["parameters"] = params
    a.update(extra)
    return a

def script_action(code_line):
    return {"type": "script", "language": "javascript", "script": [code_line], "sid": sid()}

def block(conditions, actions, children=None, is_or=False):
    b = {"eventType": "block", "conditions": conditions, "actions": actions, "sid": sid()}
    if is_or: b["isOrBlock"] = True
    if children: b["children"] = children
    return b

def group(title, description, children):
    return {"eventType": "group", "disabled": False, "title": title, "description": description, "isActiveOnStart": True, "children": children, "sid": sid()}

def every_tick(): return cond("every-tick")
def layout_is(name): return cond("compare-two-values", params={"first-value": "LayoutName", "comparison": 0, "second-value": json.dumps(name, ensure_ascii=False)})
def var_comp(name, op, value): return cond("compare-eventvar", params={"variable": name, "comparison": op, "value": str(value)})
def var_eq(name, value): return var_comp(name, 0, value)
def var_ge(name, value): return var_comp(name, 5, value)
def key_pressed(code): return cond("on-key-pressed", "Keyboard", {"key": code})
def key_not_down(code): return cond("key-is-down", "Keyboard", {"key": code}, isInverted=True)
def obj_clicked(name): return cond("on-object-clicked", "Mouse", {"mouse-button": "left", "click-type": "clicked", "object-clicked": name})
def setvar(name, expr): return act("set-eventvar-value", params={"variable": name, "value": str(expr)})
def settext(obj, expr): return act("set-text", obj, {"text": expr})
def show_obj(obj, visible=True): return act("set-visible", obj, {"visibility": "visible" if visible else "invisible"})
def gotolayout(name): return act("go-to-layout", params={"layout": name})
def restart_layout(): return act("restart-layout")
def script(code): return script_action(code)
def show_many(names, visible=True): return [show_obj(n, visible) for n in names]

def build_events():
    ev = []
    # ---- global variables: single source of truth shared with main.js ----
    vars_ = [
        ("Bank", "number", 0, "Шестерёнки в кошельке (всего собрано, тратится в лавке)"),
        ("UpHp", "number", 0, "Куплено: здоровье +1"),
        ("UpSpd", "number", 0, "Куплено: скорость +10%"),
        ("UpDmg", "number", 0, "Куплено: урон +1"),
        ("UpBigJump", "number", 0, "Куплено: прыжок большого Клёпы"),
        ("DiaryPart", "number", 0, "Какая запись дневника открыта: 0..3"),
        ("NextLevel", "number", 1, "Следующий уровень (номер массива, 0..2; задаёт JS)"),
        ("LevelDone", "number", 0, "JS: уровень пройден, событие переводит в лавку"),
        ("BossDone", "number", 0, "JS: босс побеждён, событие переводит в дневник"),
        ("HasSave", "number", 0, "Есть ли сохранение в localStorage (задаёт JS)"),
        ("Paused", "number", 0, "Пауза: JS не обновляет мир, пока Paused=1"),
        ("InGame", "number", 0, "Мы на игровом лейауте (задаёт JS)"),
        ("Dead", "number", 0, "Игрок погиб (задаёт JS)"),
        ("SettingsFrom", "string", "menu", "Откуда открыты настройки: menu или pause"),
        ("SettingsOpen", "number", 0, "Открыт ли экран настроек"),
        ("Rebinding", "string", "", "Действие, для которого ждём новую клавишу"),
        ("EscLatch", "number", 0, "Защита от двойного переключения паузы одним нажатием Esc"),
        ("DiaryTitle", "string", "", "Заголовок записи (задаёт JS)"),
        ("DiaryText", "string", "", "Текст записи (задаёт JS)"),
        ("DiaryPage", "string", "", "Номер страницы (задаёт JS)"),
        ("DeathCause", "string", "", "Причина смерти (задаёт JS)"),
        ("DeathStats", "string", "", "Статистика попытки (задаёт JS)"),
        ("LabelLeft", "string", "A", "Отображаемая клавиша «влево» (задаёт JS)"),
        ("LabelRight", "string", "D", "Отображаемая клавиша «вправо»"),
        ("LabelJump", "string", "ПРОБЕЛ", "Отображаемая клавиша прыжка"),
        ("LabelAttack", "string", "J", "Отображаемая клавиша атаки"),
        ("LabelSize", "string", "SHIFT", "Отображаемая клавиша смены размера"),
        ("LabelInteract", "string", "E", "Отображаемая клавиша подбора"),
        ("BrightnessPct", "number", 100, "Яркость сцены, 55..125 % (оверлеи Brightness_Dim/Boost)"),
        ("VolumePct", "number", 35, "Громкость звуков, 0..100 % (читает JS-функция sound)"),
    ]
    for v in vars_:
        ev.append(event_var(*v))

    # ============================ MENU ============================
    menu = []
    menu.append(block(
        [cond("on-start-of-layout"), layout_is("Menu")],
        [script("globalThis.NocturneGame.menuEnter(runtime);")]
    ))
    menu.append(block(
        [every_tick(), layout_is("Menu")],
        [
            settext("Menu_New", '"НОВАЯ ИГРА   ↗"'),
            settext("Menu_Continue", '(HasSave = 1) ? "ЗАГРУЗИТЬ СОХРАНЕНИЕ   ⌁" : "НЕТ СОХРАНЕНИЯ"'),
            settext("Menu_Settings", '"НАСТРОЙКИ   ⚙"'),
            settext("Menu_Hint", 'LabelLeft & " / " & LabelRight & " ИЛИ ← / → — ДВИЖЕНИЕ    " & LabelJump & " / ↑ — ПРЫЖОК · " & LabelSize & " — РАЗМЕР · " & LabelAttack & " — АТАКА"'),
        ]
    ))
    menu.append(block(
        [obj_clicked("Menu_New")],
        [
            setvar("Bank", "0"), setvar("UpHp", "0"), setvar("UpSpd", "0"), setvar("UpDmg", "0"), setvar("UpBigJump", "0"),
            setvar("DiaryPart", "0"), setvar("Paused", "0"), setvar("Dead", "0"), setvar("SettingsOpen", "0"),
            script("globalThis.NocturneGame.startNewGame(runtime);"),
            gotolayout("Diary"),
        ]
    ))
    menu.append(block(
        [obj_clicked("Menu_Continue"), var_eq("HasSave", "1")],
        [script("globalThis.NocturneGame.continueGame(runtime);")]
    ))
    menu.append(block(
        [obj_clicked("Menu_Settings")],
        [setvar("SettingsFrom", '"menu"'), setvar("SettingsOpen", "1"), script("globalThis.NocturneGame.settingsEnter(runtime);"), gotolayout("Settings")]
    ))
    ev.append(group("01 · Меню", "Главное меню: надписи, новая игра, загрузка сохранения, переход в настройки.", menu))

    # ============================ DIARY ============================
    diary = []
    diary.append(block(
        [every_tick(), layout_is("Diary")],
        [
            script("globalThis.NocturneGame.prepareDiary(runtime);"),
            settext("Diary_Title", "DiaryTitle"),
            settext("Diary_Text", "DiaryText"),
            settext("Diary_Page", "DiaryPage"),
            settext("Diary_Next", '(DiaryPart >= 3) ? "К ФИНАЛУ   ↗" : "ПРОДОЛЖИТЬ   ↗"'),
        ]
    ))
    for part, lvl in [(0, "Level 1"), (1, "Level 2"), (2, "Level 3")]:
        diary.append(block(
            [obj_clicked("Diary_Next"), var_eq("DiaryPart", str(part))],
            [setvar("Paused", "0"), setvar("Dead", "0"), setvar("SettingsOpen", "0"), gotolayout(lvl)]
        ))
    diary.append(block(
        [obj_clicked("Diary_Next"), var_ge("DiaryPart", "3")],
        [gotolayout("Win")]
    ))
    ev.append(group("02 · Дневник", "Тексты записей приходят из JS в DiaryTitle/DiaryText/DiaryPage; события показывают их и ведут на нужный уровень или финал.", diary))

    # ============================ SHOP ============================
    shop = []
    shop.append(block(
        [every_tick(), layout_is("Shop")],
        [
            settext("Shop_Title", '"ЛАВКА"'),
            settext("Shop_Coins", '"⚙ У ТЕБЯ: " & Bank & " ШЕСТЕРОК"'),
            settext("Shop_HP", '(UpHp = 1) ? "СЕРДЦА +1 — КУПЛЕНО   ✓" : "СЕРДЦА +1 — 4 ⚙   ·   Маленький +1 ♥, большой +2 ♥"'),
            settext("Shop_Speed", '(UpSpd = 1) ? "СКОРОСТЬ +1 — КУПЛЕНО   ✓" : "СКОРОСТЬ +1 — 4 ⚙   ·   Движение быстрее на 10%"'),
            settext("Shop_Damage", '(UpDmg = 1) ? "УРОН +1 — КУПЛЕНО   ✓" : "УРОН +1 — 4 ⚙   ·   Нос и пружина бьют на 1 сильнее"'),
            settext("Shop_BigJump", '(UpBigJump = 1) ? "ПРЫЖОК БОЛЬШОГО — КУПЛЕНО   ✓" : "ПРЫЖОК БОЛЬШОГО — 4 ⚙   ·   Большой Клёпа тоже умеет прыгать"'),
            settext("Shop_Next", '"ДАЛЬШЕ   ↗"'),
        ]
    ))
    for item, label in [("Shop_HP", "UpHp"), ("Shop_Speed", "UpSpd"), ("Shop_Damage", "UpDmg"), ("Shop_BigJump", "UpBigJump")]:
        shop.append(block(
            [obj_clicked(item), var_ge("Bank", "4"), var_eq(label, "0")],
            [setvar("Bank", "Bank - 4"), setvar(label, "1"), script("globalThis.NocturneGame.saveCarry(runtime);")]
        ))
    shop.append(block(
        [obj_clicked("Shop_Next")],
        [setvar("DiaryPart", "NextLevel"), gotolayout("Diary")]
    ))
    ev.append(group("03 · Лавка", "Четыре улучшения по 4 шестерёнки. Покупка проверяет цену и «ещё не куплено», списывает Bank, ставит флаг улучшения и просит JS сохранить перенос.", shop))

    # ===================== LEVEL COMPLETION =====================
    fin = []
    fin.append(block(
        [every_tick(), var_eq("LevelDone", "1"), var_eq("NextLevel", "1")],
        [setvar("LevelDone", "0"), gotolayout("Shop")]
    ))
    fin.append(block(
        [every_tick(), var_eq("LevelDone", "1"), var_eq("NextLevel", "2")],
        [setvar("LevelDone", "0"), gotolayout("Shop")]
    ))
    fin.append(block(
        [every_tick(), var_eq("BossDone", "1")],
        [setvar("BossDone", "0"), setvar("DiaryPart", "3"), setvar("Paused", "0"), gotolayout("Diary")]
    ))
    ev.append(group("04 · Переходы после уровней", "JS только поднимает LevelDone/BossDone. Сами переходы (лавка, финальный дневник) выполняют события.", fin))

    # ============================ WIN ============================
    win = []
    win.append(block(
        [cond("on-start-of-layout"), layout_is("Win")],
        [script("globalThis.NocturneGame.winEnter(runtime);"), setvar("InGame", "0"), setvar("Paused", "0"), setvar("Dead", "0"), setvar("SettingsOpen", "0")]
    ))
    win.append(block([obj_clicked("Win_Menu")], [gotolayout("Menu")]))
    ev.append(group("05 · Победа", "Финальный экран и возврат в меню.", win))

    # ============================ PAUSE ============================
    pause = []
    pause.append(block([every_tick(), key_not_down(27)], [setvar("EscLatch", "0")]))
    pause.append(block(
        [key_pressed(27), var_eq("InGame", "1"), var_eq("Dead", "0"), var_eq("SettingsOpen", "0"), var_eq("Paused", "0")],
        [setvar("Paused", "1"), setvar("EscLatch", "1")] + show_many(PAUSE_TYPES, True)
    ))
    pause.append(block(
        [key_pressed(27), var_eq("InGame", "1"), var_eq("Dead", "0"), var_eq("SettingsOpen", "0"), var_eq("Paused", "1"), var_eq("EscLatch", "0")],
        [setvar("Paused", "0")] + show_many(PAUSE_TYPES, False)
    ))
    pause.append(block(
        [obj_clicked("Pause_Resume"), var_eq("Paused", "1")],
        [setvar("Paused", "0")] + show_many(PAUSE_TYPES, False)
    ))
    pause.append(block(
        [obj_clicked("Pause_SaveExit"), var_eq("Paused", "1")],
        [setvar("Paused", "0")] + show_many(PAUSE_TYPES, False) + [script("globalThis.NocturneGame.saveGame(runtime);"), gotolayout("Menu")]
    ))
    pause.append(block(
        [obj_clicked("Pause_Menu"), var_eq("Paused", "1")],
        [setvar("Paused", "0")] + show_many(PAUSE_TYPES, False) + [script("globalThis.NocturneGame.goMenu(runtime);"), gotolayout("Menu")]
    ))
    pause.append(block(
        [obj_clicked("Pause_Settings"), var_eq("Paused", "1")],
        [setvar("SettingsFrom", '"pause"'), setvar("SettingsOpen", "1")] + show_many(PAUSE_TYPES, False) + show_many(SETTINGS_TYPES, True)
    ))
    ev.append(group("06 · Пауза", "Esc ставит Paused=1 (JS замирает). Кнопки: продолжить, сохранить и выйти, настройки поверх уровня, выйти без сохранения.", pause))

    # ============================ SETTINGS ============================
    sett = []
    # Screen brightness is two tinted overlays on the Lighting layer (between
    # the world and the HUD).  Below 100% add black, above 100% add warm light.
    sett.append(block(
        [every_tick()],
        [
            act("set-opacity", "Brightness_Dim", {"opacity": "(BrightnessPct < 100) ? (100 - BrightnessPct) * 1.1 : 0"}),
            act("set-opacity", "Brightness_Boost", {"opacity": "(BrightnessPct > 100) ? (BrightnessPct - 100) * 0.65 : 0"}),
        ]
    ))
    sett.append(block(
        [cond("on-start-of-layout"), layout_is("Settings")],
        [setvar("SettingsFrom", '"menu"'), setvar("SettingsOpen", "1"), script("globalThis.NocturneGame.settingsEnter(runtime);")]
    ))
    sett.append(block(
        [every_tick(), var_eq("SettingsOpen", "1")],
        [
            settext("Brightness_Label", '"ЯРКОСТЬ: " & BrightnessPct & "%"'),
            settext("Volume_Label", '"ГРОМКОСТЬ: " & VolumePct & "%"'),
            settext("Bind_Left", '(Rebinding = "left") ? "ВЛЕВО: ЖМИ КЛАВИШУ…" : "ВЛЕВО: " & LabelLeft'),
            settext("Bind_Right", '(Rebinding = "right") ? "ВПРАВО: ЖМИ КЛАВИШУ…" : "ВПРАВО: " & LabelRight'),
            settext("Bind_Jump", '(Rebinding = "jump") ? "ПРЫЖОК: ЖМИ КЛАВИШУ…" : "ПРЫЖОК: " & LabelJump'),
            settext("Bind_Attack", '(Rebinding = "attack") ? "АТАКА: ЖМИ КЛАВИШУ…" : "АТАКА: " & LabelAttack'),
            settext("Bind_Size", '(Rebinding = "size") ? "РАЗМЕР: ЖМИ КЛАВИШУ…" : "РАЗМЕР: " & LabelSize'),
            settext("Bind_Interact", '(Rebinding = "interact") ? "ПОДОБРАТЬ: ЖМИ КЛАВИШУ…" : "ПОДОБРАТЬ: " & LabelInteract'),
        ]
    ))
    for obj, key, label in [("Bind_Left", "left", "ВЛЕВО"), ("Bind_Right", "right", "ВПРАВО"), ("Bind_Jump", "jump", "ПРЫЖОК"), ("Bind_Attack", "attack", "АТАКА"), ("Bind_Size", "size", "РАЗМЕР"), ("Bind_Interact", "interact", "ПОДОБРАТЬ")]:
        sett.append(block([obj_clicked(obj), var_eq("SettingsOpen", "1")], [setvar("Rebinding", json.dumps(key))]))
    sett.append(block([obj_clicked("Settings_Reset"), var_eq("SettingsOpen", "1")], [script("globalThis.NocturneGame.resetBindings(runtime);")]))
    sett.append(block([obj_clicked("Brightness_Down"), var_eq("SettingsOpen", "1"), var_comp("BrightnessPct", 4, "55")], [setvar("BrightnessPct", "BrightnessPct - 5")]))
    sett.append(block([obj_clicked("Brightness_Up"), var_eq("SettingsOpen", "1"), var_comp("BrightnessPct", 2, "125")], [setvar("BrightnessPct", "BrightnessPct + 5")]))
    sett.append(block([obj_clicked("Volume_Down"), var_eq("SettingsOpen", "1"), var_comp("VolumePct", 4, "0")], [setvar("VolumePct", "VolumePct - 5")]))
    sett.append(block([obj_clicked("Volume_Up"), var_eq("SettingsOpen", "1"), var_comp("VolumePct", 2, "100")], [setvar("VolumePct", "VolumePct + 5")]))
    # Menu-settings: back / Esc -> menu
    sett.append(block(
        [obj_clicked("Settings_Back"), var_eq("SettingsOpen", "1"), var_eq("InGame", "0")],
        [setvar("Rebinding", '""'), setvar("SettingsOpen", "0"), script("globalThis.NocturneGame.cancelRebind(runtime);"), gotolayout("Menu")]
    ))
    sett.append(block(
        [key_pressed(27), var_eq("SettingsOpen", "1"), var_eq("InGame", "0"), var_eq("SettingsFrom", '"menu"'), var_eq("EscLatch", "0")],
        [setvar("Rebinding", '""'), setvar("SettingsOpen", "0"), script("globalThis.NocturneGame.cancelRebind(runtime);"), gotolayout("Menu")]
    ))
    # Pause-settings is an inline overlay on the running Level layout: no layout switch, game state untouched.
    sett.append(block(
        [obj_clicked("Settings_Back"), var_eq("SettingsOpen", "1"), var_eq("InGame", "1"), var_eq("SettingsFrom", '"pause"')],
        [setvar("Rebinding", '""'), setvar("SettingsOpen", "0"), script("globalThis.NocturneGame.cancelRebind(runtime);")] + show_many(SETTINGS_TYPES, False) + show_many(PAUSE_TYPES, True)
    ))
    sett.append(block(
        [key_pressed(27), var_eq("SettingsOpen", "1"), var_eq("InGame", "1"), var_eq("SettingsFrom", '"pause"'), var_eq("EscLatch", "0")],
        [setvar("Rebinding", '""'), setvar("SettingsOpen", "0"), script("globalThis.NocturneGame.cancelRebind(runtime);")] + show_many(SETTINGS_TYPES, False) + show_many(PAUSE_TYPES, True)
    ))
    ev.append(group("07 · Настройки управления", "Клик по строке выставляет Rebinding; JS ловит следующую клавишу, меняет привязку и сохраняет. Сброс и возврат — кнопками. Настройки из паузы открываются поверх уровня.", sett))

    # ============================ DEATH ============================
    death = []
    death.append(block(
        [every_tick(), var_eq("Dead", "1"), var_eq("InGame", "1")],
        show_many(DEATH_TYPES, True) + [
            settext("Death_Cause", "DeathCause"),
            settext("Death_Stats", "DeathStats"),
            show_obj("HUD_Hint", False),
        ]
    ))
    death.append(block(
        [obj_clicked("Death_Retry"), var_eq("Dead", "1")],
        [setvar("Dead", "0"), setvar("Paused", "0"), setvar("SettingsOpen", "0"), script("globalThis.NocturneGame.prepareRetry(runtime);"), restart_layout()]
    ))
    death.append(block(
        [obj_clicked("Death_Menu"), var_eq("Dead", "1")],
        [setvar("Dead", "0"), setvar("Paused", "0"), script("globalThis.NocturneGame.goMenu(runtime);"), gotolayout("Menu")]
    ))
    ev.append(group("08 · Экран смерти", "JS выставляет Dead/DeathCause/DeathStats. События показывают оверлей, скрывают HUD; кнопки перезапускают уровень (с откатом кошелька в JS) или ведут в меню.", death))

    return {"name": "Game", "events": ev, "sid": sid()}

# ===========================================================================
# Project assembly
# ===========================================================================
def make_text_type(name):
    return {"name": name, "plugin-id": "Text", "sid": sid(), "isGlobal": False, "instanceVariables": [], "behaviorTypes": [], "effectTypes": []}

def make_panel_type(name, image_id):
    base = json.load(open(HERE / "_rail_type_template.json", encoding="utf-8")) if False else None
    return None

def png_rgba(w, h, rgba=(255, 255, 255, 255)):
    raw = b"".join(b"\x00" + bytes(rgba) * w for _ in range(h))
    def chunk(t, data):
        return struct.pack(">I", len(data)) + t + data + struct.pack(">I", zlib.crc32(t + data) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")

def build():
    raw_script = SCRIPT_SRC.read_text(encoding="utf-8-sig")
    packed_script = "".join(ch if ord(ch) < 128 else ("\\u%04x" % ord(ch)) for ch in raw_script).encode("ascii")

    with zipfile.ZipFile(BASE) as z:
        base_names = z.namelist()
        base_infos = z.infolist()
        base_data = {n: z.read(n) for n in base_names}
    project = json.loads(base_data["project.c3proj"].decode("utf-8"))
    rail_type = json.loads(base_data["objectTypes/rail.json"].decode("utf-8"))

    # ---- project settings ----
    project["properties"]["scriptsType"] = "module"
    project["useWorker"] = False
    project["viewportWidth"] = 960
    project["viewportHeight"] = 540
    project["firstLayout"] = "Menu"
    project["properties"]["fullscreenMode"] = "letterbox-scale"
    if "name" in project:
        project["name"] = "Nocturne Circus - Hybrid (JS + Events)"
    # projectResources._ft() calls Ih.bi(properties.description): it must be a
    # string (removing the key makes the real Construct editor reject the c3p).
    project["properties"]["description"] = "Nocturne Circus — гибридный порт: JavaScript-геймплей и события Construct 3."
    gen = project["rootFileFolders"]["general"]
    gen["items"] = [i for i in gen["items"] if i.get("name") != "nocturne-circus.html"]
    # Native project already has the script in its script folder; assert it.
    if not any(i.get("name") == "main.js" for i in project["rootFileFolders"]["script"]["items"]):
        project["rootFileFolders"]["script"]["items"].append({"name": "main.js", "type": "application/javascript"})

    # ---- new object types ----
    replacements = {}
    for i, name in enumerate(NEW_TEXT):
        replacements[f"objectTypes/{name.lower()}.json"] = json.dumps(make_text_type(name), ensure_ascii=False, indent=1).encode("utf-8")
        if name not in project["objectTypes"]["items"]:
            project["objectTypes"]["items"].append(name)
    for i, name in enumerate(NEW_PANEL):
        ot = copy.deepcopy(rail_type)
        ot["name"] = name; ot["sid"] = sid()
        frame = ot["animations"]["items"][0]["frames"][0]
        frame["width"] = 4; frame["height"] = 4; frame["originX"] = 0; frame["originY"] = 0
        frame["imageSpriteId"] = 9700 + i
        replacements[f"objectTypes/{name.lower()}.json"] = json.dumps(ot, ensure_ascii=False, indent=1).encode("utf-8")
        replacements[f"images/{name.lower()}-default-000.png"] = png_rgba(4, 4)
        if name not in project["objectTypes"]["items"]:
            project["objectTypes"]["items"].append(name)

    ui_defs = {
        "Menu": menu_ui(),
        "Diary": diary_ui(),
        "Shop": shop_ui(),
        "Win": win_ui(),
        "Settings": settings_ui(visible=True),
    }

    for name in ["Menu", "Diary", "Shop", "Win", "Settings"]:
        lay = json.loads(base_data[f"layouts/{name}.json"].decode("utf-8"))
        lay["width"] = 960; lay["height"] = 540; lay["unboundedScrolling"] = False; lay["eventSheet"] = "Game"
        lay["layers"] = [l for l in lay["layers"] if l["name"] != "Lighting"]
        ui_layer = next(l for l in lay["layers"] if l["name"] == "UI")
        lighting = copy.deepcopy(ui_layer)
        lighting["name"] = "Lighting"; lighting["sid"] = sid()
        lighting["instances"] = [
            panel_obj("Brightness_Dim", 0, 0, 960, 540, [0, 0, 0, 1]),
            panel_obj("Brightness_Boost", 0, 0, 960, 540, [1, 0.96, 0.9, 1]),
        ]
        lighting["isInitiallyVisible"] = True; lighting["parallaxX"] = 0; lighting["parallaxY"] = 0; lighting["isTransparent"] = True
        idx = lay["layers"].index(ui_layer)
        lay["layers"].insert(idx, lighting)
        for l in lay["layers"]:
            if l["name"] == "UI":
                l["instances"] = scale_ui(ui_defs[name])
            elif l["name"] == "Scene":
                # A single Background instance fills the menu/backdrop.
                if not l["instances"]:
                    l["instances"] = [panel_obj("Background", 0, 0, 960, 540, [1, 1, 1, 1])]
                # overwrite its world rect to 1280x720
                for inst in l["instances"]:
                    if inst["type"] == "Background":
                        inst["world"].update({"x": 0, "y": 0, "width": 960, "height": 540, "originX": 0, "originY": 0})
        replacements[f"layouts/{name}.json"] = json.dumps(lay, ensure_ascii=False, indent=1).encode("utf-8")

    overlays = scale_ui(level_overlay())
    for name in ["Level 1", "Level 2", "Level 3"]:
        lay = json.loads(base_data[f"layouts/{name}.json"].decode("utf-8"))
        lay["width"] = 2160; lay["height"] = 540; lay["unboundedScrolling"] = False; lay["eventSheet"] = "Game"
        scene = next(l for l in lay["layers"] if l["name"] == "Scene")
        ui = next(l for l in lay["layers"] if l["name"] == "UI")
        scene["instances"] = []
        ui["instances"] = []
        # Replace an existing Overlay if this script is re-run.
        lay["layers"] = [l for l in lay["layers"] if l["name"] not in ("Overlay", "Lighting")]
        overlay = copy.deepcopy(ui)
        overlay["name"] = "Overlay"; overlay["sid"] = sid(); overlay["instances"] = copy.deepcopy(overlays)
        overlay["isInitiallyVisible"] = True; overlay["parallaxX"] = 0; overlay["parallaxY"] = 0; overlay["isTransparent"] = True
        lighting = copy.deepcopy(ui)
        lighting["name"] = "Lighting"; lighting["sid"] = sid()
        lighting["instances"] = [
            panel_obj("Brightness_Dim", 0, 0, 960, 540, [0, 0, 0, 1]),
            panel_obj("Brightness_Boost", 0, 0, 960, 540, [1, 0.96, 0.9, 1]),
        ]
        lighting["isInitiallyVisible"] = True; lighting["parallaxX"] = 0; lighting["parallaxY"] = 0; lighting["isTransparent"] = True
        # Layer order: world -> brightness overlays -> HUD -> pause/death/settings.
        lay["layers"] = [scene, lighting, ui, overlay]
        replacements[f"layouts/{name}.json"] = json.dumps(lay, ensure_ascii=False, indent=1).encode("utf-8")

    events = build_events()
    replacements["eventSheets/Game.json"] = json.dumps(events, ensure_ascii=False, indent=1).encode("utf-8")
    replacements["scripts/main.js"] = packed_script
    replacements["project.c3proj"] = json.dumps(project, ensure_ascii=False, indent=2).encode("utf-8")

    # Refresh the background texture with the one shipped in NocturneCircus-v3.
    bg_new = V3 / "circus-bg.png"
    if bg_new.exists():
        replacements["images/background-default-000.png"] = bg_new.read_bytes()

    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as zout:
        written = set()
        for info in base_infos:
            if info.filename in replacements:
                zout.writestr(info.filename, replacements[info.filename])
            else:
                zout.writestr(info.filename, base_data[info.filename])
            written.add(info.filename)
        for name, data in replacements.items():
            if name not in written:
                zout.writestr(name, data)
        # If base_data did not contain a file that the replacements contain, it was appended above.
    # Remove accidental unreplaced image duplicates? Zip names from base_names are unique.
    report(events, project)
    return OUT

def report(events, project):
    blocks = 0; groups = 0; scripts = 0; actions = 0; conds = 0; variables = 0
    def walk(x):
        nonlocal blocks, scripts, actions, conds
        if isinstance(x, dict):
            if x.get("eventType") == "block": blocks += 1
            if x.get("type") == "script": scripts += 1
            if "objectClass" in x:
                if "id" in x and "actions" not in x and "conditions" not in x:
                    pass
            for k, v in x.items(): walk(v)
        elif isinstance(x, list):
            for y in x: walk(y)
    for e in events["events"]:
        if e["eventType"] == "variable": variables += 1
        elif e["eventType"] == "group": groups += 1
    walk(events["events"])
    # actions and conditions are exactly dicts with id + objectClass + sid
    def count_aces(x):
        nonlocal actions, conds
        if isinstance(x, dict):
            if "objectClass" in x and "id" in x:
                if "actions" in x or "conditions" in x: pass
            for k, v in x.items():
                if k == "actions" and isinstance(v, list):
                    for a in v:
                        if isinstance(a, dict) and ("objectClass" in a or a.get("type") == "script"): actions += 1
                elif k == "conditions" and isinstance(v, list):
                    for c in v:
                        if isinstance(c, dict) and "objectClass" in c: conds += 1
                else: count_aces(v)
        elif isinstance(x, list):
            for y in x: count_aces(y)
    count_aces(events["events"])
    print(f"Event sheet: variables={variables}, groups={groups}, blocks={blocks}, conditions={conds}, actions={actions} (script actions={scripts})")
    print(f"Object types: {len(project['objectTypes']['items'])}; layouts: {project['layouts']['items']}; firstLayout={project['firstLayout']}")

if __name__ == "__main__":
    p = build()
    print("written:", p, f"{p.stat().st_size / 1024 / 1024:.1f} MB")
    with zipfile.ZipFile(p) as z:
        print("testzip:", z.testzip())
        print("entries:", len(z.namelist()), "duplicates:", len(z.namelist()) - len(set(z.namelist())))
