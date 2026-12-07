from pathlib import Path
import os
import shutil
import sys
import webbrowser


ASSETS = (
    "index.html",
    "style.css",
    "game.js",
    "circus-bg.png",
    "clown-sprite.png",
    "melee-01-gearbrawler.png",
    "melee-02-pipewrench-automaton.png",
    "melee-03-spring-hammer-toy.png",
    "ranged-01-firework-mortar.png",
    "ranged-02-gear-slinger.png",
    "ranged-03-ferris-launcher.png",
    "obstacle-cage.png",
    "obstacle-crates.png",
    "obstacle-carousel.png",
)


def main() -> None:
    bundled = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    if getattr(sys, "frozen", False):
        local_app_data = Path(os.environ.get("LOCALAPPDATA", str(Path.home() / "AppData" / "Local")))
        game_dir = local_app_data / "NocturneCircus" / "game"
        game_dir.mkdir(parents=True, exist_ok=True)
        for name in ASSETS:
            source = bundled / name
            if not source.exists():
                raise SystemExit(f"Не найден файл игры: {name}")
            shutil.copy2(source, game_dir / name)
    else:
        game_dir = bundled

    entry = game_dir / "index.html"
    if not entry.exists():
        raise SystemExit("Не найден файл игры index.html")
    webbrowser.open(entry.as_uri(), new=1)


if __name__ == "__main__":
    main()
