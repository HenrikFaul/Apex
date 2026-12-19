#!/usr/bin/env python3
"""
APEX Motorsport — GLB -> FBX konverter (Blender headless, László Windows/RTX gépén).

Futtatás:
  blender.exe -b --factory-startup -P convert_glb_to_fbx.py -- ^
      --input  D:\\APEX\\assets\\models\\vehicles ^
      --output D:\\APEX\\ue5\\FBX ^
      --manifest cars_manifest.json

Egy autó tesztelése:
  blender.exe -b --factory-startup -P convert_glb_to_fbx.py -- ^
      --input D:\\APEX\\...\\gt3\\porsche-992-gt3r.glb --output D:\\APEX\\ue5\\FBX

Működés autónként:
  1. GLB import, scene ürítés
  2. Kerék-meshek azonosítása név + pozíció alapján -> Wheel_FL/FR/RL/RR
     (bizonytalan esetben NEEDS_REVIEW a jelentésben, nem talál ki)
  3. Origin: karosszéria talajszint + tengelytáv-közép; kerék origin = kerékközép
  4. Material slotok egységes nevekre (Paint/Carbon/Tire/Rim/Glass/Interior/Light)
  5. Transform apply, FBX export UE5 konvencióval (-Z forward, Y up, triangulálva)
  6. conversion_report.json: méret (m), tri, kerékpozíció/sugár, figyelmeztetések

Csak licencelt asset konvertálható. EA/Codemasters ERP mod nem köthető be.
"""
import argparse
import json
import re
import sys
from pathlib import Path

try:
    import bpy
    from mathutils import Vector
except ImportError:  # nem Blenderben fut: csak szintaxis-ellenőrzés / --help
    bpy = None

WHEEL_NAMES = ("Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR")
SLOT_KEYWORDS = [
    ("Tire",    ("tire", "tyre", "rubber", "gumi")),
    ("Rim",     ("rim", "wheel_rim", "felni")),
    ("Glass",   ("glass", "window", "windshield", "uveg")),
    ("Carbon",  ("carbon", "karbon")),
    ("Interior", ("interior", "seat", "cockpit", "dashboard")),
    ("Light",   ("light", "lamp", "headlight", "taillight")),
    ("Paint",   ("paint", "body", "livery", "karosszeria")),
]
# Várt hossz (m) kategóriánként, +-15% tolerancia a méret-ellenőrzéshez
EXPECTED_LENGTH = {"f1": 5.6, "formula": 5.4, "gt3": 4.75, "hyper": 5.0,
                   "nascar": 5.1, "street": 4.65}


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    p = argparse.ArgumentParser(description="APEX GLB -> FBX (Blender headless)")
    p.add_argument("--input", required=True, help="GLB fájl vagy vehicles mappa")
    p.add_argument("--output", required=True, help="FBX kimeneti mappa")
    p.add_argument("--manifest", default=None, help="cars_manifest.json (opcionális)")
    p.add_argument("--only", default=None, help="Csak ez az autó-id (pl. porsche-992-gt3r)")
    return p.parse_args(argv)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mesh_objects():
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def world_bbox(obj):
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    mn = Vector((min(c.x for c in corners), min(c.y for c in corners),
                 min(c.z for c in corners)))
    mx = Vector((max(c.x for c in corners), max(c.y for c in corners),
                 max(c.z for c in corners)))
    return mn, mx


def triangles(obj):
    obj.data.calc_loop_triangles()
    return len(obj.data.loop_triangles)


def identify_wheels(objects, warnings):
    """Kerékjelöltek: névben wheel/tire/rim, vagy 4 hasonló méretű, talajközeli mesh.
    Blender Z-up, glTF import után az autó orra jellemzően -Y vagy +Y felé néz;
    az irányt a karosszéria bbox + kerékpozíciók alapján rögzítjük a jelentésben."""
    named = [o for o in objects
             if re.search(r"wheel|tire|tyre|rim", o.name, re.I)]
    if len(named) < 4:
        warnings.append(
            f"Csak {len(named)} név alapján azonosítható kerék-mesh; "
            "kézi ellenőrzés kell (separate by loose parts + pozíció).")
        return {}
    # Ha gumi+felni külön mesh: pozíció szerint csoportosítunk 4 sarokra
    centers = {}
    for o in named:
        mn, mx = world_bbox(o)
        centers[o.name] = ((mn + mx) / 2, mx - mn)
    xs = sorted({round(c[0].x, 2) for c in centers.values()})
    ys = sorted({round(c[0].y, 2) for c in centers.values()})
    if len(xs) < 2 or len(ys) < 2:
        warnings.append("Kerékpozíciók nem adnak ki 4 sarkot; NEEDS_REVIEW.")
        return {}
    x_mid, y_mid = (xs[0] + xs[-1]) / 2, (ys[0] + ys[-1]) / 2
    # Orrirány: feltételezés szerint +Y az orr; ha a jelentésben fordítva áll,
    # --flip kapcsolóval / kézzel javítandó, nem vakon.
    corners = {"Wheel_FL": [], "Wheel_FR": [], "Wheel_RL": [], "Wheel_RR": []}
    for o in named:
        c, _size = centers[o.name]
        front = c.y > y_mid
        left = c.x < x_mid  # +Y orrnál bal = -X
        key = ("Wheel_F" if front else "Wheel_R") + ("L" if left else "R")
        corners[key].append(o)
    if any(not v for v in corners.values()):
        warnings.append(f"Üres keréksarok: {[k for k, v in corners.items() if not v]}")
        return {}
    return corners


