// Live Discord presence through Lanyard (https://github.com/Phineas/lanyard).
(() => {
	const root = document.getElementById('presence');
	const userId = root?.dataset.user;
	if (!userId) return;

	const MUSIC_TIME = 12000;
	const OTHER_TIME = 6000;
	const SCROLL_SPEED = 45; // Pixels per second
	const SCROLL_HOLD = 1800;
	const VERBS = {
		0: 'Playing',
		1: 'Streaming',
		2: 'Listening to',
		3: 'Watching',
		5: 'Competing in'
	};
	const STATUS = { online: 'Online', idle: 'Away', dnd: 'Do not disturb', offline: 'Offline' };

	const appIcons = new Map();
	const animatedImages = new Set();
	let presence = null;
	let slides = [];
	let index = 0;
	let card = null;
	let rotation;
	let shownAt = 0;
	let hovered = false;
	let previousSong = null;

	// Data

	function appIcon(id) {
		if (!id) return null;
		if (!appIcons.has(id)) {
			appIcons.set(id, null);
			fetch(`https://discord.com/api/v10/applications/${id}/rpc`)
				.then((response) => (response.ok ? response.json() : {}))
				.then(({ icon }) => {
					if (!icon) return;
					appIcons.set(
						id,
						`https://cdn.discordapp.com/app-icons/${id}/${icon}.png?size=128`
					);
					update(presence);
				})
				.catch(() => {});
		}
		return appIcons.get(id);
	}

	function activityImage({ assets, application_id: app }) {
		const image = assets?.large_image ?? assets?.small_image;
		if (!image) return appIcon(app);

		const [, type, id] = image.match(/^(\w+):(.+)$/) ?? [];
		if (type === 'mp') return `https://media.discordapp.net/${id}`;
		if (type === 'spotify') return `https://i.scdn.co/image/${id}`;
		if (type === 'youtube') return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
		if (type === 'twitch') {
			return `https://static-cdn.jtvnw.net/previews-ttv/live_user_${id}-320x180.jpg`;
		}
		return type ? null : `https://cdn.discordapp.com/app-assets/${app}/${image}.png?size=128`;
	}

	// Discord freezes animated covers unless asked. AVIF goes first because it weighs about
	// 0.3 MB. The same cover as WebP takes 2 or 3, so it is only for browsers without AVIF
	function animatedVersions(image) {
		if (!image?.startsWith('https://media.discordapp.net/external/')) return [];
		return ['avif', 'webp'].map(
			(format) => `${image}?format=${format}&animated=true&width=224&height=224`
		);
	}

	// Links set by the player or the game. Spotify can send URIs. Links to Discord are ignored
	function link(url) {
		const web = url?.replace(
			/^spotify:(\w+):(\w+)$/,
			(_, type, id) => `https://open.spotify.com/${type}/${id}`
		);
		if (!URL.canParse(web)) return null;
		const { protocol, hostname } = new URL(web);
		return /^https?:$/.test(protocol) && !/(^|\.)discord(app)?\.(com|gg)$/.test(hostname)
			? web
			: null;
	}

	// Same as in Discord: the cover opens the album, the title the song and the text the artist
	function getMusic({ spotify, activities }) {
		const listening = activities.filter(({ type }) => type === 2);
		const spotifyActivity = spotify && listening.find(({ name }) => name === 'Spotify');

		const music = listening
			.filter((activity) => activity !== spotifyActivity)
			.map((activity) => {
				const titleURL = link(activity.details_url);
				const imageURL = link(activity.assets?.large_url);
				return {
					kind: 'music',
					label: `Listening to ${activity.name}`,
					title: activity.details ?? activity.name,
					titleURL: titleURL ?? imageURL,
					text: [{ text: activity.state, url: link(activity.state_url) }],
					image: activityImage(activity),
					imageURL: imageURL ?? titleURL,
					...activity.timestamps
				};
			});
		if (!spotify) return music;

		const track = spotify.track_id && `https://open.spotify.com/track/${spotify.track_id}`;
		const artistURL = link(spotifyActivity?.state_url);
		const artists = (spotify.artist ?? '').split('; ');
		return [
			{
				kind: 'music',
				label: 'Listening to Spotify',
				title: spotify.song,
				titleURL: link(spotifyActivity?.details_url) ?? track,
				text: artistURL
					? [{ text: artists.join(', '), url: artistURL }]
					: artists.map((text) => ({
							text,
							url: `https://open.spotify.com/search/${encodeURIComponent(text)}/artists`
						})),
				separator: ', ',
				image: spotify.album_art_url,
				imageURL: link(spotifyActivity?.assets?.large_url) ?? track,
				...spotify.timestamps
			},
			...music
		];
	}

	function getOthers({ activities }) {
		const others = activities.filter(({ type }) => type !== 2 && type in VERBS);
		const hasText = ({ details, state }) => Boolean(details ?? state);

		return others
			.filter(
				(activity) =>
					// Discord can also list the bare game next to its detailed activity
					hasText(activity) ||
					!others.some((other) => other.name === activity.name && hasText(other))
			)
			.map((activity) => {
				const url = link(activity.url);
				const detailsURL = link(activity.details_url);
				const imageURL = link(activity.assets?.large_url);
				return {
					kind: 'game',
					label: VERBS[activity.type],
					title: activity.name,
					titleURL: url ?? detailsURL ?? imageURL,
					text: [
						{ text: activity.details, url: detailsURL },
						{ text: activity.state, url: link(activity.state_url) }
					],
					separator: ' · ',
					image: activityImage(activity),
					imageURL: imageURL ?? url ?? detailsURL,
					start: activity.timestamps?.start
				};
			});
	}

	function getIdle({ discord_user: user, discord_status: status, activities }) {
		const custom = activities.find(({ type }) => type === 4);
		const extension = user.avatar?.startsWith('a_') ? 'gif' : 'webp';
		return {
			kind: 'idle',
			label: STATUS[status],
			title: user.display_name ?? user.global_name ?? user.username,
			text: [{ text: custom?.state ?? `@${user.username}` }],
			image:
				user.avatar &&
				`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${extension}?size=128`
		};
	}

	// Music leads: it goes first, stays longer and comes back after every other activity
	function buildSlides(data) {
		const [song, ...moreMusic] = getMusic(data);
		const others = [...moreMusic, ...getOthers(data)];
		if (!song) return others.length ? others : [getIdle(data)];
		return others.length ? others.flatMap((other) => [song, other]) : [song];
	}

	// Rendering

	const element = (tag, className, text = '') => {
		const node = document.createElement(tag);
		node.className = className;
		node.textContent = text;
		return node;
	};

	const clock = (ms) => {
		const seconds = Math.max(0, Math.floor(ms / 1000));
		const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
		const tail = `${String(m).padStart(h ? 2 : 1, '0')}:${String(s).padStart(2, '0')}`;
		return h ? `${h}:${tail}` : tail;
	};

	function tick() {
		const slide = slides[index];
		if (!card || !slide?.start) return;

		const time = card.querySelector('.presence-time');
		const elapsed = Date.now() - slide.start;
		if (slide.end) {
			const total = slide.end - slide.start;
			const progress = Math.min(1, Math.max(0, elapsed / total));
			card.style.setProperty('--progress', progress);
			time.textContent = `${clock(progress * total)} / ${clock(total)}`;
		} else {
			time.textContent = clock(elapsed);
		}
	}

	// A link when there is somewhere to go, plain text otherwise
	function linkable(tag, className, text, url) {
		const node = element(url ? 'a' : tag, className, text);
		if (url) {
			node.href = url;
			node.target = '_blank';
			node.rel = 'noopener noreferrer';
			node.dataset.umamiEvent = 'presence-link';
		}
		return node;
	}

	const textOf = ({ text, separator = '' }) =>
		text
			.map((part) => part.text)
			.filter(Boolean)
			.join(separator);

	// The still cover shows up at once and the animated one replaces it when it is ready
	function showImage(image, still) {
		const versions = animatedVersions(still);
		const loaded = versions.find((url) => animatedImages.has(url));
		image.src = loaded ?? still;
		if (loaded || navigator.connection?.saveData) return;

		const loader = new Image();
		const next = () => {
			if (versions.length) loader.src = versions.shift();
		};
		loader.onload = () => {
			animatedImages.add(loader.src);
			image.src = loader.src;
		};
		loader.onerror = next;
		next();
	}

	// One line of text. The inner element slides when it does not fit
	function line(className, ...content) {
		const outer = element('div', `presence-line ${className}`);
		const inner = element('span', 'presence-slider');
		inner.append(...content);
		outer.append(inner);
		return outer;
	}

	// Slides every long line back and forth. "from" keeps the position of a replaced card
	function slideTexts(from) {
		card.slideTime = 0;
		card.querySelectorAll('.presence-slider').forEach((slider, i) => {
			const [running] = slider.getAnimations();
			const [replaced] = from?.querySelectorAll('.presence-slider')[i]?.getAnimations() ?? [];
			const currentTime = (running ?? replaced)?.currentTime ?? 0;
			running?.cancel();

			const distance = slider.offsetWidth - slider.parentElement.clientWidth;
			if (distance < 1) return;

			const duration = (distance / SCROLL_SPEED) * 1000 + SCROLL_HOLD * 2;
			const hold = SCROLL_HOLD / duration;
			const [start, end] = ['none', `translateX(${-distance}px)`];
			slider.animate(
				[
					{ transform: start },
					{ transform: start, offset: hold },
					{ transform: end, offset: 1 - hold },
					{ transform: end }
				],
				{ duration, iterations: Infinity, direction: 'alternate' }
			).currentTime = currentTime;
			card.slideTime = Math.max(card.slideTime, duration);
		});
	}

	function buildCard(slide) {
		const next = element('div', `presence-card presence-${slide.kind}`);

		const art = linkable('div', 'presence-art', '', slide.imageURL);
		if (slide.imageURL) art.setAttribute('aria-label', slide.title);
		if (slide.image) {
			const image = element('img', '');
			image.alt = '';
			image.onerror = () => image.remove();
			showImage(image, slide.image);
			art.append(image);
			next.style.setProperty('--art', `url(${JSON.stringify(slide.image)})`);
		}
		const dot = element('span', `presence-dot ${presence.discord_status}`);
		dot.title = STATUS[presence.discord_status] ?? '';
		art.append(dot);

		const head = element('div', 'presence-head');
		head.append(line('presence-label', slide.label), element('span', 'presence-time'));

		const title = line('presence-title', linkable('span', '', slide.title, slide.titleURL));
		title.title = slide.title;

		const info = element('div', 'presence-info');
		info.append(head, title);

		const parts = slide.text.filter(({ text }) => text);
		if (parts.length) {
			const text = line(
				'presence-text',
				...parts.flatMap((part, i) => [
					...(i ? [slide.separator] : []),
					linkable('span', '', part.text, part.url)
				])
			);
			text.title = textOf(slide);
			info.append(text);
		}
		if (slide.start && slide.end) info.append(element('div', 'presence-bar'));

		next.append(art, info);
		return next;
	}

	function render(slide, animate = true) {
		const previous = card;
		card = buildCard(slide);

		if (previous && !animate) {
			card.classList.add('still');
			previous.after(card);
			slideTexts(previous);
			previous.remove();
		} else {
			root.append(card);
			slideTexts();
			shownAt = Date.now();
			if (previous) {
				previous.classList.remove('still');
				previous.classList.add('leaving');
				previous.inert = true;
				setTimeout(() => previous.remove(), 400);
			}
		}
		tick();
	}

	// When the slide has had its time and every long text was shown to the end
	function slideEnd() {
		const base = slides[index].kind === 'music' ? MUSIC_TIME : OTHER_TIME;
		return shownAt + Math.max(base, card.slideTime);
	}

	function schedule() {
		clearTimeout(rotation);
		if (slides.length < 2 || hovered || document.hidden) return;

		rotation = setTimeout(() => {
			index = (index + 1) % slides.length;
			render(slides[index]);
			schedule();
		}, slideEnd() - Date.now());
	}

	// What the card shows, without the clock
	const signature = (slide) => slide && JSON.stringify({ ...slide, start: 0, end: !!slide.end });

	function update(data) {
		const before = slides[index];

		presence = data;
		slides = buildSlides(data);
		root.classList.add('ready');

		// A new song always takes the stage. Otherwise stay on what was showing
		const oldSong = previousSong;
		previousSong = slides[0].kind === 'music' ? slides[0].title : null;
		const newSong = previousSong && previousSong !== oldSong;
		const isSame = (slide) => slide?.kind === before?.kind && slide?.title === before?.title;
		const position = isSame(slides[index]) ? index : slides.findIndex(isSame);
		index = newSong ? 0 : Math.max(0, position);

		const dot = card?.querySelector('.presence-dot');
		if (dot) dot.className = `presence-dot ${data.discord_status}`;

		// Editors and games change their text all the time: only a new slide gets the
		// transition and its full time again
		const sameSlide = !newSong && position >= 0;
		if (signature(before) !== signature(slides[index])) render(slides[index], !sameSlide);
		else tick();
		schedule();
	}

	// Connection

	let socket;
	let heartbeat;
	let reconnection;
	let retries = 0;
	let tracked = true;

	function connect() {
		clearTimeout(reconnection);
		if (!tracked || document.hidden || socket) return;

		const current = (socket = new WebSocket('wss://api.lanyard.rest/socket'));

		current.addEventListener('message', ({ data }) => {
			const { op, d } = JSON.parse(data);

			if (op === 1) {
				current.send(JSON.stringify({ op: 2, d: { subscribe_to_id: userId } }));
				clearInterval(heartbeat);
				heartbeat = setInterval(
					() => current.send(JSON.stringify({ op: 3 })),
					d.heartbeat_interval
				);
			} else if (op === 0) {
				retries = 0;
				if (d?.discord_user) return update(d);
				tracked = false;
				console.info('Discord presence: join discord.gg/lanyard to enable the widget');
				current.close();
			}
		});

		current.addEventListener('close', () => {
			if (socket !== current) return;
			socket = null;
			clearInterval(heartbeat);
			reconnection = setTimeout(connect, Math.min(60000, 2000 * 2 ** retries++));
		});
	}

	document.addEventListener('visibilitychange', () => {
		if (document.hidden) {
			const old = socket;
			socket = null;
			clearInterval(heartbeat);
			clearTimeout(rotation);
			old?.close();
		} else {
			connect();
			if (!card) return;
			shownAt = Date.now();
			schedule();
		}
	});

	// Nothing moves away from under the mouse
	const setHovered = (value) => (event) => {
		if (event.pointerType !== 'mouse') return;
		hovered = value;
		if (!card) return;
		// One more second after leaving
		if (!value) shownAt += Math.max(0, Date.now() + 1000 - slideEnd());
		schedule();
	};
	root.addEventListener('pointerenter', setHovered(true));
	root.addEventListener('pointerleave', setHovered(false));

	// The space for the text changes with the screen and when the font loads
	const remeasure = () => {
		if (!card) return;
		slideTexts();
		schedule();
	};
	new ResizeObserver(remeasure).observe(root);
	document.fonts.ready.then(remeasure);

	setInterval(tick, 1000);
	connect();

	// Used by the "np" terminal command
	window.getPresence = () =>
		presence && [...new Set(slides)].map((slide) => ({ ...slide, text: textOf(slide) }));
})();
