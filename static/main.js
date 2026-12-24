const siteData = { projects: [], socials: [] };

// Navigation
const menuToggle = document.getElementById('menu-toggle');
const navLinks = document.getElementById('nav-links');
const sections = [...document.querySelectorAll('section')];

function setMenu(open) {
	navLinks.classList.toggle('active', open);
	menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('active')));

document.addEventListener('click', (e) => {
	if (e.target.closest('#nav-links a') || !e.target.closest('#nav-links, #menu-toggle')) {
		setMenu(false);
	}
});

document.addEventListener('keydown', (e) => {
	if (e.key === 'Escape') setMenu(false);
});

let currentSection = 0;

const sectionObserver = new IntersectionObserver(
	(entries) => {
		// One call can bring several changes: the last one is where the page ended up
		const entry = entries.filter((e) => e.isIntersecting).pop();
		if (!entry) return;

		currentSection = sections.indexOf(entry.target);
		navLinks.querySelectorAll('a').forEach((link) => {
			if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'true');
			else link.removeAttribute('aria-current');
		});
		history.replaceState(
			null,
			'',
			currentSection ? `#${entry.target.id}` : location.pathname + location.search
		);
	},
	{ rootMargin: '-50% 0px -50% 0px' }
);
sections.forEach((section) => sectionObserver.observe(section));

// One wheel gesture = one section, only where every section fits on screen
let lastScrollTime = 0;

document.addEventListener(
	'wheel',
	(event) => {
		const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
		const terminalOpen = document.querySelector('.terminal-output.show');
		const fits = sections.every((section) => section.offsetHeight <= window.innerHeight + 1);

		if (event.ctrlKey || sideways || terminalOpen || !fits || window.innerWidth <= 768) return;

		event.preventDefault();
		if (Date.now() - lastScrollTime < 1000) return;

		const target = sections[currentSection + Math.sign(event.deltaY)];
		if (target) {
			lastScrollTime = Date.now();
			target.scrollIntoView();
		}
	},
	{ passive: false }
);

const bioText = document.getElementById('bio-text');
const messages = [
	['es', 'Nos vemos en el futuro'],
	['en', 'See you in the future'],
	['fr', 'À bientôt dans le futur'],
	['it', 'Ci vediamo nel futuro'],
	['sv', 'Vi ses i framtiden'],
	['de', 'Wir sehen uns in der Zukunft'],
	['pt', 'Até breve no futuro'],
	['ja', '未来で会いましょう'],
	['zh', '我们未来见'],
	['ru', 'Увидимся в будущем'],
	['pt-BR', 'Nos vemos no futuro'],
	['da', 'Vi ses i fremtiden'],
	['nl', 'Tot ziens in de toekomst'],
	['ar', 'نلتقي في المستقبل'],
	['hi', 'भविष्य में मिलते हैं'],
	['ko', '미래에서 만나요'],
	['tr', 'Gelecekte görüşürüz'],
	['fi', 'Nähdään tulevaisuudessa'],
	['cs', 'Na shledanou v budoucnosti'],
	['pl', 'Do zobaczenia w przyszłości'],
	['ro', 'Ne vedem în viitor'],
	['el', 'Θα τα πούμε στο μέλλον'],
	['he', 'נתראה בעתיד'],
	['id', 'Sampai jumpa di masa depan'],
	['th', 'เจอกันในอนาคต'],
	['vi', 'Hẹn gặp lại trong tương lai'],
	['si', 'අනාගතයේදී හමුවෙමු']
];
let messageIndex = 0;

setInterval(() => {
	if (document.hidden) return;
	bioText.style.opacity = '0';
	setTimeout(() => {
		messageIndex = (messageIndex + 1) % messages.length;
		[bioText.lang, bioText.textContent] = messages[messageIndex];
		bioText.style.opacity = '1';
	}, 500);
}, 3000);

// Socials and projects: everything comes from socials.json and projects.json.
// "slug" picks the LittleLink button style and "icon" its image: https://littlelink.io
const iconURL = (name) => `https://littlelink.io/images/icons/${name}.svg`;
const eventName = (text) => text.toLowerCase().replace(/\s+/g, '_');

async function loadJSON(name) {
	const response = await fetch(`./${name}.json`);
	if (!response.ok) throw new Error(`${name}.json: HTTP ${response.status}`);
	return (siteData[name] = await response.json());
}

const socialsReady = loadJSON('socials')
	.then((socials) => {
		document.getElementById('socials-container').innerHTML = socials
			.map(({ name, url, slug = name.toLowerCase(), icon = name.toLowerCase() }) => {
				return `<a class="button button-${slug}"
					href="https://${url}"
					target="_blank"
					rel="me noopener noreferrer"
					data-umami-event="social-${eventName(name)}">
					<img class="icon" src="${iconURL(icon)}" alt="" width="24" height="24" />
					<h3>${name}</h3>
				</a>`;
			})
			.join('');
	})
	.catch((error) => console.error('Error loading socials:', error));

function projectCard({ image, title, description, links }) {
	const linksHTML = links
		.map(
			({ name, slug, url }) => `<a href="https://${url}"
				target="_blank"
				rel="noopener noreferrer"
				aria-label="${title}: ${name}"
				data-umami-event="project-${eventName(name)}-${eventName(title)}">
				<img class="icon" src="${iconURL(slug)}" alt="" width="20" height="20" />${name}
			</a>`
		)
		.join('');

	return `<article class="project-card">
		<img src="${image}" alt="" width="218" height="120" loading="lazy" />
		<h3>${title}</h3>
		<p>${description}</p>
		<div class="project-links">${linksHTML}</div>
	</article>`;
}

