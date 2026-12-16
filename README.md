# Nocturne Circus

2D-платформер про ночной цирк. Клоун Клёпа — последняя живая игрушка создателя парка:
он собирает шестерёнки, чтобы запустить Главную карусель и вернуть радость.
Три уровня, две формы героя, босс-Арлекин, магазин улучшений.

**Играть в браузере:** https://manushaaaa.github.io/nocturne-circus/

![Уровень 1](screenshots/01_level1.png)

Текущая версия — **v3.1** (08.12.2026). Что нового: босс-Арлекин, карусель как
препятствие, отзывчивый прыжок (coyote-time и буфер), экран смерти со статистикой,
тряска камеры, виньетка и пыль, исправления пропасти и хитбоксов, пересобранный exe.
Подробнее — [sources/ЧТО_НОВОГО_v3.txt](sources/ЧТО_НОВОГО_v3.txt).

## Скачать

Все сборки — в релизе **[v3.1](https://github.com/manushaaaa/nocturne-circus/releases/tag/v3.1)**.
Ссылки прямые, вход в аккаунт не нужен.

| Что | Ссылки |
|---|---|
| Всё вместе: игра, исходники, Construct, документы, скриншоты (100 МБ) | [NocturneCircus-Project-v3.1.zip](https://github.com/manushaaaa/nocturne-circus/releases/download/v3.1/NocturneCircus-Project-v3.1.zip) |
| Windows-версия v3.1 | [NocturneCircus-v3.exe](https://github.com/manushaaaa/nocturne-circus/releases/download/v3.1/NocturneCircus-v3.exe) |
| v3.1 одним HTML-файлом | [NocturneCircus-v3.html](https://github.com/manushaaaa/nocturne-circus/releases/download/v3.1/NocturneCircus-v3.html) |
| v3.1 архивом (исходники + HTML + changelog) | [NocturneCircus-v3.zip](https://github.com/manushaaaa/nocturne-circus/releases/download/v3.1/NocturneCircus-v3.zip) |
| v2 (предыдущая версия) | [ZIP](https://github.com/manushaaaa/nocturne-circus/releases/download/v3.1/NocturneCircus-v2.zip) · [EXE](https://github.com/manushaaaa/nocturne-circus/releases/download/v3.1/NocturneCircus-v2.exe) · [HTML](https://github.com/manushaaaa/nocturne-circus/releases/download/v3.1/NocturneCircus-v2.html) |
| **Lite-игра из Construct** (лимиты Free Edition) | [Играть](https://manushaaaa.github.io/nocturne-circus/lite/) · [EXE](https://github.com/manushaaaa/nocturne-circus/releases/download/v3.1/NocturneCircus-Lite.exe) · [ZIP](https://github.com/manushaaaa/nocturne-circus/releases/download/v3.1/NocturneCircus-Lite-game.zip) |
| Страница со всеми кнопками | [download.html](https://manushaaaa.github.io/nocturne-circus/download.html) |

## Управление

- `A` / `D` или `←` / `→` — движение
- `Пробел` / `↑` — прыжок (маленький Клёпа умеет двойной и отталкивается от стен)
- `Shift` — смена формы
- `J` / ЛКМ — атака
- `E` — подобрать шестерёнку
- `Esc` — пауза

Маленький Клёпа: 3 сердца, быстрый, дальняя атака броском носа.
Большой: 6 сердец, медленный, ближний удар пружиной, не прыгает.

На уровне нужно собрать минимум 3 шестерёнки (всего 4 базовых + до 2 с побеждённых врагов)
и дойти до конца.

## Что в репозитории

- `index.html` — игра v3.1 одним файлом, спрайты вшиты в base64; она же открывается
  как GitHub Pages. Работает двойным щелчком, интернет не нужен.
- `sources/` — исходники v3.1: `index.html`, `style.css`, `game.js` и все PNG.
- `sources-v2/` — исходники предыдущей версии v2 (порог 5 шестерёнок).
- `construct/` — проекты Construct 3 (см. таблицу ниже).
- `docs/` — документация: описание проекта, дневник разработки, полный контекст,
  план и отчёт о нативном порте, инструкции запуска, аудит моделей Construct.
- `art/` — арты и варианты спрайтов: NPC, боссы (Левиафан, Шпрехшталмейстер,
  концепты Арлекина), препятствия, пайплайн обработки.
- `qa/` — 24 скриншота проверки хитбоксов и краёв платформ.
- `screenshots/` — кадры из игры и снимки Construct.
- `lite/` — HTML5-экспорт Lite-версии для GitHub Pages.
- `tools/` — скрипты сборки (Construct, Lite, однофайловая сборка).
- `assets/` — иконки веб-версии.

### Проекты Construct 3

| Файл | Что это |
|---|---|
| [Nocturne-Circus-Events.c3p](construct/Nocturne-Circus-Events.c3p) | событийный порт: 8 сцен (Menu, Diary, Level 1–3, Shop, Win, Settings), 46 объектов, без скриптов; спрайты ещё v2 |
| [Nocturne-Circus-v3.c3p](construct/Nocturne-Circus-v3.c3p) | полный проект с моделями v3.1 (карусель, босс-Арлекин, новая шестерёнка); логика событий пока с порогом 5 шестерёнок |
| [Nocturne-Circus-Lite.c3p](construct/Nocturne-Circus-Lite.c3p) | Lite-версия под лимиты Free Edition: 3 уровня, анимации |
| [NocturneCircus-Native.c3p](construct/NocturneCircus-Native.c3p) | нативный прототип: 0 событий, весь геймплей в `scripts/main.js`; три уровня, NPC, босс, UI, сохранения; проверен headless-тестами |
| [NocturneCircus-PlayInConstruct.c3p](construct/NocturneCircus-PlayInConstruct.c3p) | встроенная самодостаточная HTML-игра v3: `main.js` открывает её на весь экран; старый событийный порт лежит внутри запасным вариантом |
| [Test-Platformer.c3p](construct/Test-Platformer.c3p), [construct-reference.c3p](construct/reference/construct-reference.c3p) | тестовый шаблон и справочный пример |

Подробности и ограничения нативного порта — [docs/ПЛАН_НАТИВНОГО_ПОРТА.md](docs/ПЛАН_НАТИВНОГО_ПОРТА.md),
инструкция по открытию в Construct — [docs/КАК_ОТКРЫТЬ_В_КОНСТРУКТЕ.txt](docs/КАК_ОТКРЫТЬ_В_КОНСТРУКТЕ.txt).

## Как устроено

Игра написана на Canvas 2D без библиотек. Сохранение — в `localStorage` браузера.
Хитбоксы препятствий сняты с картинок (crop, размер, inset), спрайты персонажей
обрезаются по альфа-каналу при загрузке. Управление переназначается в настройках
и привязано к физическим кодам клавиш.

Сборки для Windows — лаунчер на PyInstaller: распаковывает игру в
`%LOCALAPPDATA%\NocturneCircus\game` и открывает её в браузере.
