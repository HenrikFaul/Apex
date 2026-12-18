# Iterációs napló — Godot változat

## 2026-12-18 — indítás
- Cél: böngészős változat teljes tartalmának átvitele natív Windows buildbe.
- Mérés: Godot 4.8 stable headless import; első körben minden GLB hibázott
  (KHR_mesh_quantization nem támogatott) → dequantize 156/156 modell,
  import hiba nélkül.
- Headless verseny-teszt: Las Vegas pálya felépül (6314 m spline),
  11 AI LOD autó, játékos autó betölt.
- Caveat: Windows/GPU teszt Vale gépén; screenshot headlessben nem készült.
- Következő: Vale visszajelzése alapján grafika/fizika finomítás,
  Monaco/Abu Dhabi landmarkok a gyártási lánc tervei alapján,
  hang, kormány-támogatás, boxkiállás, telemetria-HUD bővítés.
