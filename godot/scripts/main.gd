extends Node3D
## APEX Motorsport — Godot 4 Windows változat.
## Menü, garázs (78 GLB autó), pályaválasztás (28 pálya), Las Vegas cinematic
## környezet, arcade fizika, AI mezőny LOD modellekkel, magyar HUD.
## Minden asset relatív útvonalról töltődik (F:\ApexMotorsport_Godot\).

const TRACKS_PATH := "res://data/tracks.json"
const CARS_PATH := "res://data/cars.json"

var tracks: Array = []
var cars: Array = []
var sel_track := 0
var sel_car := 0
var ui: CanvasLayer
var menu_root: Control
var hud_root: Control
var hud_speed: Label
var hud_info: Label
var hud_tower: Label
var world: Node3D
var curve: Curve3D
var curve_len := 1.0
var player: Node3D
var player_vel := 0.0
var player_heading := 0.0
var player_s := 0.0
var lap := 1
var race_time := 0.0
var racing := false
var ai_cars: Array = []  # {node, s, speed, offset, name}
var cam: Camera3D
var cam_mode := 0
var wheels: Array = []
var steer_wheels: Array = []
var rng := RandomNumberGenerator.new()

func _ready() -> void:
	rng.seed = 20261218
	_load_data()
	_build_environment()
	_build_ui()
	_show_menu()
	# CLI: --apex-track=las-vegas --apex-car=0 --apex-race (teszteléshez)
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--apex-track="):
			var id := a.trim_prefix("--apex-track=")
			for i in tracks.size():
				if tracks[i].get("id", "") == id:
					sel_track = i
		if a == "--apex-race":
			start_race()

func _load_data() -> void:
	var f := FileAccess.open(TRACKS_PATH, FileAccess.READ)
	if f:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			tracks = d.get("tracks", [])
	# Neon City: a böngészős változat 29. pályája, itt is megmarad.
	tracks.append({"id": "alpenring", "name": "APEX Alpenring", "city": "Alpok",
		"country": "Fiktív", "length_km": 4.9, "type": "állandó", "time_of_day": "aranyóra",
		"control_points": [[0.2,0.15],[0.55,0.08],[0.85,0.25],[0.78,0.55],[0.9,0.8],[0.55,0.9],[0.25,0.78],[0.1,0.45]]})
	tracks.append({"id": "neon-city", "name": "Neon City", "city": "Neon City",
		"country": "Fiktív", "length_km": 4.2, "type": "utcai", "time_of_day": "éjszaka",
		"control_points": [[0.15,0.2],[0.45,0.1],[0.8,0.18],[0.9,0.45],[0.7,0.6],[0.85,0.85],[0.5,0.92],[0.2,0.8],[0.08,0.5]]})
	var f2 := FileAccess.open(CARS_PATH, FileAccess.READ)
	if f2:
		var d2 = JSON.parse_string(f2.get_as_text())
		if d2 is Array:
			cars = d2
	for i in tracks.size():
		if tracks[i].get("id", "") == "las-vegas":
			sel_track = i
	for i in cars.size():
		if str(cars[i].get("file", "")) == "porsche-992-gt3r.glb":
			sel_car = i
	print("[APEX] pályák: ", tracks.size(), " autók: ", cars.size())

# ---------------------------------------------------------------- környezet
func _build_environment() -> void:
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.015, 0.02, 0.06)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.35, 0.4, 0.6)
	env.ambient_light_energy = 0.55
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.55
	env.glow_strength = 0.9
	env.fog_enabled = true
	env.fog_light_color = Color(0.05, 0.05, 0.12)
	env.fog_density = 0.0016
	env.ssao_enabled = true
	env.ssr_enabled = true
	env.sdfgi_enabled = true
	we.environment = env
	add_child(we)
	var moon := DirectionalLight3D.new()
	moon.light_color = Color(0.75, 0.82, 1.0)
	moon.light_energy = 0.7
	moon.shadow_enabled = true
	moon.rotation_degrees = Vector3(-52, -35, 0)
	add_child(moon)
	cam = Camera3D.new()
	cam.fov = 68.0
	cam.far = 4000.0
	add_child(cam)
	cam.position = Vector3(0, 30, 60)

# ---------------------------------------------------------------- UI
func _label(text: String, size: int, color := Color.WHITE) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	return l

func _button(text: String) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(420, 54)
	b.add_theme_font_size_override("font_size", 26)
	return b

