// The page works without this file. With it, the lobby can be changed and things open in a box.
{
	const $ = s => document.querySelector(s), el = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; }, pic = src => { const i = el('img'); i.src = src; i.alt = ''; return i; };
	const box = $('#box'), inside = box.querySelector('div');
	const show = (small, ...what) => { inside.replaceChildren(...what); box.classList.toggle('small', small); box.showModal(); box.scrollTop = 0; };
	box.querySelector('.x').onclick = () => box.close();
	box.onclick = e => { if (e.target !== box) return; const r = box.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) box.close(); };

	for (const a of document.querySelectorAll('[data-get]')) a.onclick = e => { e.preventDefault(); show(true, $('#get').content.cloneNode(true)); };
	for (const b of document.querySelectorAll('.tiles button')) b.onclick = () => show(false, el('h2', b.textContent), pic(b.dataset.img), el('p', b.dataset.text));

	// ---------- lobbies ----------
	let at = 0; const views = $('#views'), all = DATA.lobbies;
	const name = () => { $('#where').textContent = all[at].name; };
	$('#next').hidden = false; name();
	$('#next').onclick = async () => {
		const to = at = (at + 1) % all.length, i = pic(`lobby/${all[to].id}.jpg`);
		try { await i.decode(); } catch { return; }
		if (to !== at) return; views.append(i); i.offsetWidth; i.classList.add('on'); name();
		setTimeout(() => { while (views.firstChild !== i && views.contains(i)) views.firstChild.remove(); }, 800);
		new Image().src = `lobby/${all[(to + 1) % all.length].id}.jpg`;
	};

	// ---------- news and story ----------
	const back = ['cherry', 'ocean', 'jungle', 'winter', 'desert'];
	$('#versions').prepend(...DATA.news.slice(0, 5).map((n, k) => { const b = el('button'); b.type = 'button'; b.append(pic(`lobby/${back[k]}.jpg`), el('b', n.title), el('span', n.version)); b.onclick = () => show(false, el('h2', n.title + ' (' + n.version + ')'), ...n.lines.map(l => el('p', l))); return b; }));
	$('.story').onclick = e => { e.preventDefault(); show(false, ...DATA.story.flatMap(c => [el('h2', c.number + '. ' + c.title), el('p', c.text)])); };
}