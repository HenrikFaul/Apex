#!/usr/bin/env python3
"""APEX MOTORSPORT SIMULATION — asset-validátor (zero-primitive protokoll).

Végigfut az assets/ mappán a vehicle_rig_map.json szerződése alapján:
  * minden kötelező .glb létezését ellenőrzi (hiány -> MISSING_ASSET_ERROR,
    NINCS néma fallback és NINCS helyettesítő geometria),
  * parse-olja a GLB fejlécet és JSON chunkot, háromszögszámot becsül
    (index-accessor count / 3, index nélkül POSITION count / 3),
  * ellenőrzi az UV-koordináták (TEXCOORD_0) meglétét,
  * ellenőrzi a kötelező node-okat (Wheel_FL/FR/RL/RR, SteeringWheel)
    exact név vagy a rig-map regex-mintái alapján,
  * ellenőrzi a kerék-pivot központosságát (POSITION min/max alapján),
  * ellenőrzi a PBR textúrakészleteket (albedo + normal + ORM/Roughness),
  * asset_audit_report.json-t ír a projekt gyökerébe.

Használat:
    python3 scripts/verify_assets.py [--root .] [--rig-map vehicle_rig_map.json]

Kilépési kód: 0 = minden kötelező asset rendben, 1 = hiány/hiba (jelentés
így is elkészül), 2 = a validátor maga nem tudott lefutni.
"""
import argparse
import json
import re
import struct
import sys
from pathlib import Path

GLB_MAGIC = 0x46546C67  # 'glTF'
CHUNK_JSON = 0x4E4F534A  # 'JSON'
CHUNK_BIN = 0x004E4942  # 'BIN\0'

PBR_CHANNEL_PATTERNS = {
    "albedo": re.compile(r"(albedo|basecolor|base_color|diffuse|color)", re.I),
    "normal": re.compile(r"(normal|nrm)", re.I),
    "orm": re.compile(r"(orm|roughness|metallic|ao|occlusion)", re.I),
}
IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".ktx2", ".webp", ".tga"}


def parse_glb(path: Path):
    """Visszaadja (gltf_json_dict, bin_chunk_hossz) vagy ValueError-t dob."""
    data = path.read_bytes()
    if len(data) < 20:
        raise ValueError("túl kicsi fájl, nem GLB")
    magic, version, length = struct.unpack_from("<III", data, 0)
    if magic != GLB_MAGIC:
        raise ValueError(f"hibás GLB magic: 0x{magic:08x} (várt 0x{GLB_MAGIC:08x})")
    if version != 2:
        raise ValueError(f"nem támogatott GLB verzió: {version} (várt 2)")
    if length != len(data):
        raise ValueError(f"GLB hossz-eltérés: fejléc {length}, tényleges {len(data)}")
    offset = 12
    gltf = None
    bin_len = 0
    while offset + 8 <= len(data):
        chunk_len, chunk_type = struct.unpack_from("<II", data, offset)
        chunk = data[offset + 8: offset + 8 + chunk_len]
        if len(chunk) != chunk_len:
            raise ValueError("csonka GLB chunk")
        if chunk_type == CHUNK_JSON:
            gltf = json.loads(chunk.decode("utf-8"))
        elif chunk_type == CHUNK_BIN:
            bin_len = chunk_len
        offset += 8 + chunk_len
    if gltf is None:
        raise ValueError("hiányzó JSON chunk")
    return gltf, bin_len


