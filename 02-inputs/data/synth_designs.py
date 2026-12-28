#!/usr/bin/env python3
"""霁川薄膜光学 · 教学合成膜系生成脚本（固定种子，可复跑）。

口径：
- 材料折射率用 Cauchy 模型 n(λ) = A + B/λ² + C/λ⁴，λ 单位 nm；全部材料 k=0（无损介质）。
- 膜系为空气入射的多层相干膜堆，基底半无限；逐波长用特征矩阵法，s/p 偏振分别计算，
  非偏振透过率 T = (T_s + T_p) / 2；无损条件下 T = 1 - R。
- 厚度用固定种子的 (1+1) 进化策略优化，初始值取设计波长的四分之一波长光学厚度。
- 所有数据为教学合成，不是任何厂商的实测数据。

用法：python synth_designs.py  →  写 film-systems.json 与 design-report.json
需要：numpy
"""
from __future__ import annotations
import json
import math
import os
import sys
import numpy as np

SEED = 20261229
HERE = os.path.dirname(os.path.abspath(__file__))

AIR = {"name": "空气", "role": "ambient", "A": 1.0, "B": 0.0, "C": 0.0, "note": "入射介质与出射介质均为空气"}

MATERIALS = {
    "bk7": {"name": "BK7 硼硅光学玻璃", "formula": "B₂O₃–SiO₂", "role": "substrate", "A": 1.5030, "B": 4090.0, "C": 0.0,
            "note": "教学用近似色散，n(550 nm)≈1.5165"},
    "fused-silica": {"name": "熔融石英", "formula": "SiO₂", "role": "substrate", "A": 1.4450, "B": 4400.0, "C": 0.0,
                     "note": "教学用近似色散，n(550 nm)≈1.4595"},
    "sapphire": {"name": "蓝宝石（o 光）", "formula": "Al₂O₃", "role": "substrate", "A": 1.7600, "B": 3260.0, "C": 0.0,
                 "note": "教学用近似色散，n(550 nm)≈1.7708；仅取寻常光"},
    "mgf2": {"name": "氟化镁 MgF₂", "formula": "MgF₂", "role": "film", "A": 1.3690, "B": 3300.0, "C": 0.0,
             "note": "低折射率层，教学用近似色散"},
    "sio2": {"name": "二氧化硅 SiO₂", "formula": "SiO₂", "role": "film", "A": 1.4450, "B": 4400.0, "C": 0.0,
             "note": "低折射率层，教学用近似色散"},
    "al2o3": {"name": "氧化铝 Al₂O₃", "formula": "Al₂O₃", "role": "film", "A": 1.6050, "B": 7500.0, "C": 0.0,
              "note": "中折射率层，教学用近似色散"},
    "hfo2": {"name": "氧化铪 HfO₂", "formula": "HfO₂", "role": "film", "A": 1.9550, "B": 13500.0, "C": 0.0,
             "note": "高折射率层，教学用近似色散"},
    "zro2": {"name": "氧化锆 ZrO₂", "formula": "ZrO₂", "role": "film", "A": 2.0050, "B": 13500.0, "C": 0.0,
             "note": "高折射率层，教学用近似色散"},
    "ta2o5": {"name": "五氧化二钽 Ta₂O₅", "formula": "Ta₂O₅", "role": "film", "A": 2.0500, "B": 15000.0, "C": 0.0,
              "note": "高折射率层，教学用近似色散"},
}

BANDS = {
    "uv": {"label": "紫外 UV", "range": [300, 400]},
    "vis": {"label": "可见光 VIS", "range": [400, 700]},
    "nir": {"label": "近红外 NIR", "range": [700, 1200]},
    "vis-nir": {"label": "可见–近红外 VIS–NIR", "range": [400, 1100]},
    "laser": {"label": "激光线 Laser", "range": None},
}


def n_of(material: str, wl: np.ndarray) -> np.ndarray:
    m = MATERIALS[material]
    return m["A"] + m["B"] / (wl ** 2) + m["C"] / (wl ** 4)


