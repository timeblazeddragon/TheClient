// Draws the lobby with the same light as in the game, and lets a small player walk around in it.
function World(canvas, on) {
	const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, powerPreference: 'high-performance'});
	if (!gl) throw new Error('no WebGL 2');
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const GATES = [{x: 0, z: -10, to: 'download', name: 'Download', color: [1, .82, .42]}, {x: -9, z: -9, to: 'news', name: 'News', color: [.38, .72, 1]}, {x: 9, z: -9, to: 'fps', name: 'FPS', color: [.45, .92, .58]}, {x: -18, z: -7, to: 'story', name: 'Story', color: [.72, .5, 1]}, {x: 18, z: -7, to: 'wardrobe', name: 'Wardrobe', color: [1, .5, .76]}];
	const X0 = -58, Y0 = -8, Z0 = -60, W = 116, H = 44, D = 92;
	const SUN = norm([-.52, .72, .46]);

	// ---------- small math ----------
	function norm(v) { const l = Math.hypot(...v); return v.map(x => x / l); }
	const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
	const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
	const looking = (eye, r, u, f) => new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]);

	// ---------- shaders ----------
	const HEAD = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform mat4 Camera, Shine; uniform vec4 Eye, Right, Up, Ahead; uniform vec3 Sun, SunColor, SkyTop, SkyBottom; uniform float Stars; uniform vec3 Gate[5]; uniform vec3 GateColor[5];
`;
	function program(vert, frag, names = []) {
		const p = gl.createProgram();
		for (const [kind, text] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) { const s = gl.createShader(kind); gl.shaderSource(s, HEAD + text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
		names.forEach((n, i) => gl.bindAttribLocation(p, i, n));
		gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
		const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
		return {p, u};
	}
	const BLOCK = ['Position', 'Place', 'Light', 'Tint', 'Picture'];
	const VERT = `in vec3 Position; in vec2 Place; in vec4 Light; in vec3 Tint; in float Picture;
out vec3 place; out vec2 at; out vec4 light; out vec3 tint; flat out float picture;
void main() { place = Position / 256.0; at = Place; light = Light; tint = Tint; picture = Picture; gl_Position = MATRIX * vec4(place, 1.0); }`;
	const world = program(VERT.replace('MATRIX', 'Camera'), `uniform sampler2DArray Pictures; uniform sampler2D Shadows;
