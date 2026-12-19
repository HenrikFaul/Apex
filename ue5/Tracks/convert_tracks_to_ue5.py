#!/usr/bin/env python3
"""
APEX Motorsport — pálya-spline konverter UE5 formátumba.

Forrás: workspace/apex-assets/tracks/tracks.json
  - control_points: normalizált (0..1) zárt hurok menetirányban,
    x = kelet, y = észak. Nyilvános pályatérképek alapján közelített,
    NEM mérnöki pontosságú adat.
  - length_km: valós (névleges) pályahossz — erre kalibrálunk.

Kimenet (ugyanebbe a mappába): qiddiya_spline.json, singapore_spline.json,
miami_spline.json, suzuka_spline.json

UE5 koordináták:
  - egység: centiméter (UE alapértelmezés)
  - balkezes rendszer, Z felfelé
  - UE X = észak (forrás y), UE Y = kelet (forrás x), UE Z = magasság
    (felülnézetben, -Z felé nézve: X fent = észak, Y jobbra = kelet,
     tehát a térkép tájolása és a menetirány megmarad)
  - origó: a pálya befoglaló téglalapjának középpontja
  - yaw fokban, az UE X tengelytől az Y felé mérve: yaw = atan2(dY, dX)

Módszer:
  1. Zárt Catmull-Rom spline a kontrollpontokon.
  2. XY skála iteratív kalibrálása úgy, hogy a 3D spline-hossz
     pontosan a forrás length_km értéke legyen.
  3. Ívhossz szerint egyenletes újramintavételezés (~25 m-enként).
  4. Tangent (egységvektor + UE spline leave-tangent cm-ben), yaw/pitch,
     görbület/sugár, szélesség minden pontban.
  5. Checkpointok (~500 m-enként + szektorhatárok), rajtrács (12 autó,
     eltolt két oszlop), boxutca (a célegyenessel párhuzamos, eltolt sáv).

Magasság (Z): a forrás NEM tartalmaz magasságadatot. Az ELEVATION_M tábla
modellezett, cinematic közelítés a pályák ismert jellege alapján
(Qiddiya emelt Blade-szakasz, Suzuka felüljáró, Singapore/Miami sík) —
nem mért adat, UE-ben kézzel finomítandó.
"""

import json
import math
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.normpath(
    os.path.join(SCRIPT_DIR, "..", "..", "apex-assets", "tracks", "tracks.json")
)

TARGET_IDS = ["qiddiya", "singapore", "miami", "suzuka"]
RESAMPLE_STEP_M = 25.0          # újramintavételezés lépése (m)
CHECKPOINT_STEP_M = 500.0       # checkpoint-távolság célértéke (m)
GRID_CARS = 12                  # rajtrács autók száma
GRID_ROW_SPACING_M = 8.0        # sorok távolsága a rácsban (m)
GRID_FIRST_ROW_BEHIND_M = 12.0  # első sor a rajtvonal mögött (m)
PIT_HALF_LENGTH_M = 300.0       # boxutca a rajtvonaltól +/- ennyi (m)
PIT_LATERAL_EXTRA_M = 6.0       # boxutca középvonala a pályaszéltől (m)
PIT_BOXES = 12
PIT_BLEND_M = 100.0             # be-/kihajtó oldalirányú rámpa hossza (m)

# Modellezett magasság kontrollpontonként (m) — lásd fejléc, nem mért adat.
# Suzuka: a 3. szegmens (cp3->cp4) metszi a 12. szegmenst (cp12->cp13),
# ezért ott ~10 m szintkülönbség van (felüljáró).
ELEVATION_M = {
    "qiddiya":   [0, 6, 14, 24, 38, 45, 40, 28, 18, 10, 16, 26, 20, 10, 4, 1],
    "singapore": [0, 1, 2, 3, 4, 3, 2, 1, 2, 3, 2, 1],
    "miami":     [0, 1, 2, 3, 2, 4, 6, 5, 3, 2, 3, 2, 1, 2, 1, 0],
    "suzuka":    [6, 9, 14, 18, 17, 12, 7, 4, 2, 3, 5, 7, 8, 7, 7, 6],
}

