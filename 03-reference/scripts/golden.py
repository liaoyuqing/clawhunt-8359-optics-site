#!/usr/bin/env python3
"""霁川薄膜光学 · 独立 golden 复算脚本（纯 Python，不引用 TypeScript 引擎）。

算法：空气入射的多层相干介质膜，逐波长求解特征矩阵；s/p 偏振分别计算，
非偏振透过率取两者平均；所有材料无损（k=0），故 T = 1 - |r|²。
输入：02-inputs/data/materials.json、film-systems.json、golden-queries.json
输出：04-rubric/golden/golden.json

用法：python 03-reference/scripts/golden.py
"""
from __future__ import annotations
import cmath
import json
import math
import os
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
DATA = os.path.join(REPO, "02-inputs", "data")
OUT = os.path.join(REPO, "04-rubric", "golden", "golden.json")

GRID = [300.0 + 5.0 * i for i in range(181)]
ANGLES = [0, 15, 30, 45, 60]
CHECK_WL = [320, 420, 532, 633, 780, 905, 1064, 1150]
CHECK_ANGLES = [0, 30, 60]
SAMPLE_WL = [350, 550, 850, 1100]


def load():
    with open(os.path.join(DATA, "materials.json"), encoding="utf-8") as f:
        materials = json.load(f)
    with open(os.path.join(DATA, "film-systems.json"), encoding="utf-8") as f:
        films = json.load(f)
    with open(os.path.join(DATA, "golden-queries.json"), encoding="utf-8") as f:
        queries = json.load(f)
    return materials, films, queries


def index_of(materials, mid, wl):
    m = materials["materials"][mid]
    return m["A"] + m["B"] / (wl ** 2) + m["C"] / (wl ** 4)


def transmittance_pol(shield, materials, substrate, wl, theta_deg, pol):
    theta0 = math.radians(theta_deg)
    n0 = 1.0
    sin0 = math.sin(theta0)
    ns = index_of(materials, substrate, wl)
    cos_s = math.sqrt(max(0.0, 1.0 - (sin0 / ns) ** 2))
    if pol == "s":
        eta0 = n0 * math.cos(theta0)
        eta_s = ns * cos_s
    else:
        eta0 = n0 / math.cos(theta0)
        eta_s = ns / cos_s
    m00 = m01 = m10 = m11 = None
    m00, m01, m10, m11 = 1 + 0j, 0j, 0j, 1 + 0j
    for layer in shield["layers"]:
        mid = layer["material"]
        d = layer["thicknessNm"]
        n = index_of(materials, mid, wl)
        cos_j = math.sqrt(max(0.0, 1.0 - (sin0 / n) ** 2))
        eta = n * cos_j if pol == "s" else n / cos_j
        delta = 2.0 * math.pi * n * d * cos_j / wl
        c = cmath.cos(delta)
        s = cmath.sin(delta)
        a00, a01 = c, 1j * s / eta
        a10, a11 = 1j * eta * s, c
        n00 = m00 * a00 + m01 * a10
        n01 = m00 * a01 + m01 * a11
        n10 = m10 * a00 + m11 * a10
        n11 = m10 * a01 + m11 * a11
        m00, m01, m10, m11 = n00, n01, n10, n11
    b = m00 + m01 * eta_s
    c = m10 + m11 * eta_s
    r = (eta0 * b - c) / (eta0 * b + c)
    return 1.0 - abs(r) ** 2


def tnp(materials, shield, wl, theta_deg):
    return 0.5 * (transmittance_pol(shield, materials, shield["substrate"], wl, theta_deg, "s")
                  + transmittance_pol(shield, materials, shield["substrate"], wl, theta_deg, "p"))


def band_range(film):
    band = film["band"]
    ranges = {"uv": [300, 400], "vis": [400, 700], "nir": [700, 1200], "vis-nir": [400, 1100]}
    if band == "laser":
        lam0 = film["designWavelengthNm"]
        lo = math.floor((lam0 - 15) / 5.0) * 5.0
        hi = math.ceil((lam0 + 15) / 5.0) * 5.0
        return [lo, hi]
    return ranges[band]