in vec3 place; in vec2 at; in vec4 light; in vec3 tint; flat in float picture; out vec4 color;
vec3 soft(vec3 c) { return mix(c, 0.7 + 0.3 * (1.0 - exp((0.7 - c) / 0.3)), step(0.7, c)); }
const vec2 AROUND[6] = vec2[](vec2(-0.7, -0.4), vec2(-0.2, 0.62), vec2(0.96, -0.2), vec2(0.5, 0.77), vec2(0.2, -0.9), vec2(-0.8, 0.46));
float shadow(vec3 p, vec3 n, float known) {
	vec3 s = (Shine * vec4(p + n * 0.09, 1.0)).xyz * 0.5 + 0.5; vec3 rim = min(s, 1.0 - s);
	float inside = smoothstep(0.0, 0.05, min(rim.x, min(rim.y, rim.z))); if (inside <= 0.0) return known;
	float turn = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) * 6.283, lit = 0.0; mat2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * 0.0009;
	for (int i = 0; i < 6; i++) lit += step(s.z - 0.0009, textureLod(Shadows, s.xy + spin * AROUND[i], 0.0).r);
	return mix(known, lit / 6.0, inside);
}
void main() {
	vec4 pic = texture(Pictures, vec3(at, picture)); if (pic.a < 0.4) discard;
	vec3 c = pic.rgb * tint, toEye = Eye.xyz - place; float away = length(toEye);
	if (light.a < 0.95) {
		vec3 n = normalize(cross(dFdx(place), dFdy(place))); if (dot(n, toEye) < 0.0) n = -n;
		bool water = light.a > 0.85; vec3 base = light.rgb * 2.0; float facing = max(dot(n, Sun), 0.0), seen = facing > 0.0 ? shadow(place, n, min(light.a * 1.275, 1.0)) : 0.0;
		for (int i = 0; i < 5; i++) { vec3 d = Gate[i] - place; float q = dot(d, d); base += GateColor[i] * max(0.0, 0.2 + 0.8 * dot(n, d / sqrt(q))) * 1.1 / (1.0 + q * 0.06); }
		if (water && n.y > 0.5) {
			float t = Eye.w; vec2 w = place.xz * 2.3;
			n = normalize(vec3(sin(w.x * 1.7 + t * 1.3) * 0.05 + sin(w.y * 2.9 - t * 1.7) * 0.04, 1.0, cos(w.y * 1.9 + t * 1.1) * 0.05 + sin(w.x * 3.1 + t * 2.0) * 0.04));
			vec3 v = toEye / away, m = reflect(-v, n); float edge = 0.08 + 0.92 * pow(1.0 - max(dot(v, n), 0.0), 4.0);
			vec3 sky = mix(SkyBottom, SkyTop, clamp(m.y * 1.4, 0.0, 1.0));
			color = vec4(mix(c * soft(base + SunColor * facing * seen), sky, edge) + SunColor * pow(max(dot(m, Sun), 0.0), 140.0) * seen * 3.0, 1.0); return;
		}
		base *= 0.92 + 0.08 * n.y; base += SunColor * 0.10 * max(0.0, 0.4 - n.y);
		c *= soft(base + SunColor * facing * seen);
	}
	float air = smoothstep(55.0, 120.0, away) * 0.62 + smoothstep(-3.0, -26.0, place.y) * 0.45;
	color = vec4(mix(c, mix(SkyBottom, SkyTop, clamp(-toEye.y / away * 1.6 + 0.12, 0.0, 1.0)), min(air, 0.85)), 1.0);
}`, BLOCK);
	const caster = program(VERT.replace('MATRIX', 'Shine'), `uniform sampler2DArray Pictures; in vec3 place; in vec2 at; in vec4 light; in vec3 tint; flat in float picture; out vec4 color;
void main() { if (textureLod(Pictures, vec3(at, picture), 0.0).a < 0.4) discard; color = vec4(1.0); }`, BLOCK);
	const FULL = `out vec2 at; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; at = p * 0.5 + 0.5; gl_Position = vec4(p, 0.99999, 1.0); }`;
	const sky = program(FULL, `in vec2 at; out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
	vec2 s = at * 2.0 - 1.0; vec3 d = normalize(Ahead.xyz + Right.xyz * s.x * Right.w + Up.xyz * s.y * Up.w);
	vec3 c = mix(SkyBottom, SkyTop, clamp(d.y * 1.15 + 0.32, 0.0, 1.0));
	if (Stars > 0.0) {
		vec3 a = abs(d); vec2 q = a.y > a.x && a.y > a.z ? d.xz / a.y : a.x > a.z ? d.zy / a.x + 7.0 : d.xy / a.z + 13.0;
		vec2 cell = floor(q * 46.0), f = fract(q * 46.0) - 0.5; float h = hash(cell), size = 0.05 + 0.09 * hash(cell + 3.7); vec2 off = (vec2(hash(cell + 1.3), hash(cell + 2.1)) - 0.5) * 0.7;
		if (h > 0.9 && max(abs(f.x - off.x), abs(f.y - off.y)) < size) c += vec3(0.9, 0.87, 1.0) * (0.45 + 0.35 * sin(Eye.w * (0.5 + h * 20.0 - 18.0) + h * 90.0)) * smoothstep(0.0, 0.25, abs(d.y + 0.05));
	}
	float front = dot(d, Sun); vec3 side = normalize(vec3(Sun.z, 0.0, -Sun.x)), up = cross(Sun, side);
	if (front > 0.0) { c += SunColor * (pow(front, 90.0) * 0.5 + pow(front, 9.0) * 0.16); c = mix(c, vec3(1.15, 1.11, 1.03), step(max(abs(dot(d, side)), abs(dot(d, up))), 0.055)); }
	if (d.y > 0.02) { vec2 p = d.xz / (d.y + 0.12) * 2.2 + vec2(Eye.w * 0.012, 0.0); float n = noise(p) * 0.55 + noise(p * 2.1 + 4.0) * 0.28 + noise(p * 4.3) * 0.17, cloud = smoothstep(0.54, 0.78, n) * smoothstep(0.02, 0.28, d.y); c = mix(c, mix(SkyBottom, SunColor + SkyTop * 0.5, 0.45) * 1.05, cloud * 0.42); }
	if (d.y < -0.02) for (int i = 1; i >= 0; i--) {
		float t = (Eye.y + 26.0 + float(i) * 16.0) / -d.y; vec2 p = floor((Eye.xz + d.xz * t + vec2(Eye.w * (0.9 - 0.4 * float(i)), float(i) * 37.0)) / 3.0) * 0.17;
		float n = noise(p) * 0.65 + noise(p * 2.3 + 9.0) * 0.35, cloud = step(0.52, n) * smoothstep(260.0, 60.0, t);
		c = mix(c, mix(SkyTop, SkyBottom, 0.35) * 0.55 + SunColor * (0.30 + 0.35 * smoothstep(0.52, 0.75, n)) + 0.05, cloud * (i == 0 ? 0.55 : 0.32));
	}
	color = vec4(c, 1.0);
}`);
	const portal = program(`out vec2 at; flat out int one; void main() { int i = gl_VertexID % 6; vec2 q = vec2(i == 1 || i == 2 || i == 4, i == 2 || i == 4 || i == 5); one = gl_VertexID / 6; at = q; gl_Position = Camera * vec4(Gate[one] + vec3((q.x - 0.5) * 4.9, (q.y - 0.5) * 5.9, 0.0), 1.0); }`, `in vec2 at; flat in int one; out vec4 color; uniform float Near;