# Boxutca oldala a menetirányhoz képest (+1 = jobb, -1 = bal). Modellezett
# választás: a célegyenes belső/külső oldalához igazítva, UE-ben ellenőrizendő.
PIT_SIDE = {"qiddiya": 1, "singapore": -1, "miami": 1, "suzuka": 1}

# 2026-12-19 adatjavítás (greybox-simítás, NEM felmért pályageometria;
# a forrás tracks.json érintetlen, a módosítás a kimeneti JSON
# "control_point_adjustments" mezőjében naplózva):
# - Miami/Qiddiya: a kontrollpoligon zárása ívtörést okozott a rajt előtt
#   (Miami 49,4 fok/25 m, ugrásváltozás 26,1 fok; Qiddiya 34,0 fok,
#   17,1 fok). A cp0 befelé tolása az ívet ~200 m-re osztja szét.
# - Singapore/Suzuka: nem volt szűk kanyar (min. sugár 92,8 / 85,5 m).
#   A már legszűkebb kontrollpontok kifelé élesítése (a szomszédok
#   felezőpontjától távolítva) hajtű-jellegű ívet ad. Megjegyzés:
#   25 m-es mintán a <=60 m sugár matematikailag >=23,9 fok/25 m
#   irányváltozást jelent, ezért a validator nem az abszolút
#   irányváltozást, hanem annak lépésenkénti változását (ívtörés) kapuzza.
# Formátum: {"move": {index: (dx, dy)}, "sharpen": {index: faktor}}
# sharpen: p' = p + faktor * (szomszéd-felezőpont - p), faktor < 0.
CONTROL_ADJUSTMENTS = {
    "miami":     {"move": {0: (0.035, -0.030)}, "sharpen": {}},
    "qiddiya":   {"move": {0: (0.025, -0.025)}, "sharpen": {}},
    "singapore": {"move": {}, "sharpen": {2: -0.35, 6: -0.35}},
    "suzuka":    {"move": {}, "sharpen": {4: -0.9, 8: -0.45}},
}
ADJUSTMENT_REASON = {
    "miami": "rajt előtti ívtörés simítása (49,4 fok/25 m)",
    "qiddiya": "rajt előtti ívtörés simítása (34,0 fok/25 m)",
    "singapore": "szűk kanyar kialakítása (min. sugár 92,8 m volt)",
    "suzuka": "szűk kanyar kialakítása (min. sugár 85,5 m volt)",
}


def apply_adjustments(tid, control_norm):
    """Kontrollpont-javítások alkalmazása; (új pontok, napló) visszaadása.
    A napló elmozdulása normalizált egységben van; méterre a hívó
    számítja át a kalibrált skálával."""
    adj = CONTROL_ADJUSTMENTS.get(tid, {"move": {}, "sharpen": {}})
    pts = list(control_norm)
    log = []
    n = len(pts)
    for i, (dx, dy) in adj["move"].items():
        old = pts[i]
        pts[i] = (old[0] + dx, old[1] + dy)
        log.append({"index": i, "mode": "move", "original": list(old),
                    "adjusted": list(pts[i]), "delta_normalized": [dx, dy]})
    for i, factor in adj["sharpen"].items():
        old = control_norm[i]
        mx = (control_norm[(i - 1) % n][0] + control_norm[(i + 1) % n][0]) / 2.0
        my = (control_norm[(i - 1) % n][1] + control_norm[(i + 1) % n][1]) / 2.0
        pts[i] = (old[0] + factor * (mx - old[0]),
                  old[1] + factor * (my - old[1]))
        log.append({"index": i, "mode": "sharpen", "factor": factor,
                    "original": list(old), "adjusted": list(pts[i]),
                    "delta_normalized": [round(pts[i][0] - old[0], 4),
                                         round(pts[i][1] - old[1], 4)]})
    return pts, log


