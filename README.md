# Nocturne Circus

Платформер про ночной цирк. Клоун Клёпа — последняя живая игрушка создателя парка:
он собирает шестерёнки, чтобы запустить Главную карусель и вернуть радость.
Три уровня, две формы героя, босс, магазин улучшений.

**Играть в браузере:** https://manushaaaa.github.io/nocturne-circus/

[![Уровень 1](screenshots/01_level1.png)](https://manushaaaa.github.io/nocturne-circus/)

## Скачать

| Что | Где |
|---|---|
| Проект Construct 3 (`.c3p`) | [Releases → Nocturne-Circus.c3p](https://github.com/manushaaaa/nocturne-circus/releases/latest) |
| Всё вместе: игра, исходники, Construct, документы | [Releases → NocturneCircus_Project_ru.zip](https://github.com/manushaaaa/nocturne-circus/releases/latest) |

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
- `construct/Nocturne-Circus.c3p` — сцена в Construct 3: слои, фон, клоун, работники,
  клетка, ящики, карусель.
- `docs/` — описание проекта и дневник разработки.
- `screenshots/` — кадры из игры.

Игра написана на Canvas без библиотек. Сохранение — в `localStorage` браузера.
