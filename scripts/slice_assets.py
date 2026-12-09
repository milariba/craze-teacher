#!/usr/bin/env python3
"""
Automated asset pipeline for 《发疯的老师：按时下班》 (Cyber Steel-tier Nano Banana 3 upgrade).
- Converts & optimizes 1440x810 HD pixel backdrops to public/assets/bg/
- Auto-trims transparent title logo to public/assets/ui/title-logo.png
- Slices transparent Nano Banana 3 grid sprite sheets into foot-aligned horizontal strips
  with uniform per-character scale (zero height jitter between poses!)
"""
from __future__ import annotations

import os
from pathlib import Path
from typing import Iterable, Tuple
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw_assets"
OUT = ROOT / "public" / "assets"


def ensure_dirs() -> None:
    for sub in ["bg", "ui", "sprites", "portraits", "props", "fx", "audio"]:
        (OUT / sub).mkdir(parents=True, exist_ok=True)


def save_backdrop(src_stem: str, dst_name: str, size: Tuple[int, int] = (1440, 810)) -> bool:
    src = None
    for ext in (".jpg", ".jpeg", ".png", ".webp"):
        cand = RAW / f"{src_stem}{ext}"
        if cand.exists():
            src = cand
            break
    if not src:
        print(f"[SKIP] backdrop not found: {src_stem}")
        return False
    im = Image.open(src).convert("RGB")
    im = im.resize(size, Image.Resampling.LANCZOS)
    dst = OUT / "bg" / dst_name
    im.save(dst, "JPEG", quality=88, optimize=True, progressive=True)
    print(f"[OK] backdrop {dst.relative_to(ROOT)} ({dst.stat().st_size // 1024} KB)")
    return True


def clean_alpha(im: Image.Image, threshold: int = 24) -> Image.Image:
    """Zero out faint alpha dust below threshold for crisp pixel edges."""
    rgba = im.convert("RGBA")
    r, g, b, a = rgba.split()
    a = a.point(lambda v: 0 if v < threshold else v)
    return Image.merge("RGBA", (r, g, b, a))


def alpha_bbox(im: Image.Image, threshold: int = 32) -> Tuple[int, int, int, int] | None:
    a = im.getchannel("A")
    mask = a.point(lambda v: 255 if v >= threshold else 0)
    return mask.getbbox()


def save_trimmed_png(src_path: Path, dst_path: Path, max_w: int, max_h: int) -> bool:
    if not src_path.exists():
        print(f"[SKIP] missing {src_path.name}")
        return False
    im = clean_alpha(Image.open(src_path))
    box = alpha_bbox(im)
    if box:
        im = im.crop(box)
    w, h = im.size
    scale = min(max_w / max(1, w), max_h / max(1, h), 1.0)
    nw, nh = max(1, int(round(w * scale))), max(1, int(round(h * scale)))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst_path, "PNG", optimize=True)
    print(f"[OK] png {dst_path.relative_to(ROOT)} ({nw}x{nh}, {dst_path.stat().st_size // 1024} KB)")
    return True


def _find_nonempty_spans(occ: list[int], expected: int, total_len: int, threshold: int = 2) -> list[Tuple[int, int]]:
    """Find contiguous non-empty spans along an axis; falls back to uniform grid if count differs."""
    spans: list[Tuple[int, int]] = []
    in_s = False
    start = 0
    for i, v in enumerate(occ):
        if v > threshold and not in_s:
            start = i
            in_s = True
        elif v <= threshold and in_s:
            if i - start >= 20:
                spans.append((start, i - 1))
            in_s = False
    if in_s and total_len - start >= 20:
        spans.append((start, total_len - 1))
    if len(spans) == expected:
        return spans
    step = total_len / expected
    return [(int(round(i * step)), int(round((i + 1) * step))) for i in range(expected)]


