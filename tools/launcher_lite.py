import sys, os, shutil, socket, threading, webbrowser, time
import http.server
import functools
from pathlib import Path


def main():
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    source = base / "lite"
    game = Path(os.environ.get("LOCALAPPDATA", str(Path.home() / "AppData" / "Local"))) / "NocturneCircusLite" / "game"
    game.mkdir(parents=True, exist_ok=True)

    if source.exists():
        for root, dirs, files in os.walk(source):
            rel = os.path.relpath(root, source)
            target_dir = game if rel == "." else game / rel
            target_dir.mkdir(parents=True, exist_ok=True)
            for name in files:
                shutil.copy2(Path(root) / name, target_dir / name)

    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(game))
    port = 0
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    url = "http://127.0.0.1:%d/" % port
    print("=" * 56)
    print(" Nocturne Circus Lite")
    print(" Игра открыта в браузере: %s" % url)
    print(" Не закрывайте это окно, пока играете.")
    print(" Закрыли окно — локальный сервер остановился.")
    print("=" * 56)
    try:
        os.system("title Nocturne Circus Lite - не закрывайте это окно")
    except Exception:
        pass

    if "--no-browser" not in sys.argv:
        webbrowser.open(url, new=2)

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
