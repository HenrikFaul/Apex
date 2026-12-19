#!/usr/bin/env python3
"""APEX UE5 pályaadat-ellenőrző — spline/checkpoint/rács/boxutca.

Futtatás:  python3 validate_tracks.py
Kimenet:   track_validation.json (ugyanebben a mappában) + konzol-összegzés.
Csak a *_spline.json fájlokat olvassa, nem módosítja őket.
A küszöbök tervezési kapuk, nem mért UE5-eredmények (GPU-s editor kell hozzá).

Kapu-javítás 2026-12-19: a korábbi két kapu matematikailag ütközött
25 m-es mintán (irányváltozás <20 fok/25 m <=> sugár >71 m, miközben
a sugárkapu <=60 m volt, ami >=23,9 fok/25 m). A hajtűkanyar nagy
irányváltozása nem hiba; az ívtörés (kink) az, amikor az
irányváltozás lépésenként ugrik. Ezért a kapu most:
  - max. irányváltozás-ugrás (delta) > 14 fok lépésenként = ívtörés,
  - min. sugár > 80 m = nincs szűk kanyar a greybox-adatban.
"""
import glob
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def dist_m(a, b):
    return math.dist(a, b) / 100.0


def check(d):
    sp = d["spline_points"]
    cp = d["checkpoints"]
    grid = d["starting_grid"]
    pit = d["pit_lane"]
    issues = []

    polyline = sum(dist_m(sp[i]["position_cm"], sp[(i + 1) % len(sp)]["position_cm"])
                   for i in range(len(sp)))
    length_err_pct = (polyline / d["length_target_m"] - 1.0) * 100.0
    if abs(length_err_pct) > 1.0:
        issues.append(f"spline-hossz hiba {length_err_pct:.2f}% (>1% kapu)")

    ds = [p["distance_m"] for p in sp]
    monotonic = all(ds[i] < ds[i + 1] for i in range(len(ds) - 1))
    if not monotonic:
        issues.append("spline distance_m nem monoton növekvő")

    yaw_jumps = []
    for i in range(len(sp)):
        a, b = sp[i]["yaw_deg"], sp[(i + 1) % len(sp)]["yaw_deg"]
        yaw_jumps.append((abs((b - a + 180.0) % 360.0 - 180.0), i,
                          round(sp[i]["distance_m"])))
    yaw_jumps.sort(reverse=True)
    jump_by_index = [0.0] * len(sp)
    for ang, idx, _m in yaw_jumps:
        jump_by_index[idx] = ang
    jump_deltas = [abs(jump_by_index[(i + 1) % len(sp)] - jump_by_index[i])
                   for i in range(len(sp))]
    max_jump_delta = max(jump_deltas)
    if max_jump_delta > 14.0:
        issues.append(
            f"ívtörés: irányváltozás-ugrás {max_jump_delta:.1f} fok lépésenként "
            f"(>14 fok kapu; max. irányváltozás {yaw_jumps[0][0]:.1f} fok/25 m "
            f"a {yaw_jumps[0][2]} m-nél)")

    radii = [(p["radius_m"], round(p["distance_m"]))
             for p in sp if p.get("radius_m")]
    r_min, r_min_at = min(radii)
    v_min_kmh = math.sqrt(1.6 * 9.81 * r_min) * 3.6  # mu=1.6 becslés
    if r_min > 80.0:
        issues.append(
            f"legkisebb sugár {r_min:.1f} m — nincs valódi hajtű/sikán "
            f"(becsült min. kanyarsebesség {v_min_kmh:.0f} km/h); "
            "szűk kanyarok kézi behúzása szükséges")

    cp_spacing = [round(cp[i + 1]["distance_m"] - cp[i]["distance_m"], 1)
                  for i in range(len(cp) - 1)]
    sector_m = [s["distance_m"] for s in d["sector_boundaries"]]
    cp_m = [c["distance_m"] for c in cp]
    sector_on_cp = [any(abs(s - c) < 1.0 for c in cp_m) for s in sector_m]
    if not all(sector_on_cp):
        issues.append("szektorhatár nem esik checkpointra "
                      "(szektoridő és checkpoint-sorrend külön kezelendő)")

    gp = [g["position_cm"] for g in grid]
    grid_min_pair = min(dist_m(gp[i], gp[j])
                        for i in range(len(gp)) for j in range(i + 1, len(gp)))
    if grid_min_pair < 5.5:
        issues.append(f"rajtrács min. autótávolság {grid_min_pair:.2f} m (<5,5 m)")

    pts = pit["points"]
    pit_polyline = sum(dist_m(pts[i]["position_cm"], pts[i + 1]["position_cm"])
                       for i in range(len(pts) - 1))
    pit_first_lat = pts[0].get("lateral_offset_m")
    pit_last_lat = pts[-1].get("lateral_offset_m")
    if pit_first_lat is None or abs(pit_first_lat) > 0.01 or abs(pit_last_lat) > 0.01:
        issues.append("boxutca be-/kihajtás oldaleltolása nem 0-ról indul/érkezik "
                      "(rámpa hiányzik)")

    # Legközelebbi nem szomszédos spline-szakasz (keresztezés/közelség)
    best = (1e18, None)
    n = len(sp)
    for i in range(n):
        for j in range(i + 10, n):
            if i < 10 and j > n - 10:
                continue
            dd = math.dist(sp[i]["position_cm"][:2],
                           sp[j]["position_cm"][:2]) / 100.0
            if dd < best[0]:
                best = (dd, (round(sp[i]["distance_m"]), round(sp[j]["distance_m"]),
                             round((sp[i]["position_cm"][2] -
                                    sp[j]["position_cm"][2]) / 100.0, 1)))

    return {
        "track_id": d["track_id"],
        "length_target_m": d["length_target_m"],
        "length_polyline_m": round(polyline, 1),
        "length_error_pct": round(length_err_pct, 3),
        "control_points": len(d["control_points"]),
        "spline_points": len(sp),
        "distance_monotonic": monotonic,
        "max_yaw_jump_deg_per_25m": round(yaw_jumps[0][0], 1),
        "max_yaw_jump_at_m": yaw_jumps[0][2],
        "top_yaw_jumps": [[round(a, 1), m] for a, _, m in yaw_jumps[:5]],
        "max_yaw_jump_delta_deg": round(max_jump_delta, 1),
        "min_radius_m": round(r_min, 1),
        "min_radius_at_m": r_min_at,
        "est_min_corner_speed_kmh_mu1_6": round(v_min_kmh),
        "track_width_m": d["track_width_m"],
        "checkpoints": len(cp),
        "checkpoint_spacing_m": cp_spacing,
        "sector_boundaries_m": sector_m,
        "sector_on_checkpoint": sector_on_cp,
        "grid_cars": len(grid),
        "grid_min_pair_distance_m": round(grid_min_pair, 2),
        "grid_behind_start_m": sorted({g["distance_behind_start_m"] for g in grid}),
        "grid_lateral_m": sorted({g["lateral_offset_m"] for g in grid}),
        "pit_side": pit["side"],
        "pit_lateral_offset_m": pit["lateral_offset_m"],
        "pit_points": len(pts),
        "pit_polyline_m": round(pit_polyline, 1),
        "pit_entry_m": pit["entry_relative_to_start_m"],
        "pit_exit_m": pit["exit_relative_to_start_m"],
        "pit_blend_m": pit.get("blend_length_m"),
        "pit_first_lateral_m": pit_first_lat,
        "pit_last_lateral_m": pit_last_lat,
        "pit_boxes": len(pit["boxes"]),
        "closest_nonadjacent_xy_m": round(best[0], 1),
        "closest_nonadjacent_at": best[1],
        "bounds_size_m": d["bounds_cm"]["size_m"],
        "issues": issues,
    }