def handcalc(materials):
    bk7 = index_of(materials, "bk7", 550.0)
    mgf2 = index_of(materials, "mgf2", 550.0)
    samples = []

    # 样例 A：裸 BK7 基底，550 nm，0°，单界面
    r_a = ((1.0 - bk7) / (1.0 + bk7)) ** 2
    samples.append({
        "id": "H1", "title": "裸 BK7 基底 / 550 nm / 0°",
        "inputs": {"wavelengthNm": 550, "angleDeg": 0, "n_air": 1.0, "n_bk7": round(bk7, 6)},
        "steps": ["R = ((n0 - n_s) / (n0 + n_s))²", "T = 1 - R"],
        "values": {"R": round(r_a, 6), "T": round(1.0 - r_a, 6)},
        "T_percent": round((1.0 - r_a) * 100, 4),
    })

    # 样例 B：单层 MgF2（99.6 nm）/ BK7，550 nm，0°
    d = 99.6
    r_b = ((bk7 - mgf2 ** 2) / (bk7 + mgf2 ** 2)) ** 2
    samples.append({
        "id": "H2", "title": "单层 MgF₂ 99.6 nm / BK7 / 550 nm / 0°",
        "inputs": {"wavelengthNm": 550, "angleDeg": 0, "n_mgf2": round(mgf2, 6), "n_bk7": round(bk7, 6), "thicknessNm": d},
        "steps": ["四分之一波长条件 δ = 2π n₁ d / λ = π/2（d 取 99.6 nm 舍入）",
                  "R = ((n_s - n₁²) / (n_s + n₁²))²", "T = 1 - R"],
        "values": {"delta_rad": round(2 * math.pi * mgf2 * d / 550.0, 6), "R": round(r_b, 6), "T": round(1.0 - r_b, 6)},
        "T_percent": round((1.0 - r_b) * 100, 4),
    })

    # 样例 C：同一样例在 30° 入射，特征矩阵法 s/p 分别计算
    theta0 = math.radians(30.0)
    sin0 = math.sin(theta0)
    n0 = 1.0
    sin1 = sin0 / mgf2
    cos1 = math.sqrt(1.0 - sin1 ** 2)
    sin_s = sin0 / bk7
    cos_s = math.sqrt(1.0 - sin_s ** 2)
    delta = 2.0 * math.pi * mgf2 * d * cos1 / 550.0
    out = {}
    for pol in ("s", "p"):
        if pol == "s":
            eta0, eta1, etas = n0 * math.cos(theta0), mgf2 * cos1, bk7 * cos_s
        else:
            eta0, eta1, etas = n0 / math.cos(theta0), mgf2 / cos1, bk7 / cos_s
        c = cmath.cos(delta)
        s = cmath.sin(delta)
        b = c + 1j * s * etas / eta1
        cval = 1j * eta1 * s + c * etas
        r = (eta0 * b - cval) / (eta0 * b + cval)
        out[pol] = {"eta0": round(eta0, 6), "eta1": round(eta1, 6), "etas": round(etas, 6),
                    "R": round(abs(r) ** 2, 6), "T": round(1.0 - abs(r) ** 2, 6)}
    samples.append({
        "id": "H3", "title": "单层 MgF₂ 99.6 nm / BK7 / 550 nm / 30°（s、p 平均）",
        "inputs": {"wavelengthNm": 550, "angleDeg": 30, "thicknessNm": d},
        "steps": ["θ₁ = asin(sin30° / n₁)，θ_s = asin(sin30° / n_s)",
                  "s: η = n cosθ；p: η = n / cosθ；δ = 2π n₁ d cosθ₁ / λ",
                  "B = cosδ + i sinδ·η_s/η₁；C = i η₁ sinδ + cosδ·η_s；T = 1 - |(η₀B - C)/(η₀B + C)|²",
                  "T_np = (T_s + T_p) / 2"],
        "values": {"theta1_deg": round(math.degrees(math.asin(sin1)), 4),
                   "theta_s_deg": round(math.degrees(math.asin(sin_s)), 4),
                   "delta_rad": round(delta, 6),
                   "cos_theta1": round(cos1, 6), "cos_theta_s": round(cos_s, 6),
                   "s": out["s"], "p": out["p"],
                   "T_np": round((out["s"]["T"] + out["p"]["T"]) / 2.0, 6)},
        "T_percent": round((out["s"]["T"] + out["p"]["T"]) / 2.0 * 100, 4),
    })
    return samples


