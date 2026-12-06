def set_var(name, value):
    return a("set-eventvar-value", "System", {"variable": name, "value": value})

def cmp_var(name, comparison, value):
    return c("compare-eventvar", "System", {"variable": name, "comparison": comparison, "value": value})

def layout_is(name):
    return c("compare-two-values", "System", {"first-value": "LayoutName", "comparison": 0, "second-value": '"%s"' % name})

def dist_lt(a_obj, b_obj, value):
    return c("compare-two-values", "System", {
        "first-value": "distance(%s.X, %s.Y, %s.X, %s.Y)" % (a_obj, a_obj, b_obj),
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
        set_var("form", "0"),
        set_var("dir", "1"),
        set_var("baseSpeed", "300"),
        set_var("maxhp", "3 + upg_hp"),
        set_var("hp", "maxhp"),
        a("set-size", "Player_Base", {"width": "27", "height": "42"}),
        a("set-size", "Clown", {"width": "118", "height": "158"}),
        a("set-max-speed", "Player_Base", {"max-speed": "300"}, behavior="Platform"),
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
]))

# ---------------- forms ----------------
events.append(group("Формы", "Shift: маленький Клёпа быстрый и прыгучий, большой — прочный, но не прыгает.", [
    block([key_pressed(16), cmp_var("form", 0, "0")], [
        set_var("form", "1"),
        set_var("baseSpeed", "220"),
        set_var("maxhp", "6 + upg_hp"),
        set_var("hp", "min(hp * 2, maxhp)"),
        a("set-size", "Player_Base", {"width": "39", "height": "58"}),
        a("set-position", "Player_Base", {"x": "Self.X", "y": "Self.Y - 16"}),
        a("set-size", "Clown", {"width": "150", "height": "200"}),
        a("set-max-speed", "Player_Base", {"max-speed": "220"}, behavior="Platform"),
        a("set-jump-strength", "Player_Base", {"jump-strength": "0"}, behavior="Platform"),
        a("set-double-jump", "Player_Base", {"state": "disabled"}, behavior="Platform"),
        a("set-text", "HUD_HP", {"text": heart_text()}),
        a("set-animation", "Clown", {"animation": '"Walk_Down"', "from": "beginning"}),
    ]),
    block([key_pressed(16), cmp_var("form", 1, "1")], [
        set_var("form", "0"),
        set_var("baseSpeed", "300"),
        set_var("maxhp", "3 + upg_hp"),
        set_var("hp", "max(1, floor(hp / 2))"),
        a("set-size", "Player_Base", {"width": "27", "height": "42"}),
        a("set-position", "Player_Base", {"x": "Self.X", "y": "Self.Y + 16"}),
        a("set-size", "Clown", {"width": "118", "height": "158"}),
        a("set-max-speed", "Player_Base", {"max-speed": "300"}, behavior="Platform"),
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
    block([c("every-tick")], [
        a("set-position", "Clown", {"x": "Player_Base.X", "y": "Player_Base.Y"})
    ]),
]))

# ---------------- attack ----------------
events.append(group("Атака", "Маленький бросает нос, большой бьёт пружиной вблизи.", [
    block([key_pressed(74), cmp_var("form", 0, "0")], [
        a("create-object", "System", {
            "object-to-create": "Nose", "layer": '"Scene"',
            "x": "Player_Base.X + dir * 24", "y": "Player_Base.Y - 25",
            "create-hierarchy": False, "template-name": '""'}),
        a("set-angle-of-motion", "Nose", {"angle": "dir > 0 ? 0 : 180"}, behavior="Bullet"),
        a("set-speed", "Nose", {"speed": "420"}, behavior="Bullet"),
    ]),
    block([key_pressed(74), cmp_var("form", 1, "1")], [
        a("create-object", "System", {
            "object-to-create": "HitBox", "layer": '"Scene"',
            "x": "Player_Base.X + dir * 40", "y": "Player_Base.Y - 30",
            "create-hierarchy": False, "template-name": '""'}),
        a("start-timer", "HitBox", {"duration": "0.12", "type": "regular", "tag": '"hit"'}, behavior="Timer"),
    ]),
]))

# ---------------- projectiles ----------------
events.append(group("Снаряды", "Нос и чужие искры: попадания, смерть врагов, границы сцены.", [
    block([c("on-collision-with-another-object", "Nose", {"object": "Enemy"})], [
        a("set-instvar-value", "Enemy", {"instance-variable": "hp", "value": "Enemy.hp - 1"}),
        a("destroy", "Nose"),
    ], children=[
        block([c("compare-instance-variable", "Enemy", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Enemy"),
            set_var("coins", "coins + 1"),
        ])
    ]),
    block([c("on-collision-with-another-object", "Nose", {"object": "Shooter"})], [
        a("set-instvar-value", "Shooter", {"instance-variable": "hp", "value": "Shooter.hp - 1"}),
        a("destroy", "Nose"),
    ], children=[
        block([c("compare-instance-variable", "Shooter", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Shooter"),
            set_var("coins", "coins + 1"),
        ])
    ]),
    block([c("on-collision-with-another-object", "Nose", {"object": "Boss"})], [
        a("set-instvar-value", "Boss", {"instance-variable": "hp", "value": "Boss.hp - 1"}),
        a("set-text", "Boss_HP", {"text": '"ХРАНИТЕЛЬ ТИШИНЫ: " & max(Boss.hp, 0)'}),
        a("destroy", "Nose"),
    ], children=[
        block([c("compare-instance-variable", "Boss", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Boss"),
            a("wait", "System", {"seconds": "1.5", "use-timescale": True}),
            a("set-visible", "Win_Text", {"visibility": "visible"}),
            a("set-visible", "Win_Sub", {"visibility": "visible"}),
            a("set-visible", "Boss_HP", {"visibility": "invisible"}),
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
        a("set-instvar-value", "Enemy", {"instance-variable": "hp", "value": "Enemy.hp - 1"}),
    ], children=[
        block([c("compare-instance-variable", "Enemy", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Enemy"),
            set_var("coins", "coins + 1"),
        ])
    ]),
    block([c("on-collision-with-another-object", "HitBox", {"object": "Shooter"}),
           c("compare-instance-variable", "HitBox", {"instance-variable": "hit", "comparison": 0, "value": "0"})], [
        a("set-instvar-value", "HitBox", {"instance-variable": "hit", "value": "1"}),
        a("set-instvar-value", "Shooter", {"instance-variable": "hp", "value": "Shooter.hp - 1"}),
    ], children=[
        block([c("compare-instance-variable", "Shooter", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Shooter"),
            set_var("coins", "coins + 1"),
        ])
    ]),
    block([c("on-collision-with-another-object", "HitBox", {"object": "Boss"}),
           c("compare-instance-variable", "HitBox", {"instance-variable": "hit", "comparison": 0, "value": "0"})], [
        a("set-instvar-value", "HitBox", {"instance-variable": "hit", "value": "1"}),
        a("set-instvar-value", "Boss", {"instance-variable": "hp", "value": "Boss.hp - 1"}),
        a("set-text", "Boss_HP", {"text": '"ХРАНИТЕЛЬ ТИШИНЫ: " & max(Boss.hp, 0)'}),
    ], children=[
        block([c("compare-instance-variable", "Boss", {"instance-variable": "hp", "comparison": 3, "value": "0"})], [
            a("destroy", "Boss"),
            a("wait", "System", {"seconds": "1.5", "use-timescale": True}),
            a("set-visible", "Win_Text", {"visibility": "visible"}),
            a("set-visible", "Win_Sub", {"visibility": "visible"}),
            a("set-visible", "Boss_HP", {"visibility": "invisible"}),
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
         block([cmp_var("hp", 3, "0")], [a("restart-layout")]),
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
    block([c("compare-y", "Player_Base", {"comparison": 4, "y-co-ordinate": "LayoutHeight + 80"})], [a("restart-layout")]),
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
        a("start-timer", "Enemy", {"duration": "0.35", "type": "regular", "tag": '"atk"'}, behavior="Timer"),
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
]))

# ---------------- finish ----------------
events.append(group("Финиш уровня", "Дойти до правого края и собрать минимум 5 шестерёнок.", [
    block([
        c("compare-x", "Player_Base", {"comparison": 4, "x-co-ordinate": "1150"}),
        cmp_var("gears", 5, "5"),
    ], [
        a("go-to-nextprevious-layout", "System", {"which": "next"})
    ]),
]))
