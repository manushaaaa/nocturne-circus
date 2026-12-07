# Nocturne Circus

Платформер про ночной цирк. Клоун Клёпа — последняя живая игрушка создателя парка:
он собирает шестерёнки, чтобы запустить Главную карусель и вернуть радость.
Три уровня, две формы героя, босс, магазин улучшений.

**Играть в браузере:** https://manushaaaa.github.io/nocturne-circus/

[![Уровень 1](screenshots/01_level1.png)](https://manushaaaa.github.io/nocturne-circus/)

## Скачать

| Что | Где |
|---|---|
| Проект Construct 3 (`.c3p`) | [Скачать напрямую](https://manushaaaa.github.io/nocturne-circus/construct/Nocturne-Circus-Events.c3p) |
| Всё вместе: игра, исходники, Construct, документы | [Архив (83 МБ)](https://github.com/manushaaaa/nocturne-circus/releases/latest) |
| **Lite-игра из Construct** (собрана экспортом, влезает в Free Edition) | [Играть](https://manushaaaa.github.io/nocturne-circus/lite/) · [EXE](https://github.com/manushaaaa/nocturne-circus/releases/download/v1.0/NocturneCircus-Lite.exe) |
| **Lite-проект Construct** (один уровень, лимиты Free Edition) | [Nocturne-Circus-Lite.c3p](https://manushaaaa.github.io/nocturne-circus/construct/Nocturne-Circus-Lite.c3p) |

Ни ссылка на игру, ни файлы не требуют входа в аккаунт.
Страница со всеми кнопками: https://manushaaaa.github.io/nocturne-circus/download.html

## Управление

- `A` / `D` или `←` / `→` — движение
- `Пробел` / `↑` — прыжок (маленький Клёпа умеет двойной и отталкивается от стен)
- `Shift` — смена формы
- `J` / ЛКМ — атака
- `E` — подобрать шестерёнку
- `Esc` — пауза

Маленький Клёпа: 3 сердца, быстрый, дальняя атака броском носа.
Большой: 6 сердец, медленный, ближний удар пружиной, не прыгает.

## Как устроено

- `index.html` — вся игра одним файлом, спрайты вшиты в base64. Открывается двойным
  щелчком, интернет не нужен.
- `construct/Nocturne-Circus-Events.c3p` — полный проект Construct 3: 8 сцен
  (меню, дневник, три уровня, магазин, победа, настройки) и 46 объектов.
  Вся игра собрана событиями: две формы клоуна, ближние и дальние враги с линией
  видимости, шипы, батуты, рельсы, босс с залпами, магазин улучшений,
  сохранение, пауза. Скриптов нет.
- `docs/` — описание проекта и дневник разработки.
- `screenshots/` — кадры из игры.

Игра написана на Canvas без библиотек. Сохранение — в `localStorage` браузера.
В Construct логика собрана событиями, без скриптов.