def main():
    results = []
    for path in sorted(glob.glob(os.path.join(HERE, "*_spline.json"))):
        with open(path, encoding="utf-8") as f:
            results.append(check(json.load(f)))
    out = {
        "generated_by": "Tracks/validate_tracks.py",
        "note": "Adatellenőrzés JSON-szinten. UE5 editor/GPU nélkül a vezethetőség, "
                "ütközés és FPS nem igazolható — László Windows/RTX gépén mérendő.",
        "tracks": results,
    }
    with open(os.path.join(HERE, "track_validation.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    for r in results:
        print(f"{r['track_id']}: {r['length_polyline_m']} m "
              f"({r['length_error_pct']:+.3f}%), spline {r['spline_points']}, "
              f"checkpoint {r['checkpoints']}, rács {r['grid_cars']}, "
              f"boxutca {r['pit_polyline_m']} m / {r['pit_points']} pont, "
              f"min sugár {r['min_radius_m']} m @{r['min_radius_at_m']} m, "
              f"max irányváltozás {r['max_yaw_jump_deg_per_25m']} fok/25 m, "
              f"ívtörés-delta {r['max_yaw_jump_delta_deg']} fok")
        for issue in r["issues"]:
            print(f"  ! {issue}")
    print("Írva: track_validation.json")


if __name__ == "__main__":
    main()
