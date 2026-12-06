p = r"C:\Users\Дом\NocturneCircus_Project\tools\build_construct.py"
s = open(p, encoding="utf-8").read()
start = s.index('events.append(group("Управление"')
end = s.index('sheet = {"name": "Game"')
snippet = open(r"C:\Users\Дом\NocturneCircus_Project\tools\events_stage1.py", encoding="utf-8").read()
s = s[:start] + snippet + "\n\n" + s[end:]
open(p, "w", encoding="utf-8").write(s)
print("spliced, new length", len(s))
