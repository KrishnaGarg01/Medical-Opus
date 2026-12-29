"""Local Medical Opus demo. Run with the backend virtual environment's Python."""
import argparse
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import threading
import time
from urllib.request import build_opener, ProxyHandler
import webbrowser

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
API = f"http://{HOST}:8000/api"
SITE = f"http://{HOST}:5173/"
LOCAL = build_opener(ProxyHandler({}))

# A private pipe ties this Vite instance to this launcher, even on Windows.
VITE = """
import { createServer } from 'vite';
const server = await createServer({
  clearScreen: false,
  server: {host: '127.0.0.1', port: 5173, strictPort: true, open: false}
});
await server.listen();
process.stdin.on('end', async () => { await server.close(); process.exit(0); });
process.stdin.resume();
"""


def check_port(port):
    with socket.socket() as probe:
        if os.name == "nt":
            probe.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        try:
            probe.bind((HOST, port))
        except OSError as exc:
            raise RuntimeError(
                f"Port {port} is occupied or unavailable. Close your other demo "
                "if it is running, then retry. No existing process was stopped."
            ) from exc


def read(url):
    with LOCAL.open(url, timeout=2) as response:
        return response.read()


def run(open_browser):
    os.chdir(ROOT)
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Install Node.js 24 with npm and reopen PowerShell.")
    packages = json.loads(Path("package.json").read_text(encoding="utf8"))
    missing = [name for name in packages["dependencies"] | packages["devDependencies"]
               if not (Path("node_modules") / name / "package.json").is_file()]
    if missing:
        raise RuntimeError(f"Missing {missing[0]}. Run npm.cmd ci in the project root.")
    try:
        import uvicorn
        from backend.app.main import create_app
    except ImportError as exc:
        raise RuntimeError(
            f"{exc}. Use the backend virtual environment and run "
            "python -m pip install -r backend/requirements-demo.txt."
        ) from exc

    check_port(8000)
    check_port(5173)
    server = uvicorn.Server(uvicorn.Config(create_app(development=True), host=HOST, port=8000, access_log=False))
    worker = threading.Thread(target=server.run, daemon=True)
    vite = None

    def check_servers():
        if not worker.is_alive():
            raise RuntimeError("FastAPI stopped. Check the database path and messages above.")
        if vite.poll() is not None:
            raise RuntimeError("Vite stopped. Check Node.js, npm.cmd ci and the messages above.")

    try:
        worker.start()
        vite = subprocess.Popen(
            [node, "--input-type=module", "-e", VITE],
            env={**os.environ, "VITE_MEDICAL_OPUS_API_URL": API},
            stdin=subprocess.PIPE,
            creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if os.name == "nt" else 0,
        )
        deadline = time.monotonic() + 60
        while time.monotonic() < deadline:
            check_servers()
            try:
                if (server.started and json.loads(read(API + "/health")).get("mode") == "synthetic"
                        and b"Medical Opus" in read(SITE) and read(SITE + "src/main.tsx")):
                    break
            except (OSError, ValueError):
                pass
            time.sleep(0.25)
        else:
            raise RuntimeError("Readiness timed out. Check the startup messages above.")
        print(f"Medical Opus ready at {SITE}  Press Enter to stop.", flush=True)
        if open_browser:
            try:
                if not webbrowser.open(SITE):
                    print(f"Open {SITE} manually.")
            except (OSError, webbrowser.Error):
                print(f"Open {SITE} manually.")
        if os.name == "nt" and sys.stdin and sys.stdin.isatty():
            import msvcrt
            while True:
                check_servers()
                if msvcrt.kbhit() and msvcrt.getwch() in ("\r", "\n", "\x03"):
                    break
                time.sleep(0.15)
        else:
            stop = threading.Event()

            def wait_for_enter():
                if sys.stdin and sys.stdin.readline():
                    stop.set()

            threading.Thread(target=wait_for_enter, daemon=True).start()
            while not stop.wait(0.5):
                check_servers()
    finally:
        server.should_exit = True
        if vite is not None:
            vite.stdin.close()
            try:
                vite.wait(timeout=6)
            except subprocess.TimeoutExpired:
                vite.terminate()
                vite.wait()
        if worker.ident is not None:
            worker.join()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-browser", action="store_true", help="Print the URL without opening it")
    try:
        run(not parser.parse_args().no_browser)
    except KeyboardInterrupt:
        pass
    except (OSError, RuntimeError, ValueError) as error:
        sys.exit(f"Startup error: {error}")