def transmittance(layer_ids, thickness, substrate, wl, theta_deg, pol):
    """特征矩阵法透过率；wl 为 nm 数组，返回同形数组。"""
    theta0 = math.radians(theta_deg)
    n0 = 1.0
    sin0 = math.sin(theta0)
    ns = n_of(substrate, wl)
    cos_s = np.sqrt(np.maximum(1.0 - (sin0 / ns) ** 2, 0.0))
    if pol == "s":
        eta0 = n0 * math.cos(theta0)
        eta_s = ns * cos_s
    else:
        eta0 = n0 / math.cos(theta0)
        eta_s = ns / cos_s
    m00 = np.ones_like(wl, dtype=complex)
    m01 = np.zeros_like(wl, dtype=complex)
    m10 = np.zeros_like(wl, dtype=complex)
    m11 = np.ones_like(wl, dtype=complex)
    for mid, d in zip(layer_ids, thickness):
        n = n_of(mid, wl)
        cos_j = np.sqrt(np.maximum(1.0 - (sin0 / n) ** 2, 0.0))
        eta = n * cos_j if pol == "s" else n / cos_j
        delta = 2.0 * math.pi * n * d * cos_j / wl
        c = np.cos(delta)
        s = np.sin(delta)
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
    return 1.0 - np.abs(r) ** 2


def tnp(layer_ids, thickness, substrate, wl, theta_deg):
    return 0.5 * (transmittance(layer_ids, thickness, substrate, wl, theta_deg, "s")
                  + transmittance(layer_ids, thickness, substrate, wl, theta_deg, "p"))


def qwot(material: str, wavelength: float, factor: float = 1.0) -> float:
    return factor * wavelength / (4.0 * float(n_of(material, np.array([wavelength]))[0]))