func _build_ui() -> void:
	ui = CanvasLayer.new()
	add_child(ui)
	menu_root = Control.new()
	menu_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	ui.add_child(menu_root)
	hud_root = Control.new()
	hud_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud_root.visible = false
	ui.add_child(hud_root)
	hud_speed = _label("", 64)
	hud_speed.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	hud_speed.position = Vector2(-360, -140)
	hud_root.add_child(hud_speed)
	hud_info = _label("", 30)
	hud_info.position = Vector2(28, 22)
	hud_root.add_child(hud_info)
	hud_tower = _label("", 22, Color(1, 0.85, 0.4))
	hud_tower.position = Vector2(28, 130)
	hud_root.add_child(hud_tower)
	var help := _label("WASD / nyilak: vezetés · C: kamera · R: vissza a pályára · Esc: menü", 20, Color(0.8, 0.85, 0.95))
	help.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	help.position = Vector2(28, -44)
	hud_root.add_child(help)

func _clear_menu() -> void:
	for c in menu_root.get_children():
		c.queue_free()

func _bg() -> void:
	var tex := TextureRect.new()
	tex.set_anchors_preset(Control.PRESET_FULL_RECT)
	tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	var p := "res://assets/backgrounds/bg1.webp"
	if ResourceLoader.exists(p):
		tex.texture = load(p)
	menu_root.add_child(tex)
	var dim := ColorRect.new()
	dim.color = Color(0, 0, 0, 0.45)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	menu_root.add_child(dim)

func _show_menu() -> void:
	racing = false
	hud_root.visible = false
	menu_root.visible = true
	_clear_menu()
	_bg()
	var vb := VBoxContainer.new()
	vb.position = Vector2(90, 80)
	vb.add_theme_constant_override("separation", 16)
	menu_root.add_child(vb)
	vb.add_child(_label("APEX MOTORSPORT", 84, Color(1, 0.35, 0.15)))
	vb.add_child(_label("Cinematikus autószimulátor — Godot 4 Windows változat", 28, Color(0.9, 0.92, 1)))
	var t: Dictionary = tracks[sel_track] if tracks.size() > 0 else {}
	var c: Dictionary = cars[sel_car] if cars.size() > 0 else {}
	vb.add_child(_label("Pálya: %s (%s) · Autó: %s" % [t.get("name", "?"), t.get("city", ""), c.get("name", "?")], 26, Color(1, 0.8, 0.35)))
	var b1 := _button("🏁  VERSENY")
	b1.pressed.connect(start_race)
	vb.add_child(b1)
	var b2 := _button("🗺  PÁLYAVÁLASZTÁS (%d pálya)" % tracks.size())
	b2.pressed.connect(_show_tracks)
	vb.add_child(b2)
	var b3 := _button("🚗  GARÁZS (%d autó)" % cars.size())
	b3.pressed.connect(_show_garage)
	vb.add_child(b3)
	var b4 := _button("⚙  BEÁLLÍTÁSOK")
	b4.pressed.connect(_show_settings)
	vb.add_child(b4)
	var b5 := _button("©  KREDITEK")
	b5.pressed.connect(_show_credits)
	vb.add_child(b5)

func _scroll_list(title: String, rows: Array, on_pick: Callable) -> void:
	_clear_menu()
	_bg()
	var vb := VBoxContainer.new()
	vb.set_anchors_preset(Control.PRESET_FULL_RECT)
	vb.add_theme_constant_override("separation", 10)
	menu_root.add_child(vb)
	vb.add_child(_label(title, 52, Color(1, 0.35, 0.15)))
	var sc := ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(sc)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sc.add_child(list)
	for i in rows.size():
		var b := _button(rows[i])
		b.custom_minimum_size = Vector2(1100, 46)
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		var idx := i
		b.pressed.connect(func() -> void: on_pick.call(idx))
		list.add_child(b)
	var back := _button("← VISSZA")
	back.pressed.connect(_show_menu)
	vb.add_child(back)

func _show_tracks() -> void:
	var rows: Array = []
	for t in tracks:
		rows.append("%s — %s, %s · %.2f km · %s · %s" % [t.get("name", "?"), t.get("city", ""), t.get("country", ""), float(t.get("length_km", 0)), t.get("type", ""), t.get("time_of_day", "")])
	_scroll_list("PÁLYAVÁLASZTÁS", rows, func(i: int) -> void:
		sel_track = i
		_show_menu())