def audit_glb(path: Path, rig: dict, is_vehicle: bool):
    """Egy GLB auditja. Visszaad egy dict-et eredményekkel és hibalistával."""
    result = {"path": str(path), "exists": True, "errors": [], "warnings": []}
    try:
        gltf, bin_len = parse_glb(path)
    except Exception as exc:  # noqa: BLE001 - audit: minden hiba jelentendő
        result["errors"].append(f"MISSING_ASSET_ERROR: {path} nem parse-olható GLB: {exc}")
        return result
    result["binChunkBytes"] = bin_len
    accessors = gltf.get("accessors", [])
    meshes = gltf.get("meshes", [])
    nodes = gltf.get("nodes", [])
    node_names = [n.get("name", "") for n in nodes]
    result["nodeCount"] = len(nodes)
    result["meshCount"] = len(meshes)
    result["nodeNames"] = node_names

    triangles = 0
    primitives = 0
    primitives_without_uv = 0
    for mesh in meshes:
        for prim in mesh.get("primitives", []):
            primitives += 1
            attrs = prim.get("attributes", {})
            if "TEXCOORD_0" not in attrs:
                primitives_without_uv += 1
            mode = prim.get("mode", 4)  # 4 = TRIANGLES
            if mode != 4:
                continue
            if "indices" in prim:
                triangles += accessors[prim["indices"]].get("count", 0) // 3
            elif "POSITION" in attrs:
                triangles += accessors[attrs["POSITION"]].get("count", 0) // 3
    result["primitives"] = primitives
    result["estimatedTriangles"] = triangles
    result["primitivesWithoutUV"] = primitives_without_uv

    gates = rig.get("qualityGates", {})
    if is_vehicle:
        min_tri = gates.get("minTrianglesPerVehicle", 50000)
        if triangles < min_tri:
            result["errors"].append(
                f"MISSING_ASSET_ERROR: {path.name} háromszögszáma {triangles} < "
                f"kötelező minimum {min_tri} (járművenként 80k-250k a cél)")
        if gates.get("requireUV") and primitives_without_uv:
            result["errors"].append(
                f"MISSING_ASSET_ERROR: {path.name}: {primitives_without_uv} primitív "
                "UV-koordináta (TEXCOORD_0) nélkül")

    # Kötelező + opcionális node-ok a rig-map alapján
    def find_node(spec):
        for name in node_names:
            for pat in spec.get("patterns", []):
                if re.search(pat, name or ""):
                    return name
        return None

    bound, missing = {}, []
    for canonical, spec in rig.get("requiredNodes", {}).items():
        hit = find_node(spec)
        if hit:
            bound[canonical] = hit
        else:
            missing.append(canonical)
    result["boundRequiredNodes"] = bound
    if is_vehicle and missing:
        result["errors"].append(
            f"MISSING_ASSET_ERROR: {path.name}: hiányzó kötelező node-ok: "
            + ", ".join(missing))
    optional_bound = {}
    for canonical, spec in rig.get("optionalNodes", {}).items():
        hit = find_node(spec)
        if hit:
            optional_bound[canonical] = hit
    result["boundOptionalNodes"] = optional_bound

    # Kerék-pivot központosság: a Wheel node meshének POSITION min/max-a
    # alapján a geometria-középpontnak a node-origó közelében kell lennie.
    tol = gates.get("pivotToleranceMeters", 0.05)
    pivot_report = {}
    name_to_node = {n.get("name", ""): n for n in nodes}
    for canonical in ("Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR"):
        actual = bound.get(canonical)
        if not actual:
            continue
        node = name_to_node.get(actual, {})
        mesh_idx = node.get("mesh")
        if mesh_idx is None:
            pivot_report[canonical] = "nincs közvetlen mesh a node-on (gyerek-node?)"
            continue
        centers = []
        for prim in meshes[mesh_idx].get("primitives", []):
            pos_idx = prim.get("attributes", {}).get("POSITION")
            if pos_idx is None:
                continue
            acc = accessors[pos_idx]
            mn, mx = acc.get("min"), acc.get("max")
            if mn and mx:
                centers.append([(a + b) / 2.0 for a, b in zip(mn, mx)])
        if centers:
            cx = sum(c[0] for c in centers) / len(centers)
            cy = sum(c[1] for c in centers) / len(centers)
            cz = sum(c[2] for c in centers) / len(centers)
            offset = (cx ** 2 + cy ** 2 + cz ** 2) ** 0.5
            pivot_report[canonical] = {
                "centerOffsetMeters": round(offset, 4),
                "ok": offset <= tol,
            }
            if offset > tol:
                result["warnings"].append(
                    f"{path.name}: {canonical} pivot {offset:.3f} m-rel el van csúszva "
                    f"a geometria-középponttól (tűrés {tol} m) — a loader újraszámolja "
                    "a bounding-box centrumot, de a modell javítandó")
    result["wheelPivots"] = pivot_report

    exts = gltf.get("extensionsUsed", [])
    result["extensionsUsed"] = exts
    for ext in ("KHR_draco_mesh_compression", "EXT_meshopt_compression"):
        if ext in exts:
            result["warnings"].append(
                f"{path.name}: {ext} tömörítés — a böngészős beépített GLB-loader "
                "nem dekódolja; exportáld tömörítetlenül vagy használd a PC-natív "
                "pipeline-t (lásd ARCHITECTURE.md)")
    return result