# 每个膜系：名称、波段、基底、设计波长、层序（空气侧→基底侧）、优化目标。
# target 字段说明：kind = ar（带内高透）、hr（带内高反）、sp（短波通）、lp（长波通）、bp（带通）。
SYSTEMS = [
    {"order": 1, "slug": "bbar-vis", "name": "宽谱增透 BBAR-VIS", "family": "增透膜", "band": "vis", "substrate": "bk7",
     "designWavelengthNm": 550, "layers": ["mgf2", "sio2", "al2o3", "hfo2", "zro2", "ta2o5"],
     "target": {"kind": "ar", "band": [400, 700], "angles": [0, 20]},
     "summary": "400–700 nm 可见光宽带增透，六层梯度折射率结构，面向机器视觉镜头与显示前光。",
     "description": "以 MgF₂ 为空气侧首层，逐层抬升折射率并以 Ta₂O₅ 与基底衔接，压低可见光区的剩余反射。适合对眩光与鬼影敏感的成像镜头、显示面板前光与工业相机窗口。",
     "applications": ["机器视觉镜头", "显示前光", "工业相机窗口"], "tags": ["低反射", "可见光", "六层"]},
    {"order": 2, "slug": "bbar-nir", "name": "宽谱增透 BBAR-NIR", "family": "增透膜", "band": "nir", "substrate": "bk7",
     "designWavelengthNm": 925, "layers": ["mgf2", "sio2", "al2o3", "hfo2", "zro2", "ta2o5"],
     "target": {"kind": "ar", "band": [750, 1100], "angles": [0, 20]},
     "summary": "750–1100 nm 近红外宽带增透，服务激光雷达接收窗与近红外成像。",
     "description": "针对 940 nm 与 1064 nm 附近传感窗口延展的通带设计，六层梯度折射率叠层在近红外区保持低反射，并维持较宽的工艺容差。",
     "applications": ["激光雷达窗口", "近红外相机", "传感保护片"], "tags": ["低反射", "近红外", "六层"]},
    {"order": 3, "slug": "bbar-uv", "name": "紫外增透 BBAR-UV", "family": "增透膜", "band": "uv", "substrate": "fused-silica",
     "designWavelengthNm": 375, "layers": ["mgf2", "al2o3", "hfo2", "al2o3", "hfo2"],
     "target": {"kind": "ar", "band": [300, 450], "angles": [0, 15]},
     "summary": "300–450 nm 紫外–近紫外增透，五层无吸收氧化物组合，面向荧光检测与紫外固化。",
     "description": "避开在 350 nm 以下有明显吸收的 TiO₂ 等材料，选用 MgF₂、Al₂O₃ 与 HfO₂ 组成五层结构，兼顾紫外透过与附着力。",
     "applications": ["荧光检测光路", "紫外固化", "光谱仪窗口"], "tags": ["低反射", "紫外", "五层"]},
    {"order": 4, "slug": "dual-band-ar", "name": "双波段增透 Dual-Band AR", "family": "增透膜", "band": "vis-nir", "substrate": "bk7",
     "designWavelengthNm": 650, "layers": ["mgf2", "sio2", "al2o3", "hfo2", "zro2", "ta2o5", "hfo2", "ta2o5"],
     "target": {"kind": "ar", "band": [400, 680, 760, 1100], "angles": [0, 25]},
     "summary": "可见光与近红外双通带增透，中间保留 680–760 nm 过渡带，服务多光谱成像。",
     "description": "八层结构在两个通带内分别压低反射，中间过渡带不设硬性指标；适合可见光与近红外共光路的双目/多光谱相机窗口。",
     "applications": ["多光谱成像", "共光路相机", "农业遥感"], "tags": ["双通带", "可见光", "近红外"]},
    {"order": 5, "slug": "hrf-532", "name": "532 nm 高反膜 HRF-532", "family": "高反膜", "band": "laser", "substrate": "bk7",
     "designWavelengthNm": 532, "layers": ["ta2o5", "sio2"] * 9 + ["ta2o5"],
     "target": {"kind": "hr", "band": [515, 550], "angles": [0]},
     "summary": "532 nm 绿光激光高反，19 层 Ta₂O₅/SiO₂ 四分之一波长膜堆，0° 入射。",
     "description": "以 532 nm 为中心的四分之一波长高反堆，交替的 Ta₂O₅ 与 SiO₂ 提供足够折射率对比，适用于绿光激光折叠镜与合束镜。",
     "applications": ["绿光激光折叠镜", "合束镜", "激光加工头"], "tags": ["高反射", "532 nm", "19 层"]},
    {"order": 6, "slug": "hrf-1064", "name": "1064 nm 高反膜 HRF-1064", "family": "高反膜", "band": "laser", "substrate": "fused-silica",
     "designWavelengthNm": 1064, "layers": ["ta2o5", "sio2"] * 9 + ["ta2o5"],
     "target": {"kind": "hr", "band": [1035, 1095], "angles": [0]},
     "summary": "1064 nm 近红外激光高反，熔融石英基底，面向光纤激光器与激光雷达发射端。",
     "description": "19 层 Ta₂O₅/SiO₂ 膜堆在 1035–1095 nm 形成高反带，熔融石英基底兼顾热稳定性与低吸收。",
     "applications": ["光纤激光器", "激光雷达发射端", "激光打标"], "tags": ["高反射", "1064 nm", "19 层"]},
    {"order": 7, "slug": "shortpass-500", "name": "短波通滤光片 SP-500", "family": "截止滤光片", "band": "vis", "substrate": "fused-silica",
     "designWavelengthNm": 500, "initWavelengthNm": 650, "layers": ["mgf2"] + ["ta2o5", "mgf2"] * 9 + ["ta2o5", "mgf2"],
     "target": {"kind": "sp", "pass": [330, 450], "stop": [570, 730], "angles": [0]},
     "summary": "500 nm 截止短波通，透过蓝绿可见光并阻断 570 nm 以上红光与近红外。",
     "description": "以 MgF₂ 与 Ta₂O₅ 半波–整波交替的 21 层结构形成短波通边缘，在 570–730 nm 形成阻带，适用于荧光激发/发射分离与色彩测量。",
     "applications": ["荧光分离滤光", "色彩测量", "机器视觉光源"], "tags": ["短波通", "截止 500 nm", "21 层"]},
    {"order": 8, "slug": "longpass-650", "name": "长波通滤光片 LP-650", "family": "截止滤光片", "band": "vis-nir", "substrate": "bk7",
     "designWavelengthNm": 650, "initWavelengthNm": 520, "layers": ["ta2o5"] + ["mgf2", "ta2o5"] * 9 + ["mgf2", "ta2o5"],
     "target": {"kind": "lp", "pass": [720, 1050], "stop": [455, 585], "angles": [0]},
     "summary": "650 nm 截止长波通，阻断可见光并透过 720 nm 以上近红外。",
     "description": "以 MgF₂ 与 Ta₂O₅ 交替的 21 层半波结构堆叠形成长波通边缘，阻带覆盖 455–585 nm，适用于近红外成像与拉曼光谱的激发光隔离。",
     "applications": ["近红外成像", "拉曼光谱隔离", "夜视补光"], "tags": ["长波通", "截止 650 nm", "21 层"]},
    {"order": 9, "slug": "bandpass-850", "name": "窄带滤光片 BP-850", "family": "带通滤光片", "band": "nir", "substrate": "bk7",
     "designWavelengthNm": 850, "layers": ["ta2o5", "sio2"] * 4 + ["ta2o5", "sio2", "ta2o5"] + ["sio2", "ta2o5"] * 4,
     "target": {"kind": "bp", "peak": 850, "side": [[760, 820], [880, 940]], "angles": [0]},
     "summary": "850 nm 窄带滤光，法布里–珀罗腔结构，面向 850 nm 红外补光与生物识别。",
     "description": "以 2L 间隔层构成法布里–珀罗谐振腔，两侧各四对 Ta₂O₅/SiO₂ 高反层作为反射镜，在 850 nm 形成窄带峰并抑制旁带。",
     "applications": ["850 nm 补光成像", "生物识别", "光通信滤波"], "tags": ["带通", "850 nm", "19 层"]},
    {"order": 10, "slug": "bbar-sapphire", "name": "蓝宝石增透 BBAR-Sapphire", "family": "增透膜", "band": "vis", "substrate": "sapphire",
     "designWavelengthNm": 550, "layers": ["mgf2", "sio2", "al2o3", "hfo2", "zro2", "ta2o5"],
     "target": {"kind": "ar", "band": [400, 700], "angles": [0, 20]},
     "summary": "蓝宝石基底可见光增透，服务高耐磨窗口与严苛环境传感器。",
     "description": "针对蓝宝石较高折射率（约 1.77）重新优化六层梯度结构，在保持蓝宝石高硬度优势的同时降低可见光反射。",
     "applications": ["高耐磨窗口", "严苛环境传感器", "腕表玻璃"], "tags": ["低反射", "蓝宝石", "六层"]},
    {"order": 11, "slug": "uv-bandpass-340", "name": "紫外窄带滤光片 BP-340", "family": "带通滤光片", "band": "uv", "substrate": "sapphire",
     "designWavelengthNm": 340, "layers": ["hfo2", "mgf2"] * 4 + ["hfo2", "mgf2", "hfo2"] + ["mgf2", "hfo2"] * 4,
     "target": {"kind": "bp", "peak": 340, "side": [[300, 320], [360, 400]], "angles": [0]},
     "summary": "340 nm 紫外窄带滤光，蓝宝石基底，面向紫外荧光与水质传感。",
     "description": "HfO₂/MgF₂ 法布里–珀罗腔窄带设计，避开短波吸收材料；蓝宝石基底在紫外区保持高透过，适用于紫外荧光检测与水质在线传感。",
     "applications": ["紫外荧光检测", "水质传感", "紫外固化监测"], "tags": ["带通", "340 nm", "19 层"]},
    {"order": 12, "slug": "bbar-nir-sapphire", "name": "蓝宝石近红外增透 BBAR-NIR-Sapphire", "family": "增透膜", "band": "nir", "substrate": "sapphire",
     "designWavelengthNm": 925, "layers": ["mgf2", "sio2", "al2o3", "hfo2", "zro2", "ta2o5"],
     "target": {"kind": "ar", "band": [750, 1100], "angles": [0, 20]},
     "summary": "蓝宝石基底 750–1100 nm 近红外增透，面向户外传感与激光窗口。",
     "description": "针对蓝宝石基底重新优化的近红外六层增透，兼顾 940 nm 与 1064 nm 窗口，适合户外激光雷达与高温传感窗口。",
     "applications": ["户外激光雷达", "红外窗口", "激光测距"], "tags": ["低反射", "蓝宝石", "近红外"]},
]