func _show_garage() -> void:
	var rows: Array = []
	for c in cars:
		rows.append("[%s] %s — %s · %s · %d háromszög" % [c.get("category", ""), c.get("name", "?"), c.get("author", ""), c.get("license", ""), int(c.get("triangles", 0))])
	_scroll_list("GARÁZS — %d AUTÓ" % cars.size(), rows, func(i: int) -> void:
		sel_car = i
		_show_menu())

func _show_settings() -> void:
	_scroll_list("BEÁLLÍTÁSOK", [
		"Grafika: Forward+ (Vulkan), ACES tone mapping, glow, SSAO, SSR, SDFGI",
		"Felbontás: 1920×1080, teljes képernyő (project.godot-ban állítható)",
		"Irányítás: WASD / nyilak, C kamera, R visszaállítás, Esc menü",
		"Fizika: 120 Hz, arcade modell spline-ütközéssel",
	], func(_i: int) -> void: _show_menu())

func _show_credits() -> void:
	var rows: Array = ["Sketchfab modellek: CC BY / CC BY-NC-SA, szerzőmegjelöléssel, nem kereskedelmi használat.",
		"F1 modellek: Vale gyűjteménye, ismeretlen licenc — csak nem kereskedelmi.",
		"Részletek: ASSETS_LICENSES.md a projekt gyökerében."]
	for c in cars:
		rows.append("%s — %s (%s)" % [c.get("name", "?"), c.get("author", ""), c.get("license", "")])
	_scroll_list("KREDITEK", rows, func(_i: int) -> void: _show_menu())