def extract_grid_cells(
    sheet: Image.Image,
    rows: int,
    cols: int,
    inset_ratio: float = 0.01,
) -> list[list[Image.Image]]:
    """Slice sheet using detected empty transparent row/column gaps so tall objects are never clipped."""
    sheet = clean_alpha(sheet)
    W, H = sheet.size
    alpha = sheet.getchannel("A")
    row_occ = [sum(1 for x in range(0, W, 4) if alpha.getpixel((x, y)) >= 32) for y in range(H)]
    col_occ = [sum(1 for y in range(0, H, 4) if alpha.getpixel((x, y)) >= 32) for x in range(W)]
    row_spans = _find_nonempty_spans(row_occ, rows, H)
    col_spans = _find_nonempty_spans(col_occ, cols, W)

    grid: list[list[Image.Image]] = []
    for r in range(rows):
        y0, y1 = row_spans[r]
        ry_pad = max(0, int((y1 - y0) * inset_ratio))
        row_cells = []
        for c in range(cols):
            x0, x1 = col_spans[c]
            cx_pad = max(0, int((x1 - x0) * inset_ratio))
            cell = sheet.crop((max(0, x0 - 2), max(0, y0 - 2), min(W, x1 + 3), min(H, y1 + 3)))
            if cx_pad > 0 and ry_pad > 0 and cell.width > cx_pad * 4 and cell.height > ry_pad * 4:
                # Only alpha-crop cleanly without cutting into object
                pass
            box = alpha_bbox(cell, threshold=36)
            if box:
                cell = cell.crop(box)
            row_cells.append(cell)
        grid.append(row_cells)
    return grid


def pack_strip(
    frames: Iterable[Image.Image],
    frame_size: Tuple[int, int],
    align: str = "bottom",
    pad_margin: int = 6,
    uniform_scale: bool = True,
) -> Image.Image:
    """
    Pack cropped RGBA frames into a uniform horizontal strip.
    When uniform_scale=True, all frames in the strip share the same scale factor
    so character head/body proportions never jitter between poses.
    """
    frame_list = list(frames)
    fw, fh = frame_size
    avail_w = fw - pad_margin * 2
    avail_h = fh - pad_margin * 2

    if uniform_scale:
        max_src_w = max((f.width for f in frame_list), default=1)
        max_src_h = max((f.height for f in frame_list), default=1)
        shared_scale = min(avail_w / max(1, max_src_w), avail_h / max(1, max_src_h))
    else:
        shared_scale = None

    strip = Image.new("RGBA", (fw * len(frame_list), fh), (0, 0, 0, 0))
    for i, fr in enumerate(frame_list):
        if fr.width == 0 or fr.height == 0:
            continue
        scale = (
            shared_scale
            if shared_scale is not None
            else min(avail_w / max(1, fr.width), avail_h / max(1, fr.height))
        )
        nw = max(1, int(round(fr.width * scale)))
        nh = max(1, int(round(fr.height * scale)))
        # Cap if somehow wider than frame
        if nw > avail_w or nh > avail_h:
            s2 = min(avail_w / nw, avail_h / nh)
            nw = max(1, int(round(nw * s2)))
            nh = max(1, int(round(nh * s2)))
        resized = fr.resize((nw, nh), Image.Resampling.LANCZOS)
        dx = i * fw + (fw - nw) // 2
        if align == "bottom":
            dy = fh - pad_margin - nh
        else:
            dy = (fh - nh) // 2
        strip.alpha_composite(resized, (dx, dy))
    return strip


def save_strip(strip: Image.Image, rel_dst: str) -> None:
    dst = OUT / rel_dst
    dst.parent.mkdir(parents=True, exist_ok=True)
    strip.save(dst, "PNG", optimize=True)
    print(f"[OK] strip {dst.relative_to(ROOT)} ({strip.width}x{strip.height}, {dst.stat().st_size // 1024} KB)")


def find_raw(stem: str) -> Path | None:
    for ext in (".png", ".jpg", ".jpeg", ".webp"):
        p = RAW / f"{stem}{ext}"
        if p.exists():
            return p
    return None


