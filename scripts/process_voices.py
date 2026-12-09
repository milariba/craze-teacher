#!/usr/bin/env python3
"""
Trims silence with 50ms RMS dB analysis (> -42 dB, +0.06s lead / +0.14s tail),
loudness-normalizes (-12 LUFS), and encodes Gemini 3.8 Flash TTS WAV clips
to ultra-lightweight 96kbps mono MP3s in public/assets/audio/voices/.
"""
from __future__ import annotations

import math
import struct
import subprocess
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "raw_assets" / "voices"
OUT_DIR = ROOT / "public" / "assets" / "audio" / "voices"


def detect_speech_bounds(wav_path: Path, threshold_db: float = -42.0) -> tuple[float, float, float]:
    with wave.open(str(wav_path), "rb") as wf:
        sr = wf.getframerate()
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        n = wf.getnframes()
        raw = wf.readframes(n)
    total_dur = n / max(1, sr)
    if sw != 2 or n == 0:
        return 0.0, total_dur, total_dur

    samples = struct.unpack(f"<{n * ch}h", raw)
    if ch > 1:
        samples = samples[::ch]

    win = max(1, int(sr * 0.05))  # 50ms window
    active_windows: list[int] = []
    for idx, i in enumerate(range(0, len(samples), win)):
        chunk = samples[i : i + win]
        if not chunk:
            continue
        rms = math.sqrt(sum(s * s for s in chunk) / len(chunk)) / 32768.0
        db = 20.0 * math.log10(max(rms, 1e-9))
        if db > threshold_db:
            active_windows.append(idx)

    if not active_windows:
        return 0.0, total_dur, total_dur

    start = max(0.0, active_windows[0] * 0.05 - 0.06)
    end = min(total_dur, (active_windows[-1] + 1) * 0.05 + 0.14)
    return start, end, total_dur


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    wavs = sorted(RAW_DIR.glob("*.wav"))
    if not wavs:
        print("[WARN] No WAV files found in", RAW_DIR)
        return

    total_kb = 0.0
    for wav in wavs:
        start, end, total = detect_speech_bounds(wav)
        dur = max(0.25, end - start)
        dst = OUT_DIR / f"{wav.stem}.mp3"
        cmd = [
            "ffmpeg", "-y",
            "-ss", f"{start:.3f}",
            "-t", f"{dur:.3f}",
            "-i", str(wav),
            "-af", "loudnorm=I=-12:TP=-1.0:LRA=9",
            "-ac", "1",
            "-ar", "24000",
            "-codec:a", "libmp3lame",
            "-b:a", "96k",
            str(dst),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        kb = dst.stat().st_size / 1024
        total_kb += kb
        print(f"[OK] {dst.relative_to(ROOT)} | trim={start:.2f}..{end:.2f}s/{total:.2f}s | {kb:.1f} KB")

    print(f"TOTAL VOICE PACK: {len(wavs)} clips, {total_kb:.1f} KB")


if __name__ == "__main__":
    main()
