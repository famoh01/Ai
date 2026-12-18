#!/usr/bin/env python3
"""
Cataclysm: DDA — เล่นผ่านเบราว์เซอร์
- เสิร์ฟหน้าเว็บ (xterm.js) และ WebSocket ในพอร์ตเดียว
- แต่ละแท็บ = 1 หน้าจอ PTY ที่รันตัวเกมจริง (cataclysm ที่คอมไพล์จากซอร์ส)
"""
import asyncio
import fcntl
import json
import os
import pty
import signal
import struct
import sys
import termios
from pathlib import Path

import websockets
from websockets.asyncio.server import serve
from websockets.datastructures import Headers
from websockets.http11 import Response

WEB_DIR = Path(os.environ.get("WEB_DIR", "/tmp/wz/web"))
GAME_DIR = Path(os.environ.get("GAME_DIR", "/tmp/wz/game"))
GAME_BIN = os.environ.get("GAME_BIN", str(GAME_DIR / "cataclysm"))
PORT = int(os.environ.get("PORT", "8080"))

MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".map": "application/json",
}


def http_response(body: bytes, content_type: str, status: int = 200) -> Response:
    headers = Headers()
    headers["Content-Type"] = content_type
    headers["Content-Length"] = str(len(body))
    headers["Cache-Control"] = "no-store"
    return Response(status, "OK" if status == 200 else "Not Found", headers, body)


def process_request(connection, request):
    """ให้ HTTP ปกติเสิร์ฟไฟล์ static; /ws ปล่อยให้เป็น WebSocket"""
    path = request.path.split("?")[0]
    if path == "/ws":
        return None
    if path in ("/", ""):
        path = "/index.html"
    target = (WEB_DIR / path.lstrip("/")).resolve()
    try:
        target.relative_to(WEB_DIR.resolve())
    except ValueError:
        return http_response(b"forbidden", "text/plain", 403)
    if not target.is_file():
        return http_response(b"not found", "text/plain", 404)
    return http_response(target.read_bytes(), MIME.get(target.suffix.lower(), "application/octet-stream"))


def set_winsize(fd: int, rows: int, cols: int):
    rows = max(10, min(rows, 300))
    cols = max(20, min(cols, 400))
    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))


async def handle_session(ws):
    """1 การเชื่อมต่อ = 1 ตัวเกม"""
    loop = asyncio.get_running_loop()
    master, slave = pty.openpty()
    set_winsize(master, 40, 120)

    env = os.environ.copy()
    env.pop("TERMINFO", None)
    env.update({
        "TERM": "xterm-256color",
        "LANG": "C.UTF-8",
        "LC_ALL": "C.UTF-8",
        "HOME": str(GAME_DIR),
        # static ncurses ของเรายังไม่มี terminfo ในตัว → ชี้ไปที่ฐานข้อมูลของระบบ
        "TERMINFO_DIRS": "/usr/lib/terminfo:/lib/terminfo:/usr/share/terminfo",
    })

    pid = os.fork()
    if pid == 0:  # child
        try:
            os.setsid()
            fcntl.ioctl(slave, termios.TIOCSCTTY, 0)
            os.dup2(slave, 0)
            os.dup2(slave, 1)
            os.dup2(slave, 2)
            os.close(master)
            os.chdir(GAME_DIR)
            os.execvpe(GAME_BIN, [GAME_BIN], env)
        except BaseException:
            os._exit(1)
    os.close(slave)

    queue: asyncio.Queue = asyncio.Queue()

    def on_readable():
        try:
            data = os.read(master, 65536)
        except OSError:
            data = b""
        queue.put_nowait(data)

    loop.add_reader(master, on_readable)

    async def pump_out():
        while True:
            data = await queue.get()
            if not data:
                break
            await ws.send(data)
        try:
            await ws.close()
        except Exception:
            pass

    out_task = asyncio.create_task(pump_out())
    try:
        async for message in ws:
            if isinstance(message, str):
                try:
                    msg = json.loads(message)
                except ValueError:
                    continue
                if "resize" in msg:
                    cols, rows = msg["resize"]
                    set_winsize(master, int(rows), int(cols))
                    os.kill(pid, signal.SIGWINCH)
            else:
                os.write(master, message)
    except Exception:
        pass
    finally:
        loop.remove_reader(master)
        out_task.cancel()
        try:
            os.killpg(os.getpgid(pid), signal.SIGKILL)
        except Exception:
            pass
        try:
            os.waitpid(pid, 0)
        except Exception:
            pass
        try:
            os.close(master)
        except Exception:
            pass


async def main():
    print(f"serving {WEB_DIR} + game {GAME_BIN} on 0.0.0.0:{PORT}", flush=True)
    async with serve(handle_session, "0.0.0.0", PORT, process_request=process_request,
                     max_size=None, ping_interval=None):
        await asyncio.Future()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        sys.exit(0)