def catmull_rom(p0, p1, p2, p3, t):
    """Egy Catmull-Rom szegmens pontja és deriváltja (3D tuple-ök)."""
    t2, t3 = t * t, t * t * t
    pos, der = [], []
    for a, b, c, d in zip(p0, p1, p2, p3):
        pos.append(0.5 * ((2 * b) + (-a + c) * t
                          + (2 * a - 5 * b + 4 * c - d) * t2
                          + (-a + 3 * b - 3 * c + d) * t3))
        der.append(0.5 * ((-a + c)
                          + 2 * (2 * a - 5 * b + 4 * c - d) * t
                          + 3 * (-a + 3 * b - 3 * c + d) * t2))
    return tuple(pos), tuple(der)


class TrackSpline:
    """Zárt Catmull-Rom spline méterben (UE tengelyek: X=észak, Y=kelet, Z=fel)."""

    def __init__(self, control_xy_norm, elevation_m, xy_scale_m):
        xs = [p[0] for p in control_xy_norm]
        ys = [p[1] for p in control_xy_norm]
        cx, cy = (min(xs) + max(xs)) / 2.0, (min(ys) + max(ys)) / 2.0
        # UE: X = (észak - közép) * skála, Y = (kelet - közép) * skála
        self.control = [
            ((y - cy) * xy_scale_m, (x - cx) * xy_scale_m, float(z))
            for (x, y), z in zip(control_xy_norm, elevation_m)
        ]
        self.n = len(self.control)
        self._build_arc_table()

    def point_at_param(self, u):
        """u: 0..n (szegmensindex + törtrész), zárt hurok. -> (pos, derivált)"""
        i = int(math.floor(u)) % self.n
        t = u - math.floor(u)
        c = self.control
        return catmull_rom(c[(i - 1) % self.n], c[i],
                           c[(i + 1) % self.n], c[(i + 2) % self.n], t)

    def _build_arc_table(self, samples_per_segment=400):
        self._table = []  # (ívhossz_m, u)
        total = 0.0
        prev = self.point_at_param(0.0)[0]
        self._table.append((0.0, 0.0))
        steps = self.n * samples_per_segment
        for k in range(1, steps + 1):
            u = self.n * k / steps
            pos = self.point_at_param(u % self.n)[0]
            total += math.dist(prev, pos)
            self._table.append((total, u % self.n))
            prev = pos
        self.length_m = total

    def point_at_distance(self, s_m):
        """Ívhossz (m, rajtvonaltól, körbefordul) -> (pos_m, egység-tangent)."""
        s = s_m % self.length_m
        # bináris keresés az ívhossztáblában
        lo, hi = 0, len(self._table) - 1
        while lo < hi:
            mid = (lo + hi) // 2
            if self._table[mid][0] < s:
                lo = mid + 1
            else:
                hi = mid
        i = max(1, lo)
        s0, u0 = self._table[i - 1]
        s1, u1 = self._table[i]
        frac = 0.0 if s1 == s0 else (s - s0) / (s1 - s0)
        # u körbefordulhat a hurok végén
        du = (u1 - u0) % self.n
        u = (u0 + du * frac) % self.n
        pos, der = self.point_at_param(u)
        norm = math.sqrt(sum(v * v for v in der)) or 1.0
        tangent = tuple(v / norm for v in der)
        return pos, tangent


def calibrate(control_xy_norm, elevation_m, target_length_m):
    """XY skála (m / normalizált egység) iteratív kalibrálása a célhosszra."""
    scale = target_length_m  # durva kezdőérték, iterációval pontosítjuk
    spline = None
    for _ in range(12):
        spline = TrackSpline(control_xy_norm, elevation_m, scale)
        err = spline.length_m - target_length_m
        if abs(err) < 0.01:
            break
        scale *= target_length_m / spline.length_m
    return spline, scale


def r3(v):
    return [round(float(x), 3) for x in v]


