const menuToggle = document.getElementById('menu-toggle');
const navLinks = document.getElementById('nav-links');

if (menuToggle && navLinks) {
	menuToggle.addEventListener('click', (e) => {
		e.stopPropagation();
		navLinks.classList.toggle('active');
	});

	navLinks.querySelectorAll('a').forEach((link) => {
		link.addEventListener('click', () => {
			navLinks.classList.remove('active');
		});
	});

	document.addEventListener('click', (e) => {
		if (!navLinks.contains(e.target) && !menuToggle.contains(e.target)) {
			navLinks.classList.remove('active');
		}
	});
}

let isScrolling = false;
let lastScrollTime = 0;

document.addEventListener(
	'wheel',
	(event) => {
		const terminalOutput = document.getElementById('terminal-output');
		if (terminalOutput && terminalOutput.classList.contains('show')) {
			return;
		}

		if (window.innerWidth > 768) {
			const now = Date.now();
			if (now - lastScrollTime < 1000) {
				event.preventDefault();
				return;
			}

			event.preventDefault();

			if (isScrolling) return;

			const sections = document.querySelectorAll('section');
			const currentScroll = window.scrollY;
			const viewportHeight = window.innerHeight;

			let currentSectionIndex = -1;
			sections.forEach((section, index) => {
				const rect = section.getBoundingClientRect();
				if (Math.abs(rect.top) < viewportHeight / 2) {
					currentSectionIndex = index;
				}
			});

			let targetSection;
			if (event.deltaY > 0) {
				if (currentSectionIndex < sections.length - 1) {
					targetSection = sections[currentSectionIndex + 1];
				}
			} else {
				if (currentSectionIndex > 0) {
					targetSection = sections[currentSectionIndex - 1];
				}
			}

			if (targetSection) {
				isScrolling = true;
				lastScrollTime = now;
				targetSection.scrollIntoView({ behavior: 'smooth' });
				window.history.pushState(null, null, `#${targetSection.id}`);

				setTimeout(() => {
					isScrolling = false;
				}, 1000);
			}
		}
	},
	{ passive: false }
);

let touchStartY = 0;
let touchEndY = 0;

document.addEventListener(
	'touchstart',
	(e) => {
		const terminalOutput = document.getElementById('terminal-output');
		if (terminalOutput && terminalOutput.classList.contains('show')) {
			return;
		}
		touchStartY = e.changedTouches[0].screenY;
	},
	{ passive: true }
);

document.addEventListener(
	'touchend',
	(e) => {
		const terminalOutput = document.getElementById('terminal-output');
		if (terminalOutput && terminalOutput.classList.contains('show')) {
			return;
		}
		touchEndY = e.changedTouches[0].screenY;
		handleSwipe();
	},
	{ passive: true }
);

function handleSwipe() {
	const swipeThreshold = 50;
	const diff = touchStartY - touchEndY;

	if (Math.abs(diff) > swipeThreshold) {
		const sections = document.querySelectorAll('section');
		const currentScroll = window.scrollY;
		const viewportHeight = window.innerHeight;

		let currentSectionIndex = -1;
		sections.forEach((section, index) => {
			const rect = section.getBoundingClientRect();
			if (Math.abs(rect.top) < viewportHeight / 2) {
				currentSectionIndex = index;
			}
		});

		let targetSection;
		if (diff > 0) {
			if (currentSectionIndex < sections.length - 1) {
				targetSection = sections[currentSectionIndex + 1];
			}
		} else {
			if (currentSectionIndex > 0) {
				targetSection = sections[currentSectionIndex - 1];
			}
		}

		if (targetSection) {
			targetSection.scrollIntoView({ behavior: 'smooth' });
			window.history.pushState(null, null, `#${targetSection.id}`);
		}
	}
}

document.querySelectorAll('.navbar a').forEach((link) => {
	link.addEventListener('click', (event) => {
		event.preventDefault();
		const targetId = event.target.getAttribute('href').slice(1);
		const targetSection = document.getElementById(targetId);
		if (targetSection) {
			targetSection.scrollIntoView({ behavior: 'smooth' });
			window.history.pushState(null, null, `#${targetId}`);
		}
	});
});

