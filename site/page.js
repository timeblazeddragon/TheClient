// Without this file everything stands on one long page. With it, the page works like the title screen of a game.
{
	const root = document.documentElement, $ = s => document.querySelector(s), el = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; };
	const canvas = $('#view'), labels = $('#labels'), stickView = $('#stick'), touch = matchMedia('(pointer: coarse)').matches;
	const row = (name, side, lines) => { const d = el('details'), s = el('summary', name); if (side) s.append(el('span', side)); d.append(s, ...lines.map(l => el('p', l))); return d; };
	$('#versions').prepend(...DATA.news.map(n => row(n.title, n.version, n.lines)));
	$('#chapters').append(...DATA.story.map(c => row(c.number + '. ' + c.title, '', [c.text])));
	$('#version').textContent = DATA.news[0].version;
	const SPLASH = ['Has chess!', 'You can sit down!', 'Runs on a laptop!', 'Parkour level 47!', 'Free hats!', 'Somebody lost a journal!'];
	$('#splash').textContent = SPLASH[Math.random() * SPLASH.length | 0];

	// ---------- pages ----------
	const round = Round($('#round'));
	let world = null, open = null, back = null, now = -1;
	const walking = () => root.classList.contains('hall');
	const address = to => { if (location.hash.slice(1) !== to) history.pushState(null, '', to ? '#' + to : location.pathname + location.search); };
	function show(id) {
		open = id; root.classList.add('page'); if (walking()) world.pause(true); round?.show(true);
		for (const s of document.querySelectorAll('main section')) s.classList.toggle('on', s.id === id);
		const s = $('#' + id); s.querySelector('.body').scrollTop = 0; s.querySelector('h2').focus({preventScroll: true}); address(id);
	}
	function hide() {
		if (!open) return; open = null; root.classList.remove('page'); address('');
		if (walking()) { world.pause(false); round?.show(false); canvas.focus({preventScroll: true}); } else (back || $('nav a')).focus({preventScroll: true}); back = null;
	}
	root.classList.add('game');
	document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); back = a; show(a.hash.slice(1)); });
	const follow = () => { const id = location.hash.slice(1); if (id && $('main section#' + CSS.escape(id))) show(id); else hide(); };
	addEventListener('popstate', follow); follow();
	$('#done').onclick = hide;

	// ---------- the lobby ----------
	function leave() { root.classList.remove('hall', 'touching'); world?.stop(); round?.show(true); $('#walk').focus({preventScroll: true}); }
	function walk() {
		root.classList.add('hall');
		if (!world) try {
			world = World(canvas, {
				wait: t => { $('#wait').textContent = t; }, moved: () => { root.classList.add('moved'); world?.come(); }, enter: show, lost: leave,
				lobby: l => { now = DATA.lobbies.indexOf(l); $('#turn').textContent = 'Lobby: ' + l.name; },
				labels: all => all.forEach((p, i) => { const b = labels.children[i]; if (!p || p.far > 60) { b.style.visibility = 'hidden'; return; } b.style.visibility = ''; b.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(Math.max(p.y, 0))}px) translate(-50%, -100%)`; })
			});
			for (const g of world.GATES) { const b = el('button', g.name); b.type = 'button'; b.tabIndex = -1; b.onclick = () => world.go(g.to); labels.append(b); }
			window.lobbyWorld = world;
		} catch (e) { console.warn(e); leave(); $('#walk').remove(); return; }
		round?.show(false); world.start(); world.pause(false); if (now < 0) pick('midnight'); canvas.focus({preventScroll: true});
	}
	function pick(id) { world.load(id).catch(e => { console.warn(e); $('#wait').textContent = ''; if (now < 0) leave(); }); }
	if (document.createElement('canvas').getContext('webgl2')) $('#walk').onclick = walk; else $('#walk').remove();
	$('#turn').onclick = () => { if (now >= 0) pick(DATA.lobbies[(now + 1) % DATA.lobbies.length].id); };
	$('#leave').onclick = leave;
	$('#how').textContent = touch ? 'Left thumb walks, right thumb looks' : 'WASD to walk, drag to look around';

	// ---------- keys, mouse and fingers ----------
	canvas.tabIndex = 0;
	const KEYS = {KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'left', ArrowRight: 'right', Space: ' ', ShiftLeft: 'shift', ShiftRight: 'shift'};
	addEventListener('keydown', e => {
		if (e.key === 'Escape') { if (open) hide(); else if (walking()) leave(); return; }
		if (!walking() || open || e.ctrlKey || e.metaKey || e.altKey || !KEYS[e.code] || e.code === 'Space' && e.target.closest('a, button')) return;
		world.keys.add(KEYS[e.code]); if (!e.code.startsWith('Shift')) e.preventDefault();
	});
	addEventListener('keyup', e => { if (KEYS[e.code]) world?.keys.delete(KEYS[e.code]); });
	addEventListener('blur', () => { world?.keys.clear(); });
	const fingers = new Map();
	canvas.addEventListener('pointerdown', e => {
				canvas.setPointerCapture(e.pointerId); const walks = e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && ![...fingers.values()].some(f => f.walks);
		fingers.set(e.pointerId, {x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, walks, far: 0, time: e.timeStamp});
	});
	canvas.addEventListener('pointermove', e => {
		const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; f.far += Math.abs(dx) + Math.abs(dy);
		if (!f.walks) { world.look(dx, dy); return; }
		if (f.far < 8) return; root.classList.add('touching'); stickView.style.left = f.sx + 'px'; stickView.style.top = f.sy + 'px';
		let x = (f.x - f.sx) / 46, y = (f.y - f.sy) / 46; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; world.stick.x = x; world.stick.y = y; stickView.firstElementChild.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
	});
	const up = e => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.walks) { world.stick.x = world.stick.y = 0; root.classList.remove('touching'); } if (e.type === 'pointerup' && f.far < 8 && e.timeStamp - f.time < 400) { const to = world.tap(e.clientX, e.clientY); if (to) world.go(to); } };
	canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
	canvas.addEventListener('wheel', e => { e.preventDefault(); if (!open) world.closer(Math.sign(e.deltaY) * .1); }, {passive: false});
}