void main() {
	vec2 p = floor(at * vec2(40.0, 48.0)) / 8.0 - vec2(2.5, 3.0); float t = Eye.w * 0.7 + float(one) * 9.0, r = length(p), a = atan(p.y, p.x);
	float v = sin(a * 3.0 + r * 2.6 - t * 2.0) * 0.5 + sin(p.x * 2.3 + sin(p.y * 1.7 + t)) * 0.3 + sin(p.y * 3.1 - t * 1.4) * 0.2;
	v = floor((v * 0.5 + 0.5) * 6.0) / 6.0; color = vec4(GateColor[one] * (0.45 + v * 0.75), 0.62 + v * 0.3);
}`);
	const dots = program(`uniform float Tall; out float bright; float h(float n) { return fract(sin(n * 127.1) * 43758.5); }
void main() { float i = float(gl_VertexID), t = Eye.w * (0.25 + h(i + 3.0) * 0.3); vec3 p = vec3(h(i) * 60.0 - 30.0 + sin(t + i) * 1.5, mod(h(i + 7.0) * 14.0 - t * 1.4, 14.0) + 0.6, h(i + 11.0) * 44.0 - 26.0 + cos(t * 0.8 + i) * 1.5); gl_Position = Camera * vec4(p, 1.0); gl_PointSize = clamp(Tall * 0.1 / gl_Position.w, 1.0, 9.0); bright = 0.5 + 0.5 * sin(t * 3.0 + i); }`, `uniform vec3 Dot; in float bright; out vec4 color; void main() { color = vec4(Dot, 0.35 + 0.45 * bright); }`);
	const blob = program(`uniform vec4 Foot; out vec2 at; void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; at = q; gl_Position = Camera * vec4(Foot.xyz + vec3(q.x, 0.02, q.y) * vec3(0.55, 1.0, 0.55), 1.0); }`, `uniform vec4 Foot; in vec2 at; out vec4 color; void main() { color = vec4(0.0, 0.0, 0.0, smoothstep(1.0, 0.2, length(at)) * Foot.w); }`);
	const bright = program(FULL, `uniform sampler2D In; in vec2 at; out vec4 color; void main() { vec2 px = 1.0 / vec2(textureSize(In, 0)); vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 p = texture(In, at + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * px).rgb; c += p * smoothstep(0.72, 1.0, max(p.r, max(p.g, p.b))) * 0.25; } color = vec4(c, 1.0); }`);
	const blur = program(FULL, `uniform sampler2D In; uniform vec2 Way; in vec2 at; out vec4 color; void main() { vec2 px = Way / vec2(textureSize(In, 0)); vec3 c = texture(In, at).rgb * 0.16; c += (texture(In, at + px * 1.45).rgb + texture(In, at - px * 1.45).rgb) * 0.22 + (texture(In, at + px * 3.4).rgb + texture(In, at - px * 3.4).rgb) * 0.13 + (texture(In, at + px * 6.3).rgb + texture(In, at - px * 6.3).rgb) * 0.07; color = vec4(c, 1.0); }`);
	const end = program(FULL, `uniform sampler2D In, Glow; in vec2 at; out vec4 color;