def frame(pos_m, tangent, width_m, segment_len_m):
    """Egy spline-pont UE5 rekordja (cm)."""
    yaw = math.degrees(math.atan2(tangent[1], tangent[0]))
    pitch = math.degrees(math.asin(max(-1.0, min(1.0, tangent[2]))))
    return {
        "position_cm": r3([p * 100.0 for p in pos_m]),
        "tangent_unit": r3(tangent),
        # UE USplineComponent leave/arrive tangent: irány * szegmenshossz
        "leave_tangent_cm": r3([t * segment_len_m * 100.0 for t in tangent]),
        "yaw_deg": round(yaw, 3),
        "pitch_deg": round(pitch, 3),
        "width_cm": round(width_m * 100.0, 1),
    }


def offset_point(pos_m, tangent, lateral_m):
    """Oldalirányú eltolás: +lateral = menetirány szerinti jobb oldal.
    Jobb vektor UE-ben (X előre, Y jobbra): (-tY, tX, 0) vízszintesen."""
    rx, ry = -tangent[1], tangent[0]
    norm = math.hypot(rx, ry) or 1.0
    rx, ry = rx / norm, ry / norm
    return (pos_m[0] + rx * lateral_m, pos_m[1] + ry * lateral_m, pos_m[2])


def convert(track):
    tid = track["id"]
    control_norm_raw = [(c["x"], c["y"]) for c in track["control_points"]]
    control_norm, adjustment_log = apply_adjustments(tid, control_norm_raw)
    elevation = ELEVATION_M[tid]
    assert len(elevation) == len(control_norm), tid
    target_m = track["length_km"] * 1000.0
    width_m = float(track["track_width_m"])

    spline, scale = calibrate(control_norm, elevation, target_m)
    length_m = spline.length_m

    # --- egyenletes újramintavételezés ---
    count = max(40, round(length_m / RESAMPLE_STEP_M))
    step_m = length_m / count
    points = []
    tangents = []
    for k in range(count):
        pos, tan = spline.point_at_distance(k * step_m)
        tangents.append(tan)
        rec = frame(pos, tan, width_m, step_m)
        rec = {"index": k, "distance_m": round(k * step_m, 2), **rec}
        # görbület a szomszédos tangentek szögéből
        _, tan_next = spline.point_at_distance((k + 1) * step_m)
        dot = max(-1.0, min(1.0, sum(a * b for a, b in zip(tan, tan_next))))
        angle = math.acos(dot)
        curvature = angle / step_m if step_m else 0.0
        rec["curvature_1_per_m"] = round(curvature, 6)
        rec["radius_m"] = round(1.0 / curvature, 1) if curvature > 1e-6 else None
        points.append(rec)

    # --- kontrollpontok UE5-ben (Landscape Spline / BP_TrackSpline szerkesztéshez) ---
    control_points = []
    for i, pos in enumerate(spline.control):
        _, der = spline.point_at_param(float(i))
        norm = math.sqrt(sum(v * v for v in der)) or 1.0
        tan = tuple(v / norm for v in der)
        # szegmenshossz a következő kontrollpontig (tangent-magnitúdóhoz)
        seg_len = math.dist(pos, spline.control[(i + 1) % spline.n])
        rec = frame(pos, tan, width_m, seg_len)
        rec = {"index": i, "source_normalized": {"x": control_norm[i][0],
                                                 "y": control_norm[i][1]},
               "elevation_modelled_m": elevation[i], **rec}
        control_points.append(rec)

    # --- checkpointok: ~500 m-enként, közte a 3 szektorhatár ---
    cp_count = max(6, round(length_m / CHECKPOINT_STEP_M))
    checkpoints = []
    for k in range(cp_count):
        s = k * length_m / cp_count
        pos, tan = spline.point_at_distance(s)
        rec = frame(pos, tan, width_m, step_m)
        checkpoints.append({
            "index": k,
            "name": "Rajt/Cél" if k == 0 else f"Checkpoint {k}",
            "distance_m": round(s, 2),
            "sector": int(3 * k / cp_count) + 1,
            "gate_width_cm": round((width_m + 4.0) * 100.0, 1),
            **rec,
        })
    sector_boundaries = []
    for sector in (1, 2):
        s = length_m * sector / 3.0
        pos, tan = spline.point_at_distance(s)
        sector_boundaries.append({
            "sector_end": sector, "distance_m": round(s, 2),
            **frame(pos, tan, width_m, step_m),
        })

    # --- rajtrács: 12 autó, eltolt két oszlop a rajtvonal mögött ---
    grid = []
    for car in range(GRID_CARS):
        row, col = divmod(car, 2)  # col 0 = bal, 1 = jobb (eltolva hátra)
        behind = GRID_FIRST_ROW_BEHIND_M + row * GRID_ROW_SPACING_M + col * 4.0
        lateral = (-width_m / 4.0) if col == 0 else (width_m / 4.0)
        pos, tan = spline.point_at_distance(-behind)
        gpos = offset_point(pos, tan, lateral)
        rec = frame(gpos, tan, width_m, step_m)
        grid.append({
            "grid_position": car + 1,
            "row": row + 1,
            "side": "bal" if col == 0 else "jobb",
            "distance_behind_start_m": round(behind, 2),
            "lateral_offset_m": round(lateral, 2),
            **rec,
        })

    # --- boxutca: eltolt sáv -300..+300 m, 100 m-es smoothstep rámpával ---
    # 2026-12-19 ellenőrzés: rámpa nélkül a be-/kihajtásnál 11,5-13 m
    # hirtelen oldalugrás volt. Most a spline -400 m-nél a versenypályáról
    # indul (oldaleltolás 0), -300 m-re éri el a teljes eltolást, és
    # +300..+400 m között tér vissza a pályára.
    side = PIT_SIDE[tid]
    pit_lateral = side * (width_m / 2.0 + PIT_LATERAL_EXTRA_M)
    pit_total_half = PIT_HALF_LENGTH_M + PIT_BLEND_M
    pit_steps = int(2 * pit_total_half / RESAMPLE_STEP_M)
    pit_points = []
    for k in range(pit_steps + 1):
        s = -pit_total_half + k * (2 * pit_total_half / pit_steps)
        if s < -PIT_HALF_LENGTH_M:
            t = (s + pit_total_half) / PIT_BLEND_M
        elif s > PIT_HALF_LENGTH_M:
            t = (pit_total_half - s) / PIT_BLEND_M
        else:
            t = 1.0
        blend = t * t * (3.0 - 2.0 * t)  # smoothstep
        pos, tan = spline.point_at_distance(s)
        ppos = offset_point(pos, tan, pit_lateral * blend)
        pit_points.append({
            "index": k,
            "distance_m": round(s % length_m, 2),
            "relative_to_start_m": round(s, 2),
            "lateral_blend": round(blend, 4),
            "lateral_offset_m": round(pit_lateral * blend, 3),
            **frame(ppos, tan, 8.0, RESAMPLE_STEP_M),
        })
    pit_boxes = []
    for b in range(PIT_BOXES):
        s = -110.0 + b * 20.0  # boxok a rajtvonal környékén, 20 m-enként
        pos, tan = spline.point_at_distance(s)
        bpos = offset_point(pos, tan, pit_lateral + side * 5.0)
        pit_boxes.append({
            "box": b + 1, "relative_to_start_m": round(s, 2),
            **frame(bpos, tan, 8.0, RESAMPLE_STEP_M),
        })

    xs = [p["position_cm"][0] for p in points]
    ys = [p["position_cm"][1] for p in points]
    zs = [p["position_cm"][2] for p in points]

    return {
        "track_id": tid,
        "name": track["name"],
        "country": track["country"],
        "city": track["city"],
        "type": track["type"],
        "time_of_day_source": track["time_of_day"],
        "corners_source": track["corners"],
        "landmarks_source": track["landmarks"],
        "source_file": "workspace/apex-assets/tracks/tracks.json",
        "source_note": ("Kontrollpontok normalizált térképközelítésből; "
                        "a magasság modellezett, nem mért. UE-ben kézi "
                        "finomítás szükséges (különösen kanyarívek, "
                        "szintkülönbségek, boxutca-oldal)."),
        "coordinate_system": {
            "engine": "Unreal Engine 5",
            "unit": "cm",
            "handedness": "balkezes, Z felfelé",
            "axes": "X = észak (forrás y), Y = kelet (forrás x), Z = magasság",
            "origin": "pálya befoglaló téglalapjának középpontja, Z=0 modell-alapszint",
            "yaw": "fok, UE X tengelytől Y felé: atan2(dY, dX)",
            "closed_loop": True,
            "direction": "forrás menetiránya (kontrollpontok sorrendje)",
        },
        "length_target_m": target_m,
        "length_spline_m": round(length_m, 2),
        "length_error_m": round(length_m - target_m, 3),
        "xy_scale_m_per_normalized_unit": round(scale, 2),
        "control_point_adjustments": {
            "reason_hu": ADJUSTMENT_REASON.get(tid, ""),
            "note_hu": ("Greybox adatjavítás 2026-12-19; nem felmért "
                        "geometria, UE-ben referencia alapján finomítandó. "
                        "A forrás tracks.json változatlan."),
            "points": [
                {**entry,
                 "displacement_m": round(
                     math.hypot(*entry["delta_normalized"]) * scale, 1)}
                for entry in adjustment_log
            ],
        },
        "track_width_m": width_m,
        "bounds_cm": {
            "x_min": round(min(xs), 1), "x_max": round(max(xs), 1),
            "y_min": round(min(ys), 1), "y_max": round(max(ys), 1),
            "z_min": round(min(zs), 1), "z_max": round(max(zs), 1),
            "size_m": [round((max(xs) - min(xs)) / 100.0, 1),
                       round((max(ys) - min(ys)) / 100.0, 1),
                       round((max(zs) - min(zs)) / 100.0, 1)],
        },
        "control_point_count": len(control_points),
        "control_points": control_points,
        "spline_point_count": len(points),
        "spline_point_spacing_m": round(step_m, 2),
        "spline_points": points,
        "checkpoint_count": len(checkpoints),
        "checkpoints": checkpoints,
        "sector_boundaries": sector_boundaries,
        "start_finish": checkpoints[0],
        "grid_car_count": len(grid),
        "starting_grid": grid,
        "pit_lane": {
            "side": "jobb" if side > 0 else "bal",
            "lateral_offset_m": round(pit_lateral, 2),
            "width_m": 8.0,
            "entry_relative_to_start_m": -(PIT_HALF_LENGTH_M + PIT_BLEND_M),
            "entry_full_offset_from_m": -PIT_HALF_LENGTH_M,
            "exit_full_offset_until_m": PIT_HALF_LENGTH_M,
            "blend_length_m": PIT_BLEND_M,
            "exit_relative_to_start_m": PIT_HALF_LENGTH_M + PIT_BLEND_M,
            "point_count": len(pit_points),
            "points": pit_points,
            "boxes": pit_boxes,
        },
    }