def main():
    materials, films, queries = load()
    systems = {}
    checkpoints = []
    for film in films["systems"]:
        slug = film["slug"]
        curves = {}
        for ang in ANGLES:
            curves[str(ang)] = [round(tnp(materials, film, wl, ang), 6) for wl in GRID]
        lo, hi = band_range(film)
        band_wl = [w for w in GRID if lo - 1e-9 <= w <= hi + 1e-9]
        tavg = {}
        for ang in ANGLES:
            vals = [tnp(materials, film, w, ang) for w in band_wl]
            tavg[str(ang)] = round(sum(vals) / len(vals), 6)
        t0 = [tnp(materials, film, w, 0) for w in band_wl]
        systems[slug] = {
            "order": film["order"],
            "bandRangeNm": [lo, hi],
            "bandPoints": len(band_wl),
            "tavg": tavg,
            "peak": round(max(curves["0"]), 6),
            "bandMin": round(min(t0), 6),
            "bandMax": round(max(t0), 6),
            "curves": curves,
        }
        for ang in CHECK_ANGLES:
            for wl in CHECK_WL:
                checkpoints.append({
                    "slug": slug, "wavelengthNm": wl, "angleDeg": ang,
                    "transmittance": round(tnp(materials, film, float(wl), ang), 6),
                })

    order = [f["slug"] for f in films["systems"]]
    by_slug = {f["slug"]: f for f in films["systems"]}
    out_queries = []
    for q in queries["queries"]:
        matched = [s for s in order
                   if (q["substrate"] == "all" or by_slug[s]["substrate"] == q["substrate"])
                   and (q["band"] == "all" or by_slug[s]["band"] == q["band"])]
        compared = []
        for s in q["compare"]:
            if s not in by_slug:
                continue
            film = by_slug[s]
            lo, hi = band_range(film)
            band_wl = [w for w in GRID if lo - 1e-9 <= w <= hi + 1e-9]
            vals = [tnp(materials, film, w, q["angle"]) for w in band_wl]
            samples = [{"wavelengthNm": w, "transmittance": round(tnp(materials, film, float(w), q["angle"]), 6)} for w in SAMPLE_WL]
            compared.append({"slug": s, "tavg": round(sum(vals) / len(vals), 6), "samples": samples})
        out_queries.append({
            "id": q["id"], "substrate": q["substrate"], "band": q["band"], "angle": q["angle"],
            "compare": q["compare"], "matchedSlugs": matched, "matchedCount": len(matched),
            "compared": compared,
        })

    golden = {
        "meta": {
            "schema": "jichuan-golden-v1",
            "generatedBy": "03-reference/scripts/golden.py",
            "algorithm": "characteristic matrix, s/p average, lossless T = 1 - |r|^2",
            "grid": {"start": 300, "end": 1200, "step": 5, "points": len(GRID)},
            "angles": ANGLES,
            "checkpointWavelengths": CHECK_WL,
            "checkpointAngles": CHECK_ANGLES,
            "sampleWavelengths": SAMPLE_WL,
            "rounding": "6 decimal places on T (not percent)",
            "note": "golden 与 TypeScript 引擎相互独立实现；误差以百分点计 = |T_ts - T_py| * 100",
        },
        "handcalc": handcalc(materials),
        "systems": systems,
        "checkpoints": checkpoints,
        "queries": out_queries,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(golden, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("golden written:", os.path.relpath(OUT, REPO))
    print("systems:", len(systems), "checkpoints:", len(checkpoints), "queries:", len(out_queries))
    for h in golden["handcalc"]:
        print(" ", h["id"], h["title"], "T% =", h["T_percent"])
    print("queries matched:", [q["matchedCount"] for q in out_queries])


if __name__ == "__main__":
    main()
