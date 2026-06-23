"""一键启动前后端开发服务。

用法:
    python webui.py

会同时拉起:
    - 后端 FastAPI (uvicorn)  -> http://localhost:8000  (接口文档 /docs)
    - 前端 Vite 开发服务器     -> http://localhost:5173

按 Ctrl+C 一次即可同时停止两个进程。
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND_DIR = ROOT / "backend"
FRONTEND_DIR = ROOT / "frontend"

# Windows 控制台默认 GBK，强制 UTF-8 以免中文与子进程输出乱码/解码报错。
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BACKEND_URL = "http://localhost:8000"
FRONTEND_URL = "http://localhost:5173"


def _npm_cmd() -> str:
    """Windows 上 npm 实际是 npm.cmd，需显式查找。"""
    return shutil.which("npm") or shutil.which("npm.cmd") or "npm"


def _stream(prefix: str, proc: subprocess.Popen) -> None:
    """给子进程输出加上前缀，方便区分前/后端日志。"""
    assert proc.stdout is not None
    for line in proc.stdout:
        sys.stdout.write(f"{prefix} {line}")
        sys.stdout.flush()


def main() -> int:
    if not BACKEND_DIR.exists() or not FRONTEND_DIR.exists():
        print("找不到 backend/ 或 frontend/ 目录，请在项目根目录运行。", file=sys.stderr)
        return 1

    if not (FRONTEND_DIR / "node_modules").exists():
        print("前端依赖未安装，请先在 frontend/ 下执行 npm install。", file=sys.stderr)
        return 1

    procs: list[subprocess.Popen] = []

    # 后端: uvicorn --reload
    backend = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--reload",
         "--host", "0.0.0.0", "--port", "8000"],
        cwd=str(BACKEND_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
        bufsize=1,
    )
    procs.append(backend)

    # 前端: npm run dev
    frontend = subprocess.Popen(
        [_npm_cmd(), "run", "dev"],
        cwd=str(FRONTEND_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
        bufsize=1,
        shell=(os.name == "nt"),
    )
    procs.append(frontend)

    threads = [
        threading.Thread(target=_stream, args=("[后端]", backend), daemon=True),
        threading.Thread(target=_stream, args=("[前端]", frontend), daemon=True),
    ]
    for t in threads:
        t.start()

    print("=" * 56)
    print(f"  后端 API   {BACKEND_URL}   (文档 {BACKEND_URL}/docs)")
    print(f"  前端页面   {FRONTEND_URL}")
    print("  按 Ctrl+C 停止")
    print("=" * 56)

    try:
        # 任一进程退出就整体收尾
        while True:
            for p in procs:
                code = p.poll()
                if code is not None:
                    print(f"\n子进程已退出 (code={code})，正在停止其余进程……")
                    raise KeyboardInterrupt
            for p in procs:
                try:
                    p.wait(timeout=0.5)
                except subprocess.TimeoutExpired:
                    pass
    except KeyboardInterrupt:
        pass
    finally:
        for p in procs:
            if p.poll() is None:
                try:
                    p.terminate()
                except Exception:
                    pass
        for p in procs:
            try:
                p.wait(timeout=5)
            except subprocess.TimeoutExpired:
                p.kill()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
