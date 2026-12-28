// The view behind the menu: six real pictures from the game that slowly turn.
function Round(canvas) {
	const gl = canvas.getContext('webgl2', {antialias: false, alpha: false}); if (!gl) return null;
	const part = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram();
	gl.attachShader(p, part(gl.VERTEX_SHADER, `#version 300 es
out vec2 at; void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(at, 0., 1.); }`));
	gl.attachShader(p, part(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 at; out vec4 o; uniform samplerCube all; uniform vec2 view; uniform vec2 turn;
void main() { vec3 d = normalize(vec3(at * view, 1.)); float c = cos(turn.y), s = sin(turn.y); d.yz = vec2(d.y * c - d.z * s, d.y * s + d.z * c); c = cos(turn.x); s = sin(turn.x); d.xz = vec2(d.x * c + d.z * s, d.z * c - d.x * s); o = vec4(texture(all, d).rgb, 1.); }`));
	gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
	gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray()); gl.bindTexture(gl.TEXTURE_CUBE_MAP, gl.createTexture());
	const view = gl.getUniformLocation(p, 'view'), turn = gl.getUniformLocation(p, 'turn'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let ready = false, on = true, way = .35, last = 0, busy = 0;
	// the game takes them as south, west, north, east, up, down
	const SIDES = [[0, gl.TEXTURE_CUBE_MAP_POSITIVE_Z], [1, gl.TEXTURE_CUBE_MAP_POSITIVE_X], [2, gl.TEXTURE_CUBE_MAP_NEGATIVE_Z], [3, gl.TEXTURE_CUBE_MAP_NEGATIVE_X], [4, gl.TEXTURE_CUBE_MAP_POSITIVE_Y], [5, gl.TEXTURE_CUBE_MAP_NEGATIVE_Y]];
	Promise.all(SIDES.map(async ([i, side]) => { const m = new Image(); m.src = `round/${i}.jpg`; await m.decode(); return [side, m]; })).then(all => {
		for (const [side, m] of all) gl.texImage2D(side, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m);
		gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR); ready = true; wake();
	}).catch(e => console.warn(e));
	function draw(now) {
		busy = 0; const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5)), h = Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 1.5)); if (!w || !h) return;
		if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
		way += Math.min(100, now - last) * .000022; last = now;
		const t = Math.tan(.74); gl.uniform2f(view, w > h ? t * Math.min(w / h, 2.2) : t * w / h, w > h ? t * Math.min(w / h, 2.2) * h / w : t); gl.uniform2f(turn, way, .12); gl.drawArrays(gl.TRIANGLES, 0, 3);
		if (on && !calm) wake();
	}
	function wake() { if (ready && on && !busy) busy = requestAnimationFrame(draw); }
	addEventListener('resize', wake);
	return {show(yes) { on = yes; wake(); }, at(v) { way = v; wake(); }};
}