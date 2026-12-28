// Every block picture on this site is painted here, 16 by 16 dots. Nothing is taken from Minecraft.
const paint = (() => {
	const N = 16;
	const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
	function random(name) { let s = 7; for (const c of name) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0; return () => { s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9E3779B9 >>> 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; }; }
	function sheet(name, color) {
		const out = new Uint8Array(N * N * 4), r = random(name), base = hex(color);
		const dot = (x, y, light = 1, c = base, a = 255) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = (y * N + x) * 4; for (let k = 0; k < 3; k++) out[i + k] = Math.max(0, Math.min(255, c[k] * light)); out[i + 3] = a; };
		const all = f => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) f(x, y); };
		return {out, r, dot, all, base};
	}
	// soft spots that fit together at the edges
	const cloud = r => { const g = Array.from({length: 16}, r); return (x, y) => { const a = x / 4, b = y / 4, i = a | 0, j = b | 0, u = a - i, v = b - j, at = (p, q) => g[(q & 3) * 4 + (p & 3)]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }; };
	const kinds = {
		stone(s, rough = .22) { const c = cloud(s.r); s.all((x, y) => s.dot(x, y, 1 + (c(x, y) - .5) * rough * 1.6 + (s.r() - .5) * rough)); },
		bricks(s, high = 4, wide = 8) { s.all((x, y) => { const row = y / high | 0, a = (x + (row % 2) * wide / 2) % wide, b = y % high, n = 1 + (s.r() - .5) * .12; s.dot(x, y, a === wide - 1 || b === high - 1 ? .58 : b === 0 || a === 0 ? 1.14 * n : n); }); },
		slabs(s) { kinds.bricks(s, 8, 16); },
		planks(s) { const tone = [0, 1, 2, 3].map(() => .93 + s.r() * .14), cut = [0, 1, 2, 3].map(() => s.r() * 16 | 0), g = Array.from({length: 16}, () => (s.r() - .5) * .1); s.all((x, y) => { const row = y >> 2; s.dot(x, y, y % 4 === 3 || x === cut[row] ? .68 : tone[row] + g[(x >> 2) + y % 4 * 4] + (s.r() - .5) * .05); }); },
		bark(s) { const c = Array.from({length: 16}, () => .72 + s.r() * .5); s.all((x, y) => s.dot(x, y, c[x] + (s.r() - .5) * .18 - (s.r() > .94 ? .25 : 0))); },
		smooth(s) { const c = Array.from({length: 16}, () => .95 + s.r() * .1); s.all((x, y) => s.dot(x, y, c[x] + (s.r() - .5) * .04)); },
		rings(s, rim) { const b = hex(rim); s.all((x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); d > 6.6 ? s.dot(x, y, .85 + s.r() * .3, b) : s.dot(x, y, (Math.round(d) % 2 ? .86 : 1.06) + (s.r() - .5) * .06); }); },
		leaves(s) { const c = cloud(s.r); s.all((x, y) => { const v = c(x, y) + (s.r() - .5) * .8; v < .22 ? s.dot(x, y, .5, s.base, 0) : s.dot(x, y, .66 + v * .62); }); },
		pillar(s) { s.all((x, y) => s.dot(x, y, x === 0 || x === 15 ? .7 : x % 4 === 0 ? .8 : x % 4 === 1 ? 1.16 : 1)); },
		tile(s) { const c = cloud(s.r); s.all((x, y) => s.dot(x, y, x === 0 || y === 0 ? 1.18 : x === 15 || y === 15 ? .72 : 1 + (c(x, y) - .5) * .16)); },
		purpur(s) { s.all((x, y) => { const a = x % 8, b = y % 8; s.dot(x, y, a === 7 || b === 7 ? .74 : a === 0 || b === 0 ? 1.15 : 1 + (s.r() - .5) * .08); }); },
		wool(s) { s.all((x, y) => s.dot(x, y, .94 + ((x + y) % 3 === 0 ? .1 : 0) + (s.r() - .5) * .1)); },
		lamp(s) { const c = cloud(s.r); s.all((x, y) => { const v = c(x, y); s.dot(x, y, 1, s.base.map(k => k + (255 - k) * (v > .5 ? .75 : v * .7))); }); },
		layers(s) { const c = Array.from({length: 16}, (_, y) => (y < 3 ? 1.08 : y > 12 ? .86 : .97) + (s.r() - .5) * .08); s.all((x, y) => s.dot(x, y, y === 3 ? .8 : c[y] + (s.r() - .5) * .04)); },
		gem(s) { s.all((x, y) => { const v = Math.abs((x * 2 + y) % 11 - 5) + Math.abs((x - y * 2 + 40) % 9 - 4); s.dot(x, y, .72 + v * .075); }); },
		metal(s) { s.all((x, y) => s.dot(x, y, x === 0 || y === 0 ? 1.25 : x === 15 || y === 15 ? .72 : (x + y) % 7 === 0 ? 1.15 : 1)); },
		cracks(s, glow) { const g = hex(glow); kinds.stone(s, .35); for (let k = 0; k < 5; k++) { let x = s.r() * 16 | 0, y = s.r() * 16 | 0; for (let i = 0; i < 9; i++) { s.dot(x & 15, y & 15, .85 + s.r() * .3, g); s.r() > .5 ? x += s.r() > .5 ? 1 : -1 : y++; } } },
		water(s) { const c = cloud(s.r); s.all((x, y) => s.dot(x, y, .8 + c(x, y) * .4)); },
		spots(s, other) { const b = hex(other); kinds.stone(s, .1); for (let k = 0; k < 3; k++) { const x = s.r() * 13 | 0, y = s.r() * 13 | 0, w = 2 + s.r() * 2 | 0; for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) s.dot(x + i, y + j, 1, b); } },
		// small plants: everything around them stays clear
		flower(s, head) { const b = hex(head), top = 5 + s.r() * 2 | 0; for (let y = top; y < 16; y++) s.dot(7, y, .8 + s.r() * .3); s.dot(8, 12); s.dot(9, 11); s.dot(6, 13); s.dot(5, 12); for (const [x, y, l] of [[6, 0, 1], [7, 0, 1.1], [8, 0, .9], [6, -1, 1.1], [7, -1, .7], [8, -1, 1], [6, -2, .95], [7, -2, 1.1], [8, -2, .85], [5, -1, .9], [9, -1, .85], [7, -3, 1]]) s.dot(x, top + y, l, b); },
		blades(s) { for (let k = 0; k < 13; k++) { let x = k * 16 / 13 + s.r() | 0, h = 5 + s.r() * 9 | 0, l = .75 + s.r() * .5; for (let y = 0; y < h; y++) { if (y === (h * .6 | 0) && s.r() > .4) x += s.r() > .5 ? 1 : -1; s.dot(x, 15 - y, l + y * .02); } } },
		mushroom(s, head) { const b = hex(head); for (let y = 9; y < 16; y++) { s.dot(7, y); s.dot(8, y, .85); } for (let y = 5; y < 9; y++) for (let x = 7 - y + 3; x <= 5 + y - 1; x++) if (x > 3 && x < 12) s.dot(x, y, 1.1 - (x - 4) * .05, b); },
		coral(s) { for (let k = 0; k < 6; k++) { let x = 7.5, y = 15; const w = (k - 2.5) * .28; for (let i = 0; i < 12; i++) { s.dot(Math.round(x), Math.round(y), .8 + s.r() * .4); x += w + (s.r() - .5); y -= .95; } } }
	};
	// what a block looks like: a part of its name, its color, the kind, and what the kind needs
	const LIST = [[/white_concrete/, 0xf0f2f4, 'stone', .02], [/campfire_log/, 0xe0761e, 'stone', .9], 
		[/^white$/, 0xffffff, s => s.all((x, y) => s.dot(x, y))],
		[/^face$/, 0xe8b894, s => { s.all((x, y) => s.dot(x, y, .97 + s.r() * .05)); const two = (x, y, c) => { for (let i = 0; i < 4; i++) s.dot(x * 2 + (i & 1), y * 2 + (i >> 1), 1, hex(c)); }; for (let x = 0; x < 8; x++) { two(x, 0, 0x2e2350); two(x, 1, 0x3a2d63); } for (const x of [0, 7]) { two(x, 2, 0x2e2350); two(x, 3, 0x3a2d63); } two(1, 4, 0xffffff); two(2, 4, 0x6a4ad0); two(5, 4, 0x6a4ad0); two(6, 4, 0xffffff); two(3, 6, 0xb57a5c); two(4, 6, 0xb57a5c); }],
		[/^hair$/, 0x4a3324, 'bark'],
		[/^hoodie$/, 0x567a45, s => { kinds.wool(s); for (let y = 0; y < 16; y++) { s.dot(7, y, .75); s.dot(8, y, .75); } }],
		[/^sleeve$/, 0x567a45, s => { kinds.wool(s); for (let x = 0; x < 16; x++) for (let y = 13; y < 16; y++) s.dot(x, y, 1, hex(0xe8b894)); }],
		[/^trousers$/, 0x2b2a4e, s => { kinds.wool(s); for (let x = 0; x < 16; x++) for (let y = 13; y < 16; y++) s.dot(x, y, 1, hex(0xe9e4f6)); }],
		[/cherry_leaves/, 0xf0a9cc, 'leaves'], [/flowering_azalea/, 0x6f8f3a, 'leaves'], [/azalea_leaves/, 0x5f8c35, 'leaves'], [/spruce_leaves/, 0xb8c4b8, 'leaves'],
		[/chorus_flower/, 0xa27bb0, 'purpur'], [/chorus_plant/, 0x7a5580, 'bark'],
		[/stripped_warped.*top/, 0x3fa39c, 'rings', 0x2f8580], [/stripped_warped/, 0x3a9a95, 'smooth'], [/stripped_spruce.*top/, 0x86673c, 'rings', 0x6f5530], [/stripped_spruce/, 0x7a5d37, 'smooth'], [/stripped_cherry/, 0xd9949e, 'smooth'],
		[/cherry_log_top/, 0xe0a7ae, 'rings', 0x382230], [/dark_oak_log_top/, 0x4c3420, 'rings', 0x33261a], [/spruce_log_top/, 0x7c5f3a, 'rings', 0x3b2714], [/acacia_log_top/, 0xb8693d, 'rings', 0x676157], [/jungle_log_top/, 0xb88a5f, 'rings', 0x55441a], [/crimson_stem_top/, 0x7a3a56, 'rings', 0x5c191d],
		[/cherry_log/, 0x3b2432, 'bark'], [/dark_oak_log/, 0x3d2e1c, 'bark'], [/spruce_log/, 0x3b2714, 'bark'], [/acacia_log/, 0x676157, 'bark'], [/jungle_log/, 0x57461c, 'bark'], [/crimson_stem/, 0x5f1d26, 'bark'],
		[/bamboo_planks/, 0xc6b04f, 'planks'], [/dark_oak_planks/, 0x45301a, 'planks'], [/oak_planks/, 0xa5834f, 'planks'], [/birch_planks/, 0xc2b07a, 'planks'], [/spruce_planks/, 0x755532, 'planks'], [/cherry_planks/, 0xe3b3ad, 'planks'], [/jungle_planks/, 0xa07350, 'planks'],
		[/mushroom_stem/, 0xcbc4b9, 'smooth'], [/red_mushroom_block/, 0xc62d2b, 'spots', 0xf0e4d8], [/brown_mushroom_block/, 0x946f50, 'spots', 0xa5825f], [/red_mushroom/, 0xe9ded2, 'mushroom', 0xd0302c], [/brown_mushroom/, 0xd8c7b0, 'mushroom', 0x9b7455],
		[/crimson_fungus/, 0xd8a08a, 'mushroom', 0xa3202a], [/crimson_roots/, 0x9a1f2c, 'blades'], [/warped_roots/, 0x1b9c8c, 'blades'], [/short_grass/, 0xc4c8c0, 'blades'], [/dead_bush/, 0x80562c, 'coral'], [/kelp_plant/, 0x5a8f3c, 'blades'], [/berry_bush/, 0x3f7a48, 'coral'],
		[/allium/, 0x4a7d3a, 'flower', 0xbb7fe6], [/blue_orchid/, 0x4a8d3a, 'flower', 0x39b0ef], [/pink_tulip/, 0x4f8d3f, 'flower', 0xf0b5d8], [/white_tulip/, 0x4f8d3f, 'flower', 0xf2f2f2], [/orange_tulip/, 0x4f8d3f, 'flower', 0xf28a2e], [/poppy/, 0x4a7d3a, 'flower', 0xe23a30], [/dandelion/, 0x4a8d3a, 'flower', 0xffdc3c], [/lily_of/, 0x3f8a3c, 'flower', 0xffffff],
		[/tube_coral_block/, 0x3157d4, 'stone', .4], [/fire_coral_block/, 0xb0242f, 'stone', .4], [/bubble_coral_block/, 0xa81da5, 'stone', .4], [/brain_coral_block/, 0xd15c9f, 'gem'], [/tube_coral/, 0x3560e0, 'coral'], [/fire_coral/, 0xc92f38, 'coral'],
		[/crying_obsidian/, 0x2a0f4a, 'cracks', 0xa04dff], [/obsidian/, 0x1a1128, 'stone', .7], [/ochre_froglight|shroomlight/, 0xf8c96a, 'lamp'], [/pearlescent/, 0xf0c6ea, 'lamp'], [/verdant/, 0xcdeeb0, 'lamp'], [/sea_lantern/, 0xb8dcd6, 'lamp'], [/lava/, 0xe06a1a, 'lamp'], [/magma/, 0x4a2016, 'cracks', 0xff8a2a],
		[/end_stone_bricks/, 0xdce0a4, 'bricks'], [/end_stone/, 0xdddfa5, 'stone', .16], [/polished_blackstone_bricks/, 0x312c36, 'bricks', 8, 8], [/polished_blackstone/, 0x37333d, 'tile'], [/gilded/, 0x38302c, 'cracks', 0xe8b23a], [/blackstone/, 0x2b262e, 'stone', .3], [/mossy_stone_bricks/, 0x6f765f, 'bricks', 8, 8], [/deepslate_bricks/, 0x48484c, 'bricks', 8, 8], [/stone_bricks/, 0x7c7b7c, 'bricks', 8, 16], [/red_nether_bricks/, 0x470a0d, 'bricks', 4, 8], [/nether_bricks/, 0x2f171c, 'bricks', 4, 8],
		[/polished_andesite/, 0x868a88, 'tile'], [/purpur_pillar_side/, 0xad81ad, 'pillar'], [/purpur_pillar_top/, 0xaf84af, 'tile'], [/purpur/, 0xab7eab, 'purpur'], [/amethyst_cluster/, 0xb48cf0, 'coral'], [/amethyst/, 0x8a64c4, 'gem'],
		[/diamond_block/, 0x63eee2, 'metal'], [/gold_block/, 0xf8d340, 'metal'], [/emerald_block/, 0x2ccb58, 'metal'], [/lime_wool/, 0x70b91a, 'wool'], [/green_wool/, 0x556e1c, 'wool'], [/black_wool/, 0x17171c, 'wool'], [/note_block/, 0x5c3c28, 'tile'], [/dragon_egg/, 0x14091c, 'stone', .9],
		[/moss_block/, 0x5b7230, 'stone', .3], [/mossy_cobble/, 0x6d765d, 'stone', .4], [/nylium/, 0x8a2020, 'stone', .35], [/wart_block/, 0x760404, 'stone', .45], [/netherrack/, 0x64282a, 'stone', .4], [/mycelium/, 0x71636a, 'stone', .3], [/podzol/, 0x5e4119, 'stone', .3], [/dirt/, 0x86603f, 'stone', .3], [/basalt_side/, 0x4a494e, 'bark'], [/basalt_top/, 0x525258, 'rings', 0x424146],
		[/blue_ice/, 0x74a6fa, 'gem'], [/packed_ice/, 0x8fb5fb, 'tile'], [/snow/, 0xf7fcfc, 'stone', .05], [/dark_prismarine/, 0x355e4e, 'purpur'], [/prismarine_bricks/, 0x64ae9f, 'purpur'], [/prismarine/, 0x649d92, 'stone', .4], [/red_sandstone/, 0xb9621e, 'layers'], [/sandstone_top/, 0xdfd6aa, 'stone', .06], [/chiseled_sandstone/, 0xd8ca98, 'tile'], [/cut_sandstone/, 0xd9cd9d, 'tile'], [/sandstone/, 0xd8cb9b, 'layers'], [/sand/, 0xdbcfa3, 'stone', .12],
		[/orange_terracotta/, 0xa15325, 'stone', .06], [/pink_terracotta/, 0xa14e4e, 'stone', .06], [/cactus_top/, 0x567f2c, 'tile'], [/cactus/, 0x55802b, 'pillar'], [/water/, 0xd8d8d8, 'water'], [/^stone$/, 0x7d7d7d, 'stone', .16]
	];
	return function (name) {
		const row = LIST.find(l => l[0].test(name)) || [0, 0x8a80a8, 'stone'];
		const s = sheet(name, row[1]);
		typeof row[2] === 'function' ? row[2](s) : kinds[row[2]](s, ...row.slice(3));
		return s.out;
	};
})();