def audit_pbr_set(root: Path, rel: str):
    folder = root / rel
    entry = {"path": rel, "exists": folder.is_dir(), "channels": {}, "errors": []}
    if not folder.is_dir():
        entry["errors"].append(f"MISSING_ASSET_ERROR: hiányzó PBR mappa: {rel}/")
        return entry
    files = [p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in IMAGE_EXTS]
    for channel, pat in PBR_CHANNEL_PATTERNS.items():
        hits = [p.name for p in files if pat.search(p.name)]
        entry["channels"][channel] = hits
        if not hits:
            entry["errors"].append(
                f"MISSING_ASSET_ERROR: {rel}/ — hiányzó {channel} csatorna "
                "(albedo + normal + ORM kötelező, 2K-4K)")
    return entry


def main(argv=None):
    ap = argparse.ArgumentParser(description="APEX asset-validátor")
    ap.add_argument("--root", default=".", help="projekt gyökér (assets/ szülője)")
    ap.add_argument("--rig-map", default=None, help="vehicle_rig_map.json útvonala")
    ap.add_argument("--report", default=None, help="jelentés útvonala")
    args = ap.parse_args(argv)

    root = Path(args.root).resolve()
    rig_path = Path(args.rig_map) if args.rig_map else root / "vehicle_rig_map.json"
    if not rig_path.is_file():
        print(f"MISSING_ASSET_ERROR: rig-map nem található: {rig_path}", file=sys.stderr)
        return 2
    rig = json.loads(rig_path.read_text(encoding="utf-8"))
    contract = rig.get("assetContract", {})

    report = {"tool": "apex-verify-assets/1.0", "root": str(root),
              "vehicles": [], "characters": [], "props": [],
              "pbrSets": [], "portraits": [], "hdri": [], "errors": []}

    def audit_models(key, is_vehicle):
        for rel in contract.get(key, []):
            path = root / rel
            if not path.is_file():
                entry = {"path": rel, "exists": False,
                         "errors": [f"MISSING_ASSET_ERROR: hiányzó kötelező asset: {rel}"]}
            else:
                entry = audit_glb(path, rig, is_vehicle)
                entry["path"] = rel
            report[key].append(entry)
            report["errors"].extend(entry.get("errors", []))

    audit_models("vehicles", is_vehicle=True)
    audit_models("characters", is_vehicle=False)
    audit_models("props", is_vehicle=False)

    for rel in contract.get("pbrSets", []):
        entry = audit_pbr_set(root, rel)
        report["pbrSets"].append(entry)
        report["errors"].extend(entry["errors"])

    for key in ("portraits", "hdri"):
        for rel in contract.get(key, []):
            exists = (root / rel).is_file()
            entry = {"path": rel, "exists": exists, "errors": []}
            if not exists:
                entry["errors"].append(f"MISSING_ASSET_ERROR: hiányzó kötelező asset: {rel}")
            report[key].append(entry)
            report["errors"].extend(entry["errors"])

    report["summary"] = {
        "totalErrors": len(report["errors"]),
        "status": "PASS" if not report["errors"] else "FAIL",
        "note": ("A hiányzó assetek nem helyettesítődnek procedurális geometriával. "
                 "A böngészős prototípus a beépített autókat csak a játékos "
                 "kifejezett menüválasztásával használja; lásd ARCHITECTURE.md."),
    }
    report_path = Path(args.report) if args.report else root / "asset_audit_report.json"
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n",
                           encoding="utf-8")
    for err in report["errors"]:
        print(err, file=sys.stderr)
    print(f"Asset-audit: {report['summary']['status']} "
          f"({len(report['errors'])} hiba) -> {report_path}")
    return 0 if not report["errors"] else 1


if __name__ == "__main__":
    sys.exit(main())