# 校验层序与目标中的引用
for s in SYSTEMS:
    for m in s["layers"]:
        assert m in MATERIALS and MATERIALS[m]["role"] == "film", (s["slug"], m)
    assert s["substrate"] in MATERIALS and MATERIALS[s["substrate"]]["role"] == "substrate"


def band_wavelengths(spec, offset=0.0):
    if spec["kind"] == "ar":
        b = spec["band"]
        if len(b) == 2:
            return np.arange(b[0], b[1] + 1e-9, 5.0)
        return np.concatenate([np.arange(b[0], b[1] + 1e-9, 5.0), np.arange(b[2], b[3] + 1e-9, 5.0)])
    if spec["kind"] in ("hr", "bp"):
        b = spec["band"] if spec["kind"] == "hr" else [spec["peak"] - 0, spec["peak"] + 0]
        if spec["kind"] == "bp":
            return np.array([float(spec["peak"])])
        return np.arange(b[0], b[1] + 1e-9, 2.5)
    if spec["kind"] in ("sp", "lp"):
        return None
    raise ValueError(spec)


def objective(_unused, s):
    """返回越大越好的标量；s["_th"] 为当前厚度。"""
    spec = s
    kind = spec["target"]["kind"]
    sub = s["substrate"]
    ids = s["layers"]
    th = s["_th"]
    if kind == "ar":
        wl = band_wavelengths(spec["target"])
        vals = [np.mean(tnp(ids, th, sub, wl, a)) for a in spec["target"]["angles"]]
        return float(np.mean(vals))
    if kind == "hr":
        wl = band_wavelengths(spec["target"])
        return float(-np.mean(tnp(ids, th, sub, wl, spec["target"]["angles"][0])))
    if kind in ("sp", "lp"):
        wp = np.arange(spec["target"]["pass"][0], spec["target"]["pass"][1] + 1e-9, 5.0)
        ws = np.arange(spec["target"]["stop"][0], spec["target"]["stop"][1] + 1e-9, 5.0)
        a = spec["target"]["angles"][0]
        tp = tnp(ids, th, sub, wp, a)
        ts = tnp(ids, th, sub, ws, a)
        # 通带高透、阻带低透；对阻带均值与最差点同时加惩罚
        return float(np.mean(tp) - 4.0 * np.mean(ts) - 1.0 * np.max(ts) - 0.5 * np.mean((tp < 0.9).astype(float)))
    if kind == "bp":
        pk = np.array([float(spec["target"]["peak"])])
        a = spec["target"]["angles"][0]
        sides = [np.arange(r[0], r[1] + 1e-9, 5.0) for r in spec["target"]["side"]]
        tside = [np.mean(tnp(ids, th, sub, w, a)) for w in sides]
        return float(tnp(ids, th, sub, pk, a)[0] - 0.65 * float(np.mean(tside)))
    raise ValueError(kind)