// Endless strip: every set is identical, so jumping back one set cannot be seen.
// It moves on its own and can be dragged or swiped both ways
function startCarousel(carousel, count, sets) {
	const wrapper = carousel.parentElement;
	const firstSet = carousel.firstElementChild;
	const lap = count * 9000;
	const motion = carousel.animate(
		[{ transform: 'none' }, { transform: `translateX(${-100 / sets}%)` }],
		{ duration: lap, iterations: Infinity }
	);
	// Far from zero, so there is always room to go backwards
	motion.currentTime = lap * 1000;

	const holds = new Set();
	const hold = (reason) => {
		holds.add(reason);
		motion.pause();
	};
	const release = (reason) => {
		holds.delete(reason);
		if (!holds.size) motion.play();
	};
	const move = (pixels) => {
		motion.currentTime -= (pixels / firstSet.offsetWidth) * lap;
	};

	let drag = null;
	let glide;
	let rest;

	// After a swipe it slows down little by little and then goes on by itself
	function glideFrom(speed, time) {
		glide = requestAnimationFrame((now) => {
			const elapsed = Math.max(0, now - time);
			move(speed * elapsed);
			const next = speed * 0.996 ** elapsed;
			if (Math.abs(next) > 0.03) return glideFrom(next, now);
			release('glide');
		});
	}

	wrapper.addEventListener('pointerdown', (e) => {
		if (!e.isPrimary || e.button) return;
		cancelAnimationFrame(glide);
		clearTimeout(rest);
		holds.delete('glide');
		drag = { id: e.pointerId, from: e.clientX, x: e.clientX, time: e.timeStamp, speed: 0 };
		hold('drag');
	});

	wrapper.addEventListener('pointermove', (e) => {
		if (e.pointerId !== drag?.id) return;
		if (!drag.moved) {
			if (Math.abs(e.clientX - drag.from) < 6) return;
			drag.moved = true;
			drag.x = e.clientX;
			wrapper.setPointerCapture(e.pointerId);
		}
		const distance = e.clientX - drag.x;
		const elapsed = Math.max(1, e.timeStamp - drag.time);
		move(distance);
		drag.speed = drag.speed * 0.4 + (distance / elapsed) * 0.6;
		drag.x = e.clientX;
		drag.time = e.timeStamp;
	});

	let draggedAt = 0;
	const drop = (e) => {
		if (e.pointerId !== drag?.id) return;
		const { moved, speed, time } = drag;
		drag = null;

		if (moved) {
			draggedAt = e.timeStamp;
			hold('glide');
			glideFrom(e.timeStamp - time < 80 ? speed : 0, performance.now());
			release('drag');
		} else {
			// A tap stops it for a moment, to read or to reach a link
			rest = setTimeout(release, e.pointerType === 'mouse' ? 0 : 3000, 'drag');
		}
	};
	wrapper.addEventListener('pointerup', drop);
	wrapper.addEventListener('pointercancel', drop);

	// Dragging over a link does not open it
	wrapper.addEventListener('dragstart', (e) => e.preventDefault());
	wrapper.addEventListener(
		'click',
		(e) => {
			if (e.timeStamp - draggedAt > 50) return;
			e.preventDefault();
			e.stopPropagation();
		},
		true
	);

	wrapper.addEventListener(
		'wheel',
		(e) => {
			if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
			e.preventDefault();
			move(-e.deltaX);
		},
		{ passive: false }
	);

	carousel.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && hold('mouse'));
	carousel.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && release('mouse'));

	// With the keyboard, the card in use comes into view
	carousel.addEventListener('focusin', (e) => {
		if (!e.target.matches(':focus-visible')) return;
		hold('focus');
		const card = e.target.closest('.project-card').getBoundingClientRect();
		const strip = wrapper.getBoundingClientRect();
		if (card.left < strip.left || card.right > strip.right) {
			move(strip.left + (strip.width - card.width) / 2 - card.left);
		}
	});
	carousel.addEventListener('focusout', () => release('focus'));

	// All the images are ready before their turn, so no empty card ever comes in
	new IntersectionObserver(
		([entry], observer) => {
			if (!entry.isIntersecting) return;
			carousel.querySelectorAll('img').forEach((image) => (image.loading = 'eager'));
			observer.disconnect();
		},
		{ rootMargin: '50%' }
	).observe(wrapper);
}

const projectsReady = loadJSON('projects')
	.then((projects) => {
		const carousel = document.getElementById('projects-carousel');
		const cards = projects.map(projectCard).join('');

		// Enough copies to fill the 1400px strip while one full set scrolls by
		const sets = 1 + Math.ceil(1400 / (projects.length * 252));
		const copy = `<div class="projects-set projects-copy" aria-hidden="true">${cards}</div>`;
		carousel.innerHTML = `<div class="projects-set">${cards}</div>${copy.repeat(sets - 1)}`;
		carousel.querySelectorAll('.projects-copy a').forEach((link) => (link.tabIndex = -1));
		startCarousel(carousel, projects.length, sets);
	})
	.catch((error) => console.error('Error loading projects:', error));

// Structured data for search engines
Promise.all([socialsReady, projectsReady]).then(() => {
	const script = document.getElementById('structured-data');
	const data = JSON.parse(script.textContent);
	const { mainEntity: person } = data['@graph'].find((item) => item['@type'] === 'ProfilePage');

	person.sameAs = siteData.socials.map(({ url }) => `https://${url}`);
	data['@graph'].push(
		...siteData.projects.map(({ title, description, image, links }) => ({
			'@type': 'CreativeWork',
			name: title,
			description,
			image,
			url: `https://${links[0].url}`,
			creator: { '@id': person['@id'] }
		}))
	);
	script.textContent = JSON.stringify(data);
});
