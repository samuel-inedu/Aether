#!/usr/bin/env python3
"""AETHER local environment doctor.

Reports OS, CPU, RAM, GPU/VRAM (or Apple unified memory), disk, toolchain and local inference
backends, then states which AETHER capability tier this machine supports.

Privacy: standard library only, NO network access, nothing is written or transmitted.
Usage:  python3 scripts/doctor.py [--json]
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import os
import platform
import re
import shutil
import socket
import subprocess
import sys
from pathlib import Path
from typing import Any

GIB = 1024**3


def _run(cmd: list[str], timeout: float = 5.0) -> str | None:
    if shutil.which(cmd[0]) is None:
        return None
    try:
        out = subprocess.run(  # noqa: S603 - fixed argv, no shell
            cmd, capture_output=True, text=True, timeout=timeout, check=False
        )
    except (OSError, subprocess.SubprocessError):
        return None
    return (out.stdout or out.stderr).strip() if out.returncode == 0 else None


def _first_line(text: str | None) -> str | None:
    return text.splitlines()[0].strip() if text else None


def memory() -> dict[str, Any]:
    total = None
    system = platform.system()
    if system == "Linux":
        try:
            m = re.search(r"MemTotal:\s+(\d+) kB", Path("/proc/meminfo").read_text())
            total = int(m.group(1)) * 1024 if m else None
        except OSError:
            pass
    elif system == "Darwin":
        raw = _run(["sysctl", "-n", "hw.memsize"])
        total = int(raw) if raw and raw.isdigit() else None
    elif system == "Windows":
        raw = _run(
            [
                "powershell",
                "-NoProfile",
                "-Command",
                "(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory",
            ]
        )
        total = int(raw) if raw and raw.isdigit() else None
    return {"total_gib": round(total / GIB, 1) if total else None}


def cpu() -> dict[str, Any]:
    name = platform.processor() or None
    if platform.system() == "Linux":
        try:
            m = re.search(r"model name\s*:\s*(.+)", Path("/proc/cpuinfo").read_text())
            name = m.group(1).strip() if m else name
        except OSError:
            pass
    elif platform.system() == "Darwin":
        name = _run(["sysctl", "-n", "machdep.cpu.brand_string"]) or name
    return {"arch": platform.machine(), "model": name, "logical_cores": os.cpu_count()}


def gpus() -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = []
    nv = _run(
        [
            "nvidia-smi",
            "--query-gpu=name,memory.total,driver_version",
            "--format=csv,noheader,nounits",
        ]
    )
    for line in (nv or "").splitlines():
        parts = [p.strip() for p in line.split(",")]
        if len(parts) >= 2:
            found.append(
                {
                    "vendor": "nvidia",
                    "name": parts[0],
                    "vram_gib": round(int(parts[1]) / 1024, 1) if parts[1].isdigit() else None,
                    "driver": parts[2] if len(parts) > 2 else None,
                    "backend": "cuda",
                }
            )
    rocm = _run(["rocm-smi", "--showproductname"])
    if rocm:
        found.append(
            {"vendor": "amd", "name": _first_line(rocm), "vram_gib": None, "backend": "rocm"}
        )
    if platform.system() == "Darwin" and platform.machine() == "arm64":
        found.append(
            {
                "vendor": "apple",
                "name": cpu()["model"],
                "backend": "mps",
                "unified_memory_gib": memory()["total_gib"],
            }
        )
    return found


def disk(path: Path) -> dict[str, Any]:
    usage = shutil.disk_usage(path)
    return {
        "path": str(path),
        "free_gib": round(usage.free / GIB, 1),
        "total_gib": round(usage.total / GIB, 1),
    }


def _port_open(port: int, host: str = "127.0.0.1") -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.3)
        return s.connect_ex((host, port)) == 0  # loopback only


def toolchain() -> dict[str, Any]:
    docker_ver = _first_line(_run(["docker", "--version"]))
    return {
        "python": platform.python_version(),
        "node": _first_line(_run(["node", "--version"])),
        "pnpm": _first_line(_run(["pnpm", "--version"])),
        "uv": _first_line(_run(["uv", "--version"])),
        "docker": docker_ver,
        "docker_daemon": bool(
            docker_ver and _run(["docker", "info", "--format", "{{.ServerVersion}}"])
        ),
        "postgres_client": _first_line(_run(["psql", "--version"])),
        "postgres_listening_5432": _port_open(5432),
    }


def inference_backends() -> dict[str, Any]:
    torch: dict[str, Any] = {"installed": importlib.util.find_spec("torch") is not None}
    if torch["installed"]:
        probe = _run(
            [
                sys.executable,
                "-c",
                "import torch,json;print(json.dumps({'version':torch.__version__,"
                "'cuda':torch.cuda.is_available(),"
                "'mps':getattr(torch.backends,'mps',None) is not None and "
                "torch.backends.mps.is_available()}))",
            ],
            timeout=60,
        )
        if probe:
            torch.update(json.loads(probe.splitlines()[-1]))
    return {
        "torch": torch,
        "tensorflow_installed": importlib.util.find_spec("tensorflow") is not None,
        "ollama": {
            "cli": _first_line(_run(["ollama", "--version"])),
            "server_listening_11434": _port_open(11434),
        },
        "llama_cpp_server": shutil.which("llama-server") is not None,
    }


def capability_tier(report: dict[str, Any]) -> dict[str, str]:
    ram = report["memory"]["total_gib"] or 0
    best_vram = max((g.get("vram_gib") or 0 for g in report["gpus"]), default=0)
    apple = next((g for g in report["gpus"] if g["vendor"] == "apple"), None)
    if best_vram >= 12 or (apple and ram >= 32):
        tier, note = "A", "Local SDXL-class image generation feasible."
    elif best_vram >= 6 or (apple and ram >= 16):
        tier, note = "B", "Local SD1.5/small-model generation feasible; SDXL slow."
    elif ram >= 8:
        tier, note = (
            "C",
            (
                "CPU only: run embeddings/small models locally; use the deterministic "
                "composition fallback instead of diffusion image generation."
            ),
        )
    else:
        tier, note = "D", "Below recommended spec (8 GiB RAM); core app only."
    return {"tier": tier, "note": note}


def build_report() -> dict[str, Any]:
    repo_root = Path(__file__).resolve().parents[1]
    report: dict[str, Any] = {
        "os": {
            "system": platform.system(),
            "release": platform.release(),
            "platform": platform.platform(),
        },
        "cpu": cpu(),
        "memory": memory(),
        "gpus": gpus(),
        "disk": disk(repo_root),
        "toolchain": toolchain(),
        "inference": inference_backends(),
    }
    report["capability"] = capability_tier(report)
    return report


def _print_human(r: dict[str, Any]) -> None:
    def row(k: str, v: Any) -> None:
        print(f"  {k:<26} {v if v not in (None, '') else '—'}")

    print("AETHER doctor (local only — nothing transmitted)\n")
    row("OS", r["os"]["platform"])
    row("CPU", f"{r['cpu']['model']} ({r['cpu']['arch']}, {r['cpu']['logical_cores']} threads)")
    row("RAM (GiB)", r["memory"]["total_gib"])
    if r["gpus"]:
        for g in r["gpus"]:
            mem = g.get("vram_gib") or g.get("unified_memory_gib")
            row(f"GPU ({g['backend']})", f"{g['name']} · {mem} GiB")
    else:
        row("GPU", "none detected (CPU only)")
    row("Disk free (GiB)", f"{r['disk']['free_gib']} of {r['disk']['total_gib']}")
    for k, v in r["toolchain"].items():
        row(k, v)
    inf = r["inference"]
    row("torch", inf["torch"].get("version") if inf["torch"]["installed"] else "not installed")
    row("tensorflow", "installed" if inf["tensorflow_installed"] else "not installed")
    row("ollama", inf["ollama"]["cli"] or "not installed")
    row("llama.cpp server", inf["llama_cpp_server"])
    print(f"\n  Capability tier {r['capability']['tier']}: {r['capability']['note']}")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--json", action="store_true", help="emit machine-readable JSON")
    args = ap.parse_args(argv)
    report = build_report()
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        _print_human(report)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