def main():
    with open(SOURCE, encoding="utf-8") as f:
        data = json.load(f)
    by_id = {t["id"]: t for t in data["tracks"]}
    print(f"Forrás: {SOURCE} ({len(by_id)} pálya)")
    for tid in TARGET_IDS:
        if tid not in by_id:
            print(f"  HIÁNYZIK a forrásból: {tid} — kihagyva")
            continue
        out = convert(by_id[tid])
        path = os.path.join(SCRIPT_DIR, f"{tid}_spline.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
        print(f"  {tid}: {out['name']}")
        print(f"    hossz: cél {out['length_target_m']:.0f} m, "
              f"spline {out['length_spline_m']:.2f} m "
              f"(hiba {out['length_error_m']:+.3f} m)")
        print(f"    kontrollpont: {out['control_point_count']}, "
              f"spline-pont: {out['spline_point_count']} "
              f"({out['spline_point_spacing_m']} m lépés), "
              f"checkpoint: {out['checkpoint_count']}, "
              f"rács: {out['grid_car_count']} autó, "
              f"boxutca-pont: {out['pit_lane']['point_count']}")
        print(f"    befoglaló méret (m): {out['bounds_cm']['size_m']}, "
              f"szélesség: {out['track_width_m']} m -> {path}")


if __name__ == "__main__":
    main()