def join_corner(objects):
    """Egy sarok gumi+felni mesh-einek összevonása (slotok megmaradnak)."""
    if len(objects) == 1:
        return objects[0]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


def set_origin(obj, point):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    cursor = bpy.context.scene.cursor
    old = cursor.location.copy()
    cursor.location = point
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    cursor.location = old


def normalize_slots(obj):
    for slot in obj.material_slots:
        if not slot.material:
            continue
        name = slot.material.name.lower()
        for canonical, keywords in SLOT_KEYWORDS:
            if any(k in name for k in keywords):
                slot.material.name = canonical
                break


def convert_one(glb_path, out_dir, category):
    warnings = []
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=str(glb_path))
    objects = mesh_objects()
    if not objects:
        return {"id": glb_path.stem, "status": "ERROR", "warnings": ["Nincs mesh a GLB-ben"]}

    wheels = identify_wheels(objects, warnings)
    wheel_info = {}
    if wheels:
        for name in WHEEL_NAMES:
            obj = join_corner(wheels[name])
            obj.name = name
            mn, mx = world_bbox(obj)
            center = (mn + mx) / 2
            set_origin(obj, center)
            wheel_info[name] = {
                "center_m": [round(v, 3) for v in center],
                "radius_m": round(max(mx.z - mn.z, mx.y - mn.y) / 2, 3),
                "width_m": round(mx.x - mn.x, 3),
                "triangles": triangles(obj),
            }

    body = [o for o in mesh_objects() if o.name not in WHEEL_NAMES]
    if body:
        mn = Vector((min(world_bbox(o)[0].x for o in body),
                     min(world_bbox(o)[0].y for o in body),
                     min(world_bbox(o)[0].z for o in body)))
        mx = Vector((max(world_bbox(o)[1].x for o in body),
                     max(world_bbox(o)[1].y for o in body),
                     max(world_bbox(o)[1].z for o in body)))
        size = mx - mn
        length = max(size.x, size.y)
        expected = EXPECTED_LENGTH.get(category)
        if expected and abs(length - expected) / expected > 0.15:
            warnings.append(
                f"Hossz {length:.2f} m, várt ~{expected} m ({category}): "
                "skálázási hiba gyanúja, UE5 import előtt javítandó.")
        # Karosszéria origin: talaj (z=min) + vízszintes közép
        origin = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
        for o in body:
            set_origin(o, origin)
    else:
        size = Vector((0, 0, 0))
        warnings.append("Nincs karosszéria-mesh a kerekeken kívül.")

    for o in mesh_objects():
        normalize_slots(o)
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    out_dir.mkdir(parents=True, exist_ok=True)
    fbx_path = out_dir / f"{glb_path.stem}.fbx"
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.fbx(
        filepath=str(fbx_path),
        axis_forward="-Z", axis_up="Y",       # UE5: +X előre, Z fel
        apply_unit_scale=True,                # méter -> cm UE5-ben
        use_triangulate=True,                 # Nanite triangulált mesh-t vár
        mesh_smooth_type="FACE",
        use_mesh_modifiers=True,
        add_leaf_bones=False,
        bake_anim=False,
        path_mode="COPY",                     # textúra külön import UE5-be (4K szabály)
    )
    return {
        "id": glb_path.stem,
        "category": category,
        "status": "NEEDS_REVIEW" if warnings else "OK",
        "fbx": str(fbx_path),
        "size_m": [round(v, 3) for v in size],
        "triangles_total": sum(triangles(o) for o in mesh_objects()),
        "wheels": wheel_info,
        "material_slots": sorted({s.material.name for o in mesh_objects()
                                  for s in o.material_slots if s.material}),
        "warnings": warnings,
    }


def collect_inputs(input_path, only):
    p = Path(input_path)
    if p.is_file():
        return [(p, p.parent.name)]
    jobs = []
    for category in EXPECTED_LENGTH:  # csak forrásmappák, *-lod nem
        folder = p / category
        if folder.is_dir():
            jobs += [(g, category) for g in sorted(folder.glob("*.glb"))]
    if only:
        jobs = [j for j in jobs if j[0].stem == only]
    return jobs


def main():
    args = parse_args()
    if bpy is None:
        print("HIBA: Blenderben futtasd: blender -b --factory-startup -P "
              "convert_glb_to_fbx.py -- --input ... --output ...")
        return 2
    jobs = collect_inputs(args.input, args.only)
    print(f"Konvertálandó autók: {len(jobs)}")
    report = []
    for glb_path, category in jobs:
        print(f"  {category}/{glb_path.name}")
        try:
            report.append(convert_one(glb_path, Path(args.output) / category, category))
        except Exception as exc:  # egy hibás autó ne állítsa meg a többit
            report.append({"id": glb_path.stem, "category": category,
                           "status": "ERROR", "warnings": [str(exc)]})
    out = Path(args.output) / "conversion_report.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    ok = sum(r["status"] == "OK" for r in report)
    print(f"Kész: {ok}/{len(report)} OK, jelentés: {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