def optimize(s):
    rng = np.random.default_rng(SEED + s["order"] * 101)
    layers = s["layers"]
    lam0 = s["initWavelengthNm"] if "initWavelengthNm" in s else s["designWavelengthNm"]
    kind = s["target"]["kind"]
    init = []
    for mid in layers:
        factor = 1.0
        if kind in ("sp",):
            factor = 0.5 if mid == layers[0] or mid == layers[-1] else 1.0
        if kind in ("lp",):
            factor = 0.5 if mid == layers[0] or mid == layers[-1] else 1.0
        if kind == "bp":
            # 中间 2L 间隔层：索引 9（两侧各 4 对 + 1 个 H）
            factor = 1.0
        init.append(qwot(mid, lam0, factor))
    init = np.array(init, dtype=float)
    if kind == "bp":
        mid_idx = len(layers) // 2
        init[mid_idx] = qwot(layers[mid_idx], lam0, 2.0)
    best = -1e9
    best_x = init.copy()
    n_restarts = 4 if kind == "ar" else 2
    n_iter = 1200
    for restart in range(n_restarts):
        if restart == 0:
            x = init.copy()
        else:
            x = init * np.exp(rng.normal(0.0, 0.22, len(init)))
            x = np.clip(x, 8.0, 900.0)
        s["_th"] = x
        cur = objective(None, s)
        sigma = 0.10
        for it in range(n_iter):
            trial = x.copy()
            mask = rng.random(len(trial)) < 0.6
            if not mask.any():
                mask[rng.integers(0, len(trial))] = True
            trial[mask] *= 1.0 + rng.normal(0.0, sigma, mask.sum())
            trial = np.clip(trial, 8.0, 900.0)
            s["_th"] = trial
            val = objective(None, s)
            if val > cur:
                cur = val
                x = trial
            if it % 150 == 149:
                sigma = max(sigma * 0.75, 0.012)
        if cur > best:
            best = cur
            best_x = x
    s["_th"] = best_x
    return np.round(best_x, 1), best