document.addEventListener('DOMContentLoaded', function () {
	const nowPlaying = document.getElementById('now-playing');
	if (nowPlaying) {
		setTimeout(() => {
			nowPlaying.style.opacity = '1';
		}, 2000);
	}

	const bioTextElement = document.getElementById('bio-text');
	if (bioTextElement) {
		const messages = [
			'See you in the future',
			'À bientôt dans le futur',
			'Ci vediamo nel futuro',
			'Vi ses i framtiden',
			'Wir sehen uns in der Zukunft',
			'Até breve no futuro',
			'未来で会いましょう',
			'我们未来见',
			'Увидимся в будущем',
			'Nos vemos en el futuro',
			'Nos vemos no futuro',
			'Vi ses i fremtiden',
			'Tot ziens in de toekomst',
			'مستقبلاً نلتقي',
			'भविष्य में मिलते हैं',
			'미래에서 만나요',
			'Görüşürüz gelecekte',
			'Nähdään tulevaisuudessa',
			'Na shledanou v budoucnosti',
			'Do zobaczenia w przyszłości',
			'Te vedem în viitor',
			'Θα τα πούμε στο μέλλον',
			'תתראה בעתיד',
			'Jumpa di masa depan',
			'เจอกันในอนาคต',
			'Hẹn gặp lại trong tương lai',
			'අනාගතයේදී හමුවෙමු'
		];

		let currentIndex = 0;

		function changeBioText() {
			bioTextElement.style.opacity = '0';
			setTimeout(() => {
				currentIndex = (currentIndex + 1) % messages.length;
				bioTextElement.textContent = messages[currentIndex];
				bioTextElement.style.opacity = '1';
			}, 500);
		}

		setInterval(changeBioText, 3000);
	}

	const sections = document.querySelectorAll('section');
	const backgrounds = document.querySelectorAll('.background');

	function adjustOpacity() {
		sections.forEach((section, index) => {
			const rect = section.getBoundingClientRect();
			const visiblePercentage = Math.max(
				0,
				Math.min(1, (window.innerHeight - rect.top) / rect.height)
			);
			if (backgrounds[index]) {
				backgrounds[index].style.opacity =
					visiblePercentage > 0 ? 0.2 + visiblePercentage * 0.15 : 0;
			}
		});
	}

	window.addEventListener('scroll', adjustOpacity);
	adjustOpacity();

	if (window.location.hash) {
		setTimeout(() => {
			const target = document.querySelector(window.location.hash);
			if (target) {
				target.scrollIntoView({ behavior: 'smooth' });
			}
		}, 100);
	}
});

fetch('./socials.json')
	.then((response) => response.json())
	.then((data) => {
		const socialsContainer = document.getElementById('socials-container');
		if (socialsContainer) {
			data.forEach((social) => {
				const slug = social.slug ?? social.name.toLowerCase();
				const logo = social.icon ?? social.name.toLowerCase();
				const name = social.name;

				const button = document.createElement('a');
				button.classList.add('button', `button-${slug}`);
				button.href = `https://${social.url}`;
				button.target = '_blank';
				button.rel = 'noopener noreferrer';
				button.role = 'button';
				button.dataset.umamiEvent = `social-${social.name.toLowerCase().replace(/\s+/g, '_')}`;
				button.innerHTML = `<img src="https://cdn.statically.io/gh/sethcottle/littlelink/main/images/icons/${logo}.svg" alt="${name} Logo" loading="lazy" />${name}`;

				socialsContainer.appendChild(button);
			});
		}
	})
	.catch((error) => console.error('Error loading socials:', error));

fetch('./projects.json')
	.then((response) => response.json())
	.then((data) => {
		const carousel = document.getElementById('projects-carousel');
		if (carousel && data.length > 0) {
			const minCards = 20;
			const repeatCount = Math.ceil(minCards / data.length);

			const projectsHTML = [];
			for (let i = 0; i < repeatCount; i++) {
				data.forEach((project) => {
					const linksHTML = project.links
						.map(
							(link) =>
								`<a href="https://${link.url}" 
									data-umami-event="project-${link.name.toLowerCase()}-${project.title.toLowerCase().replace(/\s+/g, '_')}" 
									target="_blank" 
									rel="noopener noreferrer">
									<img src="https://cdn.statically.io/gh/sethcottle/littlelink/main/images/icons/${link.slug}.svg" 
										alt="${link.name}" 
										loading="lazy" /> 
									${link.name}
								</a>`
						)
						.join('');

					projectsHTML.push(`
						<div class="project-card">
							<img src="${project.image}" alt="${project.title} Image" loading="lazy" />
							<h2>${project.title}</h2>
							<p>${project.description}</p>
							<div class="project-links">
								${linksHTML}
							</div>
						</div>
					`);
				});
			}

			carousel.innerHTML = projectsHTML.join('');

			const cardWidth = 250;
			const gap = 32;

			let position = 0;
			const speed = 0.5;
			let animationId;
			let isPaused = false;

			function animate() {
				if (!isPaused) {
					position -= speed;

					if (Math.abs(position) >= (cardWidth + gap) * data.length) {
						position = 0;
					}

					carousel.style.transform = `translateX(${position}px)`;
				}
				animationId = requestAnimationFrame(animate);
			}

			const projectCards = carousel.querySelectorAll('.project-card');
			projectCards.forEach((card) => {
				card.addEventListener('mouseenter', () => {
					isPaused = true;
					carousel.classList.add('paused');
				});

				card.addEventListener('mouseleave', () => {
					isPaused = false;
					carousel.classList.remove('paused');
				});
			});

			animate();
		}
	})
	.catch((error) => console.error('Error loading projects:', error));

if ('IntersectionObserver' in window) {
	const imageObserver = new IntersectionObserver((entries, observer) => {
		entries.forEach((entry) => {
			if (entry.isIntersecting) {
				const img = entry.target;
				if (img.dataset.src) {
					img.src = img.dataset.src;
					img.removeAttribute('data-src');
					observer.unobserve(img);
				}
			}
		});
	});

	document.querySelectorAll('img[data-src]').forEach((img) => {
		imageObserver.observe(img);
	});
}