# ---------------------------------------------------------------- pályaépítés
func _mat(color: Color, rough := 0.85, emission := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = rough
	if emission > 0.0:
		m.emission_enabled = true
		m.emission = color
		m.emission_energy_multiplier = emission
	return m

func _box(parent: Node3D, pos: Vector3, size: Vector3, mat: Material, rot_y := 0.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	bm.material = mat
	mi.mesh = bm
	mi.position = pos
	mi.rotation.y = rot_y
	parent.add_child(mi)
	return mi

func _window_texture(base: Color, lit: Color) -> ImageTexture:
	var img := Image.create(128, 256, false, Image.FORMAT_RGB8)
	img.fill(base)
	for y in range(6, 250, 14):
		for x in range(6, 122, 12):
			if rng.randf() < 0.62:
				var c := lit * rng.randf_range(0.5, 1.25)
				for dy in 8:
					for dx in 7:
						img.set_pixel(x + dx, y + dy, c)
	return ImageTexture.create_from_image(img)

func _build_track(t: Dictionary) -> void:
	if world:
		world.queue_free()
	world = Node3D.new()
	add_child(world)
	var pts: Array = t.get("control_points", [])
	var scale_m := clampf(float(t.get("length_km", 4.0)) * 1000.0 * 0.45, 900.0, 5200.0)
	curve = Curve3D.new()
	for p in pts:
		curve.add_point(_pt(p, scale_m))
	if pts.size() > 0:
		curve.add_point(_pt(pts[0], scale_m))
	curve.bake_interval = 4.0
	curve_len = curve.get_baked_length()
	var width := 11.0 if str(t.get("type", "")).contains("utcai") else 13.0
	if t.get("id", "") == "daytona":
		width = 18.0
	# aszfalt-szalag + rázókő + fal
	var samples := int(curve_len / 8.0)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var asphalt := _mat(Color(0.055, 0.055, 0.065), 0.55)
	for i in samples:
		var s0 := curve_len * float(i) / samples
		var s1 := curve_len * float(i + 1) / samples
		var a := _frame(s0)
		var b := _frame(s1)
		var l0: Vector3 = a[0] - a[1] * width * 0.5
		var r0: Vector3 = a[0] + a[1] * width * 0.5
		var l1: Vector3 = b[0] - b[1] * width * 0.5
		var r1: Vector3 = b[0] + b[1] * width * 0.5
		for v in [l0, r0, l1, r0, r1, l1]:
			st.set_normal(Vector3.UP)
			st.add_vertex(v + Vector3(0, 0.02, 0))
	var road := MeshInstance3D.new()
	road.mesh = st.commit()
	road.material_override = asphalt
	world.add_child(road)
	# talaj
	var ground := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(scale_m * 3.2, scale_m * 3.2)
	pm.material = _mat(Color(0.03, 0.045, 0.035), 1.0)
	ground.mesh = pm
	ground.position.y = -0.25
	world.add_child(ground)
	# falak, rázókő, lámpák, lelátó a spline mentén (instancing jelleggel, kevés node)
	var wall_mat := _mat(Color(0.75, 0.78, 0.82), 0.6)
	var red_mat := _mat(Color(0.85, 0.08, 0.06), 0.6)
	var lamp_mat := _mat(Color(1, 0.9, 0.7), 0.3, 2.2)
	for i in range(0, samples, 2):
		var s := curve_len * float(i) / samples
		var fr := _frame(s)
		var pos: Vector3 = fr[0]
		var side: Vector3 = fr[1]
		var yaw := atan2(fr[2].x, fr[2].z)
		for sgn in [-1.0, 1.0]:
			_box(world, pos + side * sgn * (width * 0.5 + 1.6) + Vector3(0, 0.55, 0),
				Vector3(0.5, 1.1, 16.5), wall_mat if i % 4 == 0 else red_mat, yaw)
		if i % 10 == 0:
			for sgn in [-1.0, 1.0]:
				var lp: Vector3 = pos + side * sgn * (width * 0.5 + 4.0)
				_box(world, lp + Vector3(0, 5, 0), Vector3(0.25, 10, 0.25), wall_mat)
				_box(world, lp + Vector3(0, 10.2, 0), Vector3(1.6, 0.3, 0.6), lamp_mat, yaw)
	# rajtgép + lelátó + boxépület a rajtnál
	var f0 := _frame(0.0)
	_box(world, f0[0] + Vector3(0, 7, 0), Vector3(width + 6, 0.8, 0.8), _mat(Color(0.1, 0.1, 0.12)), atan2(f0[2].x, f0[2].z))
	for k in 5:
		var lamp := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.42
		sm.height = 0.84
		sm.material = _mat(Color(1, 0.1, 0.05), 0.3, 2.5)
		lamp.mesh = sm
		lamp.position = f0[0] + f0[1] * (float(k) - 2.0) * 1.6 + Vector3(0, 6.2, 0)
		world.add_child(lamp)
	_grandstand(f0[0] - f0[1] * (width * 0.5 + 22.0), atan2(f0[2].x, f0[2].z))
	_box(world, f0[0] + f0[1] * (width * 0.5 + 20.0) + Vector3(0, 6, 0), Vector3(14, 12, 90),
		_mat(Color(0.12, 0.13, 0.18), 0.7), atan2(f0[2].x, f0[2].z))
	var night := str(t.get("time_of_day", "")).contains("éjszaka") or str(t.get("time_of_day", "")).contains("alkony")
	if t.get("id", "") in ["las-vegas", "neon-city", "singapore", "baku", "monaco", "miami", "jeddah", "abu-dhabi"] or night:
		_build_city(t, width)
	else:
		_build_nature(width)
	print("[APEX] pálya kész: ", t.get("name", "?"), " hossz(m): ", int(curve_len))

func _pt(p: Variant, scale_m: float) -> Vector3:
	if p is Dictionary:
		return Vector3((float(p.get("x", 0.5)) - 0.5) * scale_m, 0, -(float(p.get("y", 0.5)) - 0.5) * scale_m)
	return Vector3((float(p[0]) - 0.5) * scale_m, 0, -(float(p[1]) - 0.5) * scale_m)

func _frame(s: float) -> Array:
	var ss := fposmod(s, curve_len)
	var pos := curve.sample_baked(ss)
	var ahead := curve.sample_baked(fposmod(ss + 6.0, curve_len))
	var fwd := (ahead - pos)
	fwd.y = 0
	fwd = fwd.normalized() if fwd.length() > 0.01 else Vector3.FORWARD
	var side := Vector3(-fwd.z, 0, fwd.x)
	return [pos, side, fwd]

func _grandstand(pos: Vector3, yaw: float) -> void:
	var crowd_tex := _window_texture(Color(0.16, 0.16, 0.2), Color(0.95, 0.75, 0.55))
	var cm := StandardMaterial3D.new()
	cm.albedo_texture = crowd_tex
	cm.emission_enabled = true
	cm.emission_texture = crowd_tex
	cm.emission = Color(0.6, 0.55, 0.5)
	var g := Node3D.new()
	g.position = pos
	g.rotation.y = yaw
	world.add_child(g)
	for row in 6:
		_box(g, Vector3(0, 1.5 + row * 1.1, -row * 1.6), Vector3(70, 1.0, 1.8), cm)
	_box(g, Vector3(0, 10.5, -6), Vector3(74, 0.5, 14), _mat(Color(0.85, 0.1, 0.08), 0.5, 0.35))

func _build_city(t: Dictionary, width: float) -> void:
	# Las Vegas / városi cinematic környezet a gyártási lánc alapján:
	# hotel-tornyok skin-variánsokkal, Sphere LED, szökőkút, pálmák, neon.
	var skins: Array = []
	var palettes := [[Color(0.05,0.05,0.09), Color(1,0.8,0.45)], [Color(0.04,0.07,0.12), Color(0.55,0.8,1)],
		[Color(0.1,0.04,0.05), Color(1,0.45,0.3)], [Color(0.08,0.07,0.03), Color(1,0.9,0.55)],
		[Color(0.03,0.09,0.08), Color(0.5,1,0.85)]]
	for p in palettes:
		var m := StandardMaterial3D.new()
		var tex := _window_texture(p[0], p[1])
		m.albedo_texture = tex
		m.emission_enabled = true
		m.emission_texture = tex
		m.emission = Color(1, 1, 1)
		m.emission_energy_multiplier = 0.85
		m.roughness = 0.35
		skins.append(m)
	var neon_colors := [Color(1,0.2,0.5), Color(0.2,0.9,1), Color(1,0.65,0.1), Color(0.6,0.3,1), Color(0.2,1,0.55)]
	var steps := int(curve_len / 42.0)
	for i in steps:
		var s := curve_len * float(i) / steps
		var fr := _frame(s)
		for sgn in [-1.0, 1.0]:
			if rng.randf() < 0.18:
				continue
			var dist := width * 0.5 + rng.randf_range(16.0, 85.0)
			var h := rng.randf_range(28.0, 130.0)
			var w := rng.randf_range(16.0, 34.0)
			var pos: Vector3 = fr[0] + fr[1] * sgn * dist + Vector3(0, h * 0.5, 0)
			_box(world, pos, Vector3(w, h, w), skins[rng.randi() % skins.size()], rng.randf() * TAU)
			# neon tetőszegély
			_box(world, pos + Vector3(0, h * 0.5 + 0.4, 0), Vector3(w + 0.6, 0.7, w + 0.6),
				_mat(neon_colors[rng.randi() % neon_colors.size()], 0.3, 2.4), 0.0)
	# Sphere LED-gömb
	var fr2 := _frame(curve_len * 0.32)
	var sphere := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 46.0
	sm.height = 92.0
	sm.radial_segments = 48
	sm.rings = 24
	var led := StandardMaterial3D.new()
	var led_tex := _window_texture(Color(0.02, 0.03, 0.14), Color(0.35, 0.75, 1.0))
	led.albedo_texture = led_tex
	led.emission_enabled = true
	led.emission_texture = led_tex
	led.emission = Color(0.7, 0.9, 1.0)
	led.emission_energy_multiplier = 1.6
	sm.material = led
	sphere.mesh = sm
	sphere.position = fr2[0] + fr2[1] * (width * 0.5 + 120.0) + Vector3(0, 40, 0)
	sphere.name = "SphereLED"
	world.add_child(sphere)
	# Bellagio-jellegű szökőkút: vízgyűrű + világító vízsugarak
	var fr3 := _frame(curve_len * 0.58)
	var pool_c: Vector3 = fr3[0] - fr3[1] * (width * 0.5 + 55.0)
	var pool := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 34.0
	cm.bottom_radius = 34.0
	cm.height = 0.6
	cm.material = _mat(Color(0.05, 0.25, 0.45), 0.12, 0.5)
	pool.mesh = cm
	pool.position = pool_c + Vector3(0, 0.3, 0)
	world.add_child(pool)
	var jet_mat := _mat(Color(0.75, 0.92, 1.0), 0.2, 1.8)
	for ring in 3:
		var n := 10 + ring * 8
		for k in n:
			var ang := TAU * float(k) / n
			var r := 6.0 + ring * 10.0
			var h := 16.0 - ring * 4.0
			_box(world, pool_c + Vector3(cos(ang) * r, h * 0.5, sin(ang) * r), Vector3(0.35, h, 0.35), jet_mat)
	# pálmák MultiMesh-szel
	var palm_mm := MultiMesh.new()
	palm_mm.transform_format = MultiMesh.TRANSFORM_3D
	var trunk := CylinderMesh.new()
	trunk.top_radius = 0.16
	trunk.bottom_radius = 0.28
	trunk.height = 7.0
	trunk.material = _mat(Color(0.32, 0.22, 0.13), 0.95)
	palm_mm.mesh = trunk
	var palm_count := int(curve_len / 26.0) * 2
	palm_mm.instance_count = palm_count
	var idx := 0
	for i in int(curve_len / 26.0):
		var fr := _frame(curve_len * float(i) / maxf(1.0, curve_len / 26.0))
		for sgn in [-1.0, 1.0]:
			if idx >= palm_count:
				break
			var pos: Vector3 = fr[0] + fr[1] * sgn * (width * 0.5 + 7.5) + Vector3(0, 3.5, 0)
			palm_mm.set_instance_transform(idx, Transform3D(Basis(Vector3.RIGHT, sgn * 0.06), pos))
			idx += 1
	var palms := MultiMeshInstance3D.new()
	palms.multimesh = palm_mm
	world.add_child(palms)
	var crown_mm := MultiMesh.new()
	crown_mm.transform_format = MultiMesh.TRANSFORM_3D
	var crown := SphereMesh.new()
	crown.radius = 2.3
	crown.height = 2.2
	crown.material = _mat(Color(0.06, 0.32, 0.12), 0.9)
	crown_mm.mesh = crown
	crown_mm.instance_count = palm_count
	idx = 0
	for i in int(curve_len / 26.0):
		var fr := _frame(curve_len * float(i) / maxf(1.0, curve_len / 26.0))
		for sgn in [-1.0, 1.0]:
			if idx >= palm_count:
				break
			var pos: Vector3 = fr[0] + fr[1] * sgn * (width * 0.5 + 7.5) + Vector3(0, 7.4, 0)
			crown_mm.set_instance_transform(idx, Transform3D(Basis(), pos))
			idx += 1
	var crowns := MultiMeshInstance3D.new()
	crowns.multimesh = crown_mm
	world.add_child(crowns)

func _build_nature(width: float) -> void:
	var tree_mm := MultiMesh.new()
	tree_mm.transform_format = MultiMesh.TRANSFORM_3D
	var cone := CylinderMesh.new()
	cone.top_radius = 0.1
	cone.bottom_radius = 2.2
	cone.height = 9.0
	cone.material = _mat(Color(0.05, 0.26, 0.1), 0.95)
	tree_mm.mesh = cone
	var count := int(curve_len / 14.0) * 2
	tree_mm.instance_count = count
	var idx := 0
	for i in int(curve_len / 14.0):
		var fr := _frame(curve_len * float(i) / maxf(1.0, curve_len / 14.0))
		for sgn in [-1.0, 1.0]:
			if idx >= count:
				break
			var dist := width * 0.5 + rng.randf_range(12.0, 70.0)
			var pos: Vector3 = fr[0] + fr[1] * sgn * dist + Vector3(0, 4.5, 0)
			var sc := rng.randf_range(0.8, 1.7)
			tree_mm.set_instance_transform(idx, Transform3D(Basis().scaled(Vector3(sc, sc, sc)), pos))
			idx += 1
	var trees := MultiMeshInstance3D.new()
	trees.multimesh = tree_mm
	world.add_child(trees)

# ---------------------------------------------------------------- autók
func _car_path(c: Dictionary, lod: bool) -> String:
	var file := str(c.get("file", ""))
	if file.begins_with("f1/"):
		return "res://assets/models/%s/%s" % ["f1-lod" if lod else "f1", file.trim_prefix("f1/")]
	return "res://assets/models/%s/%s" % ["sketchfab-lod" if lod else "sketchfab", file]

func _load_car(c: Dictionary, lod: bool, target_len := 4.9) -> Node3D:
	var path := _car_path(c, lod)
	var holder := Node3D.new()
	add_child(holder)
	if ResourceLoader.exists(path):
		var scene = load(path)
		if scene is PackedScene:
			var inst: Node3D = scene.instantiate()
			holder.add_child(inst)
			_normalize_car(holder, inst, target_len)
			return holder
	# fallback: jelölt doboz, explicit hibajelzéssel
	push_error("MISSING_ASSET_ERROR: " + path)
	_box(holder, Vector3(0, 0.55, 0), Vector3(1.9, 0.7, 4.6), _mat(Color(0.9, 0.15, 0.1), 0.35))
	_box(holder, Vector3(0, 1.05, -0.2), Vector3(1.5, 0.55, 2.0), _mat(Color(0.08, 0.08, 0.1), 0.3))
	return holder

func _aabb_of(node: Node) -> AABB:
	var result := AABB()
	var first := true
	var stack: Array = [node]
	while stack.size() > 0:
		var n: Node = stack.pop_back()
		if n is MeshInstance3D:
			var mi := n as MeshInstance3D
			var box: AABB = mi.global_transform * mi.get_aabb()
			if first:
				result = box
				first = false
			else:
				result = result.merge(box)
		for ch in n.get_children():
			stack.append(ch)
	return result

func _normalize_car(holder: Node3D, inst: Node3D, target_len: float) -> void:
	# skálázás osztályhosszra, földre ültetés, hossztengely Z irányba
	var box := _aabb_of(inst)
	if box.size.length() < 0.0001:
		return
	var longest := maxf(box.size.x, maxf(box.size.y, box.size.z))
	var sc := target_len / longest
	inst.scale = Vector3.ONE * sc
	if box.size.x > box.size.z:
		inst.rotation.y = PI * 0.5
	box = _aabb_of(inst)
	var center := box.get_center()
	inst.position -= Vector3(center.x, box.position.y, center.z)

func _collect_wheels(node: Node) -> void:
	wheels.clear()
	steer_wheels.clear()
	var stack: Array = [node]
	while stack.size() > 0:
		var n: Node = stack.pop_back()
		var nm := n.name.to_lower()
		if n is Node3D and ("wheel" in nm or "tire" in nm or "tyre" in nm):
			wheels.append(n)
			if "fl" in nm or "fr" in nm or "front" in nm or "_f" in nm:
				steer_wheels.append(n)
		for ch in n.get_children():
			stack.append(ch)

# ---------------------------------------------------------------- verseny
func start_race() -> void:
	if tracks.is_empty() or cars.is_empty():
		return
	menu_root.visible = false
	hud_root.visible = true
	var t: Dictionary = tracks[sel_track]
	_build_track(t)
	if player:
		player.queue_free()
	var cat := str(cars[sel_car].get("category", ""))
	var tlen := 5.6 if cat.contains("Formula") else (5.3 if cat.contains("NASCAR") else 4.9)
	player = _load_car(cars[sel_car], false, tlen)
	_collect_wheels(player)
	var f0 := _frame(0.0)
	player.position = f0[0] + Vector3(0, 0.05, 0)
	player_heading = atan2(f0[2].x, f0[2].z)
	player.rotation.y = player_heading
	player_vel = 0.0
	player_s = 0.0
	lap = 1
	race_time = 0.0
	# AI mezőny: azonos kategória LOD modelljei, ha nincs elég, bármelyik
	for a in ai_cars:
		(a["node"] as Node).queue_free()
	ai_cars.clear()
	var pool: Array = []
	for i in cars.size():
		if i != sel_car and str(cars[i].get("category", "")) == cat:
			pool.append(i)
	if pool.size() < 11:
		for i in cars.size():
			if i != sel_car and not pool.has(i):
				pool.append(i)
	var names := ["K. Piastri", "T. Keller", "M. Costa", "L. Moretti", "J. Terama", "A. Beinder",
		"R. Jeffen", "R. Gork", "I. Martin", "G. Judge", "S. Nionza"]
	for k in 11:
		var ci: int = pool[k % pool.size()]
		var node := _load_car(cars[ci], true, tlen)
		ai_cars.append({"node": node, "s": 18.0 + k * 14.0, "speed": rng.randf_range(38.0, 52.0),
			"offset": rng.randf_range(-3.2, 3.2), "name": names[k], "lap": 1})
	racing = true
	print("[APEX] verseny indul: ", t.get("name", "?"), " autó: ", cars[sel_car].get("name", "?"),
		" kerekek: ", wheels.size(), " AI: ", ai_cars.size())

func _nearest_s(pos: Vector3) -> float:
	# durva keresés a baked pontokon (tesztbarát, elég arcade fizikához)
	var best := player_s
	var best_d := 1e18
	var baked := curve.get_baked_points()
	var step := maxi(1, baked.size() / 400)
	for i in range(0, baked.size(), step):
		var d := pos.distance_squared_to(baked[i])
		if d < best_d:
			best_d = d
			best = curve_len * float(i) / float(baked.size())
	return best

func _physics_process(delta: float) -> void:
	if not racing or player == null:
		return
	race_time += delta
	var throttle := 0.0
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		throttle += 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		throttle -= 0.65
	var steer := 0.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		steer += 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		steer -= 1.0
	if Input.is_key_pressed(KEY_ESCAPE):
		_show_menu()
		return
	if Input.is_key_pressed(KEY_R):
		var fr := _frame(player_s)
		player.position = fr[0] + Vector3(0, 0.05, 0)
		player_heading = atan2(fr[2].x, fr[2].z)
		player_vel = 0.0
	var max_speed := 92.0  # ~331 km/h
	player_vel = clampf(player_vel + throttle * 26.0 * delta - player_vel * 0.22 * delta, -14.0, max_speed)
	if throttle == 0.0:
		player_vel = move_toward(player_vel, 0.0, 6.0 * delta)
	var steer_power := steer * clampf(absf(player_vel) / 28.0, 0.0, 1.0) * 1.15
	player_heading += steer_power * delta * signf(player_vel if player_vel != 0.0 else 1.0)
	var fwd := Vector3(sin(player_heading), 0, cos(player_heading))
	player.position += fwd * player_vel * delta
	player.position.y = 0.05
	player.rotation.y = player_heading
	player.rotation.z = -steer * clampf(absf(player_vel) / 90.0, 0.0, 1.0) * 0.045
	# pálya-ütközés: spline-távolság alapján falnál lassítás + visszapattintás
	var prev_s := player_s
	player_s = _nearest_s(player.position)
	var fr2 := _frame(player_s)
	var lateral: float = (player.position - fr2[0]).dot(fr2[1])
	if absf(lateral) > 7.5:
		player.position = fr2[0] + fr2[1] * signf(lateral) * 7.5 + Vector3(0, 0.05, 0)
		player_vel *= 0.55
	if prev_s > curve_len * 0.85 and player_s < curve_len * 0.15:
		lap += 1
	# kerekek
	for w in wheels:
		(w as Node3D).rotate_x(player_vel * delta / 0.36)
	for w in steer_wheels:
		(w as Node3D).rotation.y = steer * 0.42
	# AI spline-követés
	for a in ai_cars:
		var target: float = a["speed"]
		a["s"] = fposmod(float(a["s"]) + target * delta, curve_len)
		var fr := _frame(float(a["s"]))
		var node: Node3D = a["node"]
		node.position = fr[0] + fr[1] * float(a["offset"]) + Vector3(0, 0.05, 0)
		node.rotation.y = atan2(fr[2].x, fr[2].z)
	_update_camera(delta)
	_update_hud()

func _update_camera(delta: float) -> void:
	if Input.is_key_pressed(KEY_C):
		cam_mode = (cam_mode + 1) % 3
	var fwd := Vector3(sin(player_heading), 0, cos(player_heading))
	var target: Vector3
	var look: Vector3
	match cam_mode:
		0:  # chase
			target = player.position - fwd * 11.5 + Vector3(0, 4.2, 0)
			look = player.position + fwd * 14.0 + Vector3(0, 1.2, 0)
		1:  # cockpit
			target = player.position + fwd * 0.4 + Vector3(0, 1.15, 0)
			look = player.position + fwd * 30.0 + Vector3(0, 0.9, 0)
		_:  # TV
			target = player.position - fwd * 26.0 + Vector3(0, 13.0, 0)
			look = player.position + fwd * 8.0
	if cam_mode == 1:
		cam.position = target
	else:
		cam.position = cam.position.lerp(target, clampf(delta * 5.5, 0.0, 1.0))
		if cam.position.y < 1.4:
			cam.position.y = 1.4
	cam.look_at(look, Vector3.UP)
	cam.fov = 68.0 + clampf(absf(player_vel) / 92.0, 0.0, 1.0) * 10.0

func _update_hud() -> void:
	var kmh := int(absf(player_vel) * 3.6)
	hud_speed.text = "%d km/h" % kmh
	var prog := player_s / curve_len
	var pos := 12
	for a in ai_cars:
		if float(a["s"]) / curve_len > prog:
			pos -= 1
	hud_info.text = "%d/12 · %d/3 KÖR · %s\nIdő: %s" % [pos, mini(lap, 3),
		str(tracks[sel_track].get("name", "")), _fmt_time(race_time)]
	var lines: Array = ["IDŐMÉRŐ"]
	var sorted := ai_cars.duplicate()
	sorted.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return float(a["s"]) > float(b["s"]))
	for i in mini(6, sorted.size()):
		lines.append("%d. %s" % [i + 1, sorted[i]["name"]])
	lines.append("— V. Márk (te)")
	hud_tower.text = "\n".join(lines)

func _fmt_time(sec: float) -> String:
	var m := int(sec) / 60
	var s := int(sec) % 60
	var ms := int((sec - floor(sec)) * 1000.0)
	return "%d:%02d.%03d" % [m, s, ms]