void main() { vec3 c = texture(In, at).rgb + texture(Glow, at).rgb * 0.6; c = c / (1.0 + max(max(c.r, max(c.g, c.b)) - 0.85, 0.0) * 0.6); float gray = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(gray), c, 1.1); c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); vec2 q = at - 0.5; c *= 1.0 - dot(q, q) * 0.28; c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; color = vec4(c, 1.0); }`);

	// ---------- the land ----------
	const empty = gl.createVertexArray();
	function blocks(vbo, ibo) {
		const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
		[[3, gl.SHORT, false, 0], [2, gl.UNSIGNED_BYTE, true, 6], [4, gl.UNSIGNED_BYTE, true, 8], [3, gl.UNSIGNED_BYTE, true, 12], [1, gl.UNSIGNED_BYTE, false, 15]].forEach(([n, type, one, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, one, 16, at); });
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bindVertexArray(null); return v;
	}
	const SKIN = ['white', 'face', 'hair', 'hoodie', 'sleeve', 'trousers'];
	const order = gl.createBuffer(); let ordered = 0;
	function enough(n) { if (n <= ordered) return; ordered = n; const i = new Uint32Array(n * 6); for (let q = 0, k = 0; q < n; q++) for (const c of [0, 1, 2, 0, 2, 3]) i[k++] = q * 4 + c; gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW); }
	const land = gl.createBuffer(), body = gl.createBuffer(), landShape = blocks(land, order), bodyShape = blocks(body, order);
	let quads = 0, walls = null, lobby = null, loading = 0, skin = 0, pictures = null, shadowsDone = false;

	const SHADOW = 2048, shadowMap = gl.createTexture(), shadowTo = gl.createFramebuffer();
	gl.bindTexture(gl.TEXTURE_2D, shadowMap); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
	gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowMap, 0); gl.drawBuffers([gl.NONE]);
	const shine = (() => { const f = SUN.map(x => -x), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), eye = [0, 6, -10].map((x, i) => x + SUN[i] * 90); const o = new Float32Array([1 / 58, 0, 0, 0, 0, 1 / 50, 0, 0, 0, 0, -2 / 180, 0, 0, 0, -1, 1]); return mul(o, looking(eye, r, u, f)); })();

	async function load(id) {
		const mine = ++loading, data = DATA.lobbies.find(l => l.id === id);
		on.wait('Building the lobby');
		const answer = await fetch('world/' + id + '.bin'); if (!answer.ok) throw new Error('the lobby did not arrive');
		const all = +answer.headers.get('content-length') || 0, reader = answer.body.getReader(), parts = []; let got = 0;
		for (;;) { const {done, value} = await reader.read(); if (done) break; parts.push(value); got += value.length; if (all && mine === loading) on.wait('Building the lobby, ' + Math.min(99, Math.round(got / all * 100)) + '%'); }
		let raw = await new Blob(parts).arrayBuffer();
		const start = new Uint8Array(raw, 0, 2); if (start[0] === 31 && start[1] === 139) raw = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
		if (mine !== loading) return;
		const n = new DataView(raw).getInt32(0, true), names = [...data.tex, ...SKIN];
		walls = new Uint8Array(raw, 4 + n * 64); quads = n; skin = data.tex.length; lobby = data; enough(n);
		gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, land); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(raw, 4, n * 64), gl.STATIC_DRAW);
		if (pictures) gl.deleteTexture(pictures); pictures = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, pictures); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 5, gl.RGBA8, 16, 16, names.length);
		names.forEach((t, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 16, 16, 1, gl.RGBA, gl.UNSIGNED_BYTE, paint(t))); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
		gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
		shadowsDone = false; if (inside(me.x, me.y, me.z)) home(); on.wait(''); on.lobby(data); wake();
	}
	const solid = (x, y, z) => { x = Math.floor(x) - X0; y = Math.floor(y) - Y0; z = Math.floor(z) - Z0; if (!walls || x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D) return false; const i = (x * H + y) * D + z; return walls[i >> 3] >> (i & 7) & 1; };

	// ---------- the player ----------
	const me = {x: .5, y: 1, z: 7.5, vx: 0, vy: 0, vz: 0, turn: 0, step: 0, pace: 0, ground: true};
	const cam = {yaw: 0, pitch: .16, far: 7.5};
	const keys = new Set(), stick = {x: 0, y: 0}; let trip = null, away = 0, running = false, awake = 0, last = 0, time = 0, paused = false;
	function home() { me.x = .5; me.y = 1; me.z = 7.5; me.vx = me.vy = me.vz = 0; me.turn = 0; cam.yaw = 0; cam.pitch = .16; }
	function inside(x, y, z) { for (const a of [-.3, .3]) for (const b of [-.3, .3]) for (let k = 0; k <= 1.8; k += .9) if (solid(x + a, y + k + .001, z + b)) return true; return false; }
	function move(dt) {
		let ax = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + stick.x, az = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0) - stick.y;
		cam.yaw += ((keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0)) * dt * 2.2;
		let speed = keys.has('shift') ? 8.5 : 5.8, wx = 0, wz = 0; const size = Math.hypot(ax, az);
		if (size > .05) { trip = null; const k = Math.max(1, size); ax /= k; az /= k; wx = Math.cos(cam.yaw) * ax + Math.sin(cam.yaw) * az; wz = Math.sin(cam.yaw) * ax - Math.cos(cam.yaw) * az; on.moved(); }
		else if (trip) {
			const g = trip.gate, first = !trip.front, tx = g.x + .5, tz = first ? g.z + 4.2 : g.z + .5, dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz); speed = 13; trip.time += dt;
			if (first && d < .7) trip.front = true;
			if (trip.time > 3.5 || trip.time > .5 && trip.stuck > .35) { enter(g); return; }
			trip.stuck = Math.hypot(me.vx, me.vz) < 1 ? trip.stuck + dt : 0;
			wx = dx / (d || 1); wz = dz / (d || 1); const want = Math.atan2(g.x + .5 - me.x, me.z - g.z + 3); cam.yaw += Math.atan2(Math.sin(want - cam.yaw), Math.cos(want - cam.yaw)) * Math.min(1, dt * 5);
		}
		const grip = 1 - Math.exp(-dt * (me.ground ? 14 : 4)); me.vx += (wx * speed - me.vx) * grip; me.vz += (wz * speed - me.vz) * grip;
		if (keys.has(' ') && me.ground) { me.vy = 8.9; me.ground = false; on.moved(); }
		me.vy = Math.max(-40, me.vy - 27 * dt);
		for (const [k, v] of [['x', 'vx'], ['z', 'vz']]) {
			const was = me[k]; me[k] += me[v] * dt;
			if (inside(me.x, me.y, me.z)) { me.y += 1.02; if (me.ground && !inside(me.x, me.y, me.z)) lift = Math.max(-1, lift - 1.02); else { me.y -= 1.02; me[k] = was; me[v] = 0; } }
		}
		me.y += me.vy * dt; me.ground = false;
		if (inside(me.x, me.y, me.z)) { if (me.vy <= 0) { me.y = Math.floor(me.y + .001) + 1; if (inside(me.x, me.y, me.z)) me.y = Math.floor(me.y - 1) + 1; me.ground = true; } else me.y -= me.vy * dt; me.vy = 0; }
		if (me.y < -34) home();
		lift += -lift * Math.min(1, dt * 14);
		const pace = Math.hypot(me.vx, me.vz); me.pace += (Math.min(1, pace / 5.8) - me.pace) * Math.min(1, dt * 12); me.step += pace * dt * 1.9;
		if (pace > .4) { const want = Math.atan2(me.vx, -me.vz); me.turn += Math.atan2(Math.sin(want - me.turn), Math.cos(want - me.turn)) * Math.min(1, dt * 14); }
		for (const g of GATES) if (Math.abs(me.x - g.x - .5) < 2.4 && Math.abs(me.z - g.z - .5) < .65 && me.y < 6) { enter(g); break; }
	}
	// at first everything is seen from above, like in the main menu of the client; the camera comes down when somebody starts to walk
	let lift = 0, rest = 0, near = 0, coming = false;
	function enter(g) { trip = null; me.x = g.x + .5; me.y = 1; me.z = g.z + 4; me.vx = me.vz = me.vy = 0; me.turn = Math.PI; if (inside(me.x, me.y, me.z)) me.z = g.z + 2; keys.clear(); stick.x = stick.y = 0; on.enter(g.to); }

	// the player is made of six boxes, in the same shape as the blocks
	const flesh = new ArrayBuffer(6 * 6 * 64), short = new Int16Array(flesh), byte = new Uint8Array(flesh);
	const SIDES = [[0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1, 1], [1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1], [1, 1, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0], [0, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0], [0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1]], UV = [0, 0, 0, 1, 1, 1, 1, 0];
	function figure() {
		const s = Math.sin(me.step) * .85 * me.pace, idle = Math.sin(time * 1.6) * .04, cy = Math.cos(me.turn), sy = Math.sin(me.turn); let q = 0;
		const box = (px, py, pz, x0, y0, z0, x1, y1, z1, swing, tex) => {
			const c = Math.cos(swing), n = Math.sin(swing);
			for (let f = 0; f < 6; f++, q++) for (let v = 0; v < 4; v++) {
				const i = (q * 4 + v) * 16, b = SIDES[f]; let x = b[v * 3] ? x1 : x0, y = b[v * 3 + 1] ? y1 : y0, z = b[v * 3 + 2] ? z1 : z0; const y2 = y * c - z * n, z2 = y * n + z * c; x += px; y = y2 + py; z = z2 + pz;
				// forward is -z when turn is 0
				short[i / 2] = Math.round((me.x + x * cy - z * sy) * 256); short[i / 2 + 1] = Math.round((me.y + lift + y) * 256); short[i / 2 + 2] = Math.round((me.z + x * sy + z * cy) * 256);
				byte[i + 6] = UV[v * 2] * 255; byte[i + 7] = UV[v * 2 + 1] * 255; byte[i + 8] = 92; byte[i + 9] = 84; byte[i + 10] = 96; byte[i + 11] = 160; byte[i + 12] = byte[i + 13] = byte[i + 14] = 255; byte[i + 15] = skin + SKIN.indexOf(Array.isArray(tex) ? tex[f] : tex);
			}
		};
		box(0, 1.36, 0, -.235, 0, -.235, .235, .47, .235, 0, ['hair', 'face', 'hair', 'hair', 'hair', 'hair']);
		box(0, .69, 0, -.235, 0, -.118, .235, .67, .118, 0, 'hoodie');
		box(-.35, 1.32, 0, -.112, -.65, -.112, .112, .04, .112, s + idle, 'sleeve'); box(.35, 1.32, 0, -.112, -.65, -.112, .112, .04, .112, -s - idle, 'sleeve');
		box(-.118, .7, 0, -.114, -.7, -.114, .114, 0, .114, -s, 'trousers'); box(.118, .7, 0, -.114, -.7, -.114, .114, 0, .114, s, 'trousers');
		gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, body); gl.bufferData(gl.ARRAY_BUFFER, byte, gl.DYNAMIC_DRAW); return q;
	}

	// ---------- one picture ----------
	let w = 0, h = 0, quality = 1, slow = 0, many = 0, targets = null;
	function size() {
		const k = Math.min(devicePixelRatio || 1, 1.5) * quality, a = Math.max(2, Math.round(canvas.clientWidth * k)), b = Math.max(2, Math.round(canvas.clientHeight * k)); if (a === w && b === h) return;
		w = canvas.width = a; h = canvas.height = b; if (targets) for (const t of targets.all) t[0] === 'r' ? gl.deleteRenderbuffer(t[1]) : t[0] === 't' ? gl.deleteTexture(t[1]) : gl.deleteFramebuffer(t[1]);
		const all = [], tex = (x, y) => { const t = gl.createTexture(), f = gl.createFramebuffer(); all.push(['t', t], ['f', f]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, x, y); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return {t, f, x, y}; };
		const scene = gl.createFramebuffer(); all.push(['f', scene]); gl.bindFramebuffer(gl.FRAMEBUFFER, scene); const smooth = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
		for (const [format, where] of [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); all.push(['r', r]); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smooth, format, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, where, gl.RENDERBUFFER, r); }
		const sw = Math.max(1, w >> 2), sh = Math.max(1, h >> 2); targets = {all, scene, done: tex(w, h), one: tex(sw, sh), two: tex(sw, sh)};
	}
	const rgb = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
	let facts = null;
	function use(p) {
		gl.useProgram(p.p); const u = p.u, f = facts;
		for (const k of ['Camera', 'Shine']) if (u[k]) gl.uniformMatrix4fv(u[k], false, f[k]);
		for (const k of ['Eye', 'Right', 'Up', 'Ahead']) if (u[k]) gl.uniform4fv(u[k], f[k]);
		for (const k of ['Sun', 'SunColor', 'SkyTop', 'SkyBottom', 'Gate', 'GateColor']) if (u[k]) gl.uniform3fv(u[k], f[k]);
		if (u.Stars) gl.uniform1f(u.Stars, f.Stars); if (u.Pictures) gl.uniform1i(u.Pictures, 0); if (u.Shadows) gl.uniform1i(u.Shadows, 2); if (u.In) gl.uniform1i(u.In, 1); if (u.Glow) gl.uniform1i(u.Glow, 3); return u;
	}
	function pass(p, from, to, set) { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.x : w, to ? to.y : h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, from.t); const u = use(p); if (set) set(u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
	function draw() {
		size();
		const aspect = w / h, tall = Math.max(Math.tan(.5), Math.tan(.36) / aspect), wide = tall * aspect;
		const e = near * near * (3 - 2 * near), pitch = .56 + (cam.pitch - .56) * e, cp = Math.cos(pitch), f = [Math.sin(cam.yaw) * cp, -Math.sin(pitch), -Math.cos(cam.yaw) * cp], r = [Math.cos(cam.yaw), 0, Math.sin(cam.yaw)], u = cross(r, f), aim = [me.x, me.y + lift + 1.75, .5 + (me.z - .5) * e], back = 27 + (cam.far - 27) * e;
		// the camera comes closer when something is behind it
		let far = back; if (near === 1) for (let d = .3; d < back; d += .15) if (solid(aim[0] - f[0] * d, aim[1] - f[1] * d + .15, aim[2] - f[2] * d) || solid(aim[0] - f[0] * d, aim[1] - f[1] * d - .15, aim[2] - f[2] * d)) { far = Math.max(.5, d - .3); break; }
		away = near < 1 ? back : away + (far - away) * (far < away ? .5 : .08); const eye = aim.map((x, i) => x - f[i] * away);
		const n = .08, z = 400, lens = new Float32Array([1 / wide, 0, 0, 0, 0, 1 / tall, 0, 0, 0, 0, -(z + n) / (z - n), -1, 0, 0, -2 * z * n / (z - n), 0]), k = lobby.stars ? 1.7 : 1.3;
		facts = {Camera: mul(lens, looking(eye, r, u, f)), Shine: shine, Eye: [...eye, calm ? 40 : time], Right: [...r, wide], Up: [...u, tall], Ahead: [...f, 0], Sun: SUN, SunColor: lobby.sun.map(x => x * k), SkyTop: rgb(lobby.top), SkyBottom: rgb(lobby.bottom), Stars: lobby.stars ? 1 : 0, Gate: GATES.flatMap(g => [g.x + .5, 3.95, g.z + .5]), GateColor: GATES.flatMap(g => g.color)};
		gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, pictures);
		gl.activeTexture(gl.TEXTURE2);
		if (!shadowsDone) { gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTo); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT); use(caster); gl.bindVertexArray(landShape); gl.drawElements(gl.TRIANGLES, quads * 6, gl.UNSIGNED_INT, 0); shadowsDone = true; }
		gl.bindTexture(gl.TEXTURE_2D, shadowMap);
		const boxes = figure();
		gl.bindFramebuffer(gl.FRAMEBUFFER, targets.scene); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
		use(world); gl.bindVertexArray(landShape); gl.drawElements(gl.TRIANGLES, quads * 6, gl.UNSIGNED_INT, 0);
		if (away > 1.2) { gl.bindVertexArray(bodyShape); gl.drawElements(gl.TRIANGLES, boxes * 6, gl.UNSIGNED_INT, 0); }
		gl.bindVertexArray(empty); use(sky); gl.drawArrays(gl.TRIANGLES, 0, 3);
		gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
		let floor = me.y; while (floor > me.y - 6 && !solid(me.x, floor - .5, me.z)) floor--; const foot = use(blob).Foot; gl.uniform4f(foot, me.x, Math.floor(floor + .01), me.z, Math.max(0, .5 - (me.y - floor) * .12)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		use(portal); gl.drawArrays(gl.TRIANGLES, 0, 30);
		const p = use(dots); gl.uniform1f(p.Tall, h); gl.uniform3fv(p.Dot, rgb(lobby.bottom).map(x => .55 + x * .45)); gl.drawArrays(gl.POINTS, 0, 160);
		gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
		gl.bindFramebuffer(gl.READ_FRAMEBUFFER, targets.scene); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, targets.done.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
		pass(bright, targets.done, targets.one); pass(blur, targets.one, targets.two, u => gl.uniform2f(u.Way, 1, 0)); pass(blur, targets.two, targets.one, u => gl.uniform2f(u.Way, 0, 1));
		gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, targets.one.t); pass(end, targets.done, null); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null);
		on.labels(GATES.map(g => place(g.x + .5, 9.1, g.z + .5)));
	}
	function place(x, y, z) { const m = facts.Camera, c = i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i], q = c(3); return q < .5 ? null : {x: (c(0) / q * .5 + .5) * canvas.clientWidth, y: (.5 - c(1) / q * .5) * canvas.clientHeight, far: q}; }
	function frame(now) {
		awake = 0; if (!running || document.hidden) return;
		const real = (now - last) / 1000; last = now;
		if (lobby) {
			let left = Math.min(.1, Math.max(0, real)); time += left; if (coming) near = calm ? 1 : Math.min(1, near + left * 1.1); if (!paused) while (left > 0) { const dt = Math.min(1 / 60, left); move(dt); left -= dt; }
			if (!paused || ++rest % 3 === 0) draw();
			// a slow computer gets fewer dots instead of fewer pictures
			if (real < .5 && !paused) { slow += real; if (++many === 45) { judge(slow / many); slow = many = 0; } }
		}
		wake();
	}
	// Fewer dots only stay when they really made it faster. Some browsers just hold back their pictures.
	let tried = 0, settled = false;
	function judge(each) {
		if (settled) return;
		if (tried && each > tried * .9) { quality = Math.min(1, quality / .75); settled = true; return; }
		if (each > .021 && quality > .45) { tried = each; quality *= .75; } else tried = 0;
	}
	function wake() { if (running && !awake) awake = requestAnimationFrame(frame); }
	document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
	canvas.addEventListener('webglcontextlost', () => on.lost());

	return {
		GATES, load, me, cam, keys, stick, cost(n) { const p = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) draw(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return (performance.now() - t) / n; },
		// a window that opens without walking keeps the view as it is
		come() { coming = true; }, has(to) { return GATES.some(g => g.to === to); },
		start() { running = true; last = performance.now(); wake(); }, stop() { running = false; },
		pause(p) { paused = p; keys.clear(); stick.x = stick.y = 0; },
		look(dx, dy) { coming = true; cam.yaw += dx * .005; cam.pitch = Math.max(-.6, Math.min(1.2, cam.pitch + dy * .004)); },
		closer(d) { cam.far = Math.max(2.5, Math.min(14, cam.far * (1 + d))); },
		go(to) { const g = GATES.find(g => g.to === to); if (calm || !lobby) enter(g); else { trip = {gate: g, time: 0, stuck: 0, front: false}; on.moved(); } },
		tap(x, y) { for (const g of GATES) { const a = facts && place(g.x - 1.9, 6.9, g.z + .5), b = facts && place(g.x + 2.9, 1, g.z + .5); if (a && b && x > Math.min(a.x, b.x) && x < Math.max(a.x, b.x) && y > Math.min(a.y, b.y) && y < Math.max(a.y, b.y)) return g.to; } return null; }
	};
}