def process_all() -> None:
    ensure_dirs()

    # 1. Backdrops & Title Key Art
    save_backdrop("title_keyart", "title-keyart.jpg")
    save_backdrop("bg_office", "office-bg.jpg")
    save_backdrop("bg_hallway", "hallway-bg.jpg")
    save_backdrop("bg_gate", "gate-bg.jpg")
    save_backdrop("bg_dawn_playground", "dawn-playground-bg.jpg")

    # 2. Title Logo
    logo_raw = find_raw("title_logo")
    if logo_raw:
        save_trimmed_png(logo_raw, OUT / "ui" / "title-logo.png", 920, 320)

    # 3. Hero Teacher 8-frame strip (2x4 grid -> 8x 128x128 strip)
    teacher_raw = find_raw("teacher_sheet")
    if teacher_raw:
        grid = extract_grid_cells(Image.open(teacher_raw), 2, 4)
        frames = [cell for row in grid for cell in row]
        save_strip(pack_strip(frames, (128, 128), align="bottom", pad_margin=4, uniform_scale=True), "sprites/teacher.png")

    # 4. Named Bosses (4 sheets, each 2 rows x 4 cols -> 4-frame 128x128 or 144x144 strips)
    boss_sheets = [
        ("boss_sheet_1", ["boss_snack_mom", "boss_blame_dad"], (128, 128)),
        ("boss_sheet_2", ["boss_group_mom", "boss_complaint_dad"], (128, 128)),
        ("boss_sheet_3", ["boss_form_director", "boss_dean"], (128, 128)),
        ("boss_sheet_4", ["boss_principal"], (144, 144)),
    ]
    for stem, names, fsize in boss_sheets:
        raw = find_raw(stem)
        if not raw:
            print(f"[SKIP] missing {stem}")
            continue
        rows = len(names)
        grid = extract_grid_cells(Image.open(raw), rows, 4)
        for r, name in enumerate(names):
            save_strip(pack_strip(grid[r], fsize, align="bottom", pad_margin=4, uniform_scale=True), f"sprites/{name}.png")

    # 5. Minions (3 rows x 3 cols -> 3-frame 128x128 strips)
    minions_raw = find_raw("minions_sheet")
    if minions_raw:
        grid = extract_grid_cells(Image.open(minions_raw), 3, 3)
        for r, name in enumerate(["minion_phone", "minion_paper", "minion_chat"]):
            save_strip(pack_strip(grid[r], (128, 128), align="bottom", pad_margin=6, uniform_scale=True), f"sprites/{name}.png")

    # 6. 10 Portraits (2 rows x 5 cols -> 240x240 PNG)
    portraits_raw = find_raw("portraits_sheet")
    if portraits_raw:
        im = Image.open(portraits_raw).convert("RGB")
        W, H = im.size
        bg = im.getpixel((5, 5))

        def is_bg(px: Tuple[int, int, int]) -> bool:
            return abs(px[0] - bg[0]) + abs(px[1] - bg[1]) + abs(px[2] - bg[2]) < 24

        def find_segments(indices: list[int]) -> list[Tuple[int, int]]:
            if not indices:
                return []
            segs: list[Tuple[int, int]] = []
            s = p = indices[0]
            for v in indices[1:]:
                if v > p + 8:
                    segs.append((s, p))
                    s = v
                p = v
            segs.append((s, p))
            return [seg for seg in segs if seg[1] - seg[0] > 100]

        col_spans = find_segments([x for x in range(W) if not is_bg(im.getpixel((x, H // 4)))])
        row_spans = find_segments([y for y in range(H) if not is_bg(im.getpixel((W // 10, y)))])
        if len(col_spans) != 5:
            col_spans = [(int(c * W / 5), int((c + 1) * W / 5)) for c in range(5)]
        if len(row_spans) != 2:
            row_spans = [(int(r * H / 2), int((r + 1) * H / 2)) for r in range(2)]

        names = [
            "teacher_normal", "teacher_hurt", "teacher_rage", "boss_snack_mom", "boss_blame_dad",
            "boss_group_mom", "boss_complaint_dad", "boss_form_director", "boss_dean", "boss_principal",
        ]
        for idx, name in enumerate(names):
            r, c = divmod(idx, 5)
            x0, x1 = col_spans[c]
            y0, y1 = row_spans[r]
            inset = 12
            cell = im.crop((x0 + inset, y0 + inset, x1 - inset, y1 - inset))
            # Center-crop slightly vertically biased toward top (keep faces framed nicely)
            side = min(cell.width, cell.height)
            cx0 = (cell.width - side) // 2
            cy0 = max(0, (cell.height - side) // 4)
            sq = cell.crop((cx0, cy0, cx0 + side, cy0 + side)).resize((240, 240), Image.Resampling.LANCZOS)
            dst = OUT / "portraits" / f"{name}.png"
            sq.save(dst, "PNG", optimize=True)
            print(f"[OK] portrait {dst.relative_to(ROOT)} ({dst.stat().st_size // 1024} KB)")

    # 7. Props & Weapons (3 rows x 4 cols + weapons)
    props_raw = find_raw("props_sheet")
    if props_raw:
        grid = extract_grid_cells(Image.open(props_raw), 3, 4)
        prop_names = [
            ("trash_bin_intact", (96, 96), "bottom"),
            ("trash_bin_stuffed", (96, 112), "bottom"),
            ("water_cooler_intact", (96, 112), "bottom"),
            ("water_cooler_broken", (96, 96), "bottom"),
            ("supply_box_intact", (96, 96), "bottom"),
            ("supply_box_broken", (96, 80), "bottom"),
            ("pickup_thermos", (64, 64), "center"),
            ("pickup_coffee", (64, 64), "center"),
            ("pickup_chalk", (64, 64), "center"),
            ("weapon_snack", (64, 64), "center"),
            ("weapon_exam", (64, 64), "center"),
            ("weapon_tape", (64, 64), "center"),
        ]
        flat = [cell for row in grid for cell in row]
        for cell, (name, sz, align) in zip(flat, prop_names):
            packed = pack_strip([cell], sz, align=align, pad_margin=4, uniform_scale=False)
            save_strip(packed, f"props/{name}.png")

    weapons_raw = find_raw("weapons_sheet")
    if weapons_raw:
        grid = extract_grid_cells(Image.open(weapons_raw), 1, 5)
        for cell, name in zip(grid[0], ["weapon_fists", "weapon_snack", "weapon_exam", "weapon_tape", "weapon_pointer"]):
            packed = pack_strip([cell], (72, 72), align="center", pad_margin=4, uniform_scale=False)
            save_strip(packed, f"props/{name}.png")

    # 8. Hit FX strips (4 rows x 4 cols)
    fx_raw = find_raw("fx_sheet")
    if fx_raw:
        grid = extract_grid_cells(Image.open(fx_raw), 4, 4)
        fx_specs = [
            ("hit_spark", (96, 96)),
            ("heavy_impact", (128, 128)),
            ("ko_explosion", (128, 128)),
            ("dust_puff", (64, 64)),
        ]
        for r, (name, sz) in enumerate(fx_specs):
            save_strip(pack_strip(grid[r], sz, align="center", pad_margin=4, uniform_scale=False), f"fx/{name}.png")

    # 9. Generate QA overview contact sheet of all sprite strips
    build_qa_sheet()


def build_qa_sheet() -> None:
    strips = sorted((OUT / "sprites").glob("*.png")) + sorted((OUT / "fx").glob("*.png"))
    if not strips:
        return
    imgs = [(p.stem, Image.open(p).convert("RGBA")) for p in strips]
    width = max(im.width for _, im in imgs) + 200
    height = sum(im.height + 16 for _, im in imgs) + 24
    sheet = Image.new("RGBA", (width, height), (28, 22, 36, 255))
    draw = ImageDraw.Draw(sheet)
    y = 12
    for name, im in imgs:
        draw.text((10, y + 8), name, fill=(255, 224, 102, 255))
        draw.rectangle((180, y, 180 + im.width, y + im.height), outline=(90, 75, 110, 255))
        sheet.alpha_composite(im, (180, y))
        y += im.height + 16
    qa_path = RAW / "qa_sprites_preview.png"
    sheet.save(qa_path)
    print(f"[QA] saved {qa_path}")


if __name__ == "__main__":
    process_all()