def final_metrics(s):
    sub, ids, th = s["substrate"], s["layers"], list(s["_th"])
    out = {"tavg": {}, "peak": None}
    grids = {}
    for ang in [0, 15, 30, 45, 60]:
        wl = np.arange(300.0, 1200.0 + 1e-9, 5.0)
        T = tnp(ids, th, sub, wl, ang)
        out.setdefault("curves", {})[str(ang)] = [round(float(x), 6) for x in T]
        lams = band_range(s)
        m = np.isin(np.round(wl, 3), np.round(lams, 3))
        out["tavg"][str(ang)] = round(float(np.mean(T[m])), 6)
    wl = np.arange(300.0, 1200.0 + 1e-9, 5.0)
    T0 = tnp(ids, th, sub, wl, 0)
    out["peak"] = round(float(np.max(T0)), 6)
    lams = band_range(s)
    m = np.isin(np.round(wl, 3), np.round(lams, 3))
    out["bandMin"] = round(float(np.min(T0[m])), 6)
    out["bandMax"] = round(float(np.max(T0[m])), 6)
    return out


def band_range(s):
    r = BANDS[s["band"]]["range"]
    if r is None:
        # 激光线按设计波长 ±15 nm 取整到 5 nm 网格（保持全局 5 nm 采样一致）
        lo = math.floor((s["designWavelengthNm"] - 15) / 5.0) * 5.0
        hi = math.ceil((s["designWavelengthNm"] + 15) / 5.0) * 5.0
        return np.arange(lo, hi + 1e-9, 5.0)
    return np.arange(r[0], r[1] + 1e-9, 5.0)


def materials_payload():
    return {
        "meta": {
            "schema": "jichuan-materials-v1",
            "generatedBy": "02-inputs/data/synth_designs.py",
            "synthetic": True,
            "wavelengthUnit": "nm",
            "wavelengthRangeNm": [300, 1200],
            "dispersion": "n(λ) = A + B/λ² + C/λ⁴（λ 单位 nm，B、C 量纲随 λ 幂次）；全部材料 k = 0（无损介质）",
            "note": "教学合成色散参数，非厂商实测；基底取各向同性近似，蓝宝石仅取寻常光（o 光）",
        },
        "ambient": {"id": "air", "name": AIR["name"], "n": 1.0},
        "materials": {
            mid: {"name": m["name"], "formula": m["formula"], "role": m["role"], "A": m["A"], "B": m["B"], "C": m["C"], "k": 0.0, "note": m["note"]}
            for mid, m in MATERIALS.items()
        },
    }


def main():
    systems_out = []
    report = {"seed": SEED, "generatedBy": "02-inputs/data/synth_designs.py", "systems": []}
    for s in SYSTEMS:
        th, best = optimize(s)
        s["_th"] = th
        metrics = final_metrics(s)
        metrics.pop("curves")
        systems_out.append({
            "order": s["order"], "slug": s["slug"], "name": s["name"], "family": s["family"],
            "band": s["band"], "substrate": s["substrate"], "designWavelengthNm": s["designWavelengthNm"],
            "summary": s["summary"], "description": s["description"],
            "applications": s["applications"], "tags": s["tags"],
            "layers": [{"material": mid, "thicknessNm": float(d)} for mid, d in zip(s["layers"], th)],
            "seed": SEED,
            "synthetic": True,
        })
        report["systems"].append({
            "slug": s["slug"], "objective": round(float(best), 6),
            "objectiveKind": s["target"]["kind"],
            "metrics": metrics,
        })
        print(f"{s['order']:2d} {s['slug']:22s} layers={len(th):2d} obj={best:.4f} "
              f"Tavg@0={metrics['tavg']['0']*100:6.2f}% @30={metrics['tavg']['30']*100:6.2f}% peak={metrics['peak']*100:6.2f}%")
    data = {
        "meta": {
            "schema": "jichuan-film-systems-v1",
            "generatedBy": "02-inputs/data/synth_designs.py",
            "seed": SEED,
            "synthetic": True,
            "note": "教学合成膜系，非厂商实测；厚度单位 nm",
        },
        "systems": systems_out,
    }
    with open(os.path.join(HERE, "film-systems.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(os.path.join(HERE, "design-report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(os.path.join(HERE, "materials.json"), "w", encoding="utf-8") as f:
        json.dump(materials_payload(), f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("wrote film-systems.json, design-report.json and materials.json")


if __name__ == "__main__":
    main()
