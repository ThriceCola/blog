const pageLoadBound = new Set<string>();

function hasPixels(img: HTMLImageElement) {
	return img.naturalWidth > 0;
}

function revealUnderLqip(img: HTMLImageElement, wrapper: HTMLElement) {
	// Lazy images can fire load before any bitmap exists. The inline onload
	// would already have cleared the preview, leaving a white frame for the
	// rest of the download. Wait until pixels are real, then fade.
	if (wrapper.dataset.lqipDone || !hasPixels(img)) return;
	wrapper.dataset.lqipDone = "1";
	wrapper.style.setProperty("--opacity", "1");
	img.classList.add("loaded");
	wrapper.offsetHeight;
	requestAnimationFrame(() => {
		wrapper.style.setProperty("--opacity", "0");
	});
}

function revealImage(img: HTMLImageElement, onReady: () => void) {
	if (img.complete) {
		img.style.transition = "none";
		onReady();
		img.offsetHeight;
		img.style.transition = "";
		return;
	}
	img.addEventListener("load", onReady, { once: true });
	img.addEventListener("error", onReady, { once: true });
}

export function initLqipImages(root: ParentNode = document) {
	root.querySelectorAll<HTMLElement>("[data-astro-lqip]").forEach((wrapper) => {
		const img = wrapper.querySelector("img");
		if (!img || img.dataset.lqipInit) return;
		img.dataset.lqipInit = "1";
		// The component's onload attribute clears the preview on load, which
		// for loading="lazy" can run before the download finishes.
		img.removeAttribute("onload");
		img.onload = null;
		if (img.complete && hasPixels(img)) {
			wrapper.dataset.lqipDone = "1";
			wrapper.classList.add("lqip-cached");
			img.style.transition = "none";
			img.classList.add("loaded");
			img.offsetHeight;
			img.style.transition = "";
			return;
		}
		wrapper.style.setProperty("--opacity", "1");
		const onLoad = () => {
			if (hasPixels(img)) {
				revealUnderLqip(img, wrapper);
				return;
			}
			// Early load with an empty bitmap. decode() stays pending until
			// the bytes are actually decoded, then the preview can leave.
			img.decode?.().then(
				() => revealUnderLqip(img, wrapper),
				() => revealUnderLqip(img, wrapper),
			);
		};
		img.addEventListener("load", onLoad);
		img.addEventListener("error", () => {
			wrapper.dataset.lqipDone = "1";
			img.classList.add("loaded");
		}, { once: true });
		// The early load may already have fired before this script ran, so
		// the listener above never sees it. decode() resolves when the
		// bitmap exists. Skip cards still hidden, so this doesn't pull
		// their files early.
		if (!img.closest(".hidden-post")) {
			img.decode?.().then(
				() => revealUnderLqip(img, wrapper),
				() => {},
			);
		}
	});
}

export function initContentImages(selector: string, root: ParentNode = document) {
	root.querySelectorAll<HTMLImageElement>(selector).forEach((img) => {
		if (img.dataset.progressive) return;
		img.dataset.progressive = "1";
		revealImage(img, () => img.classList.add("loaded"));
	});
}

export function onceOnPageLoad(
	key: string,
	init: () => void,
	extraEvents: string[] = [],
) {
	init();
	if (pageLoadBound.has(key)) return;
	pageLoadBound.add(key);
	document.addEventListener("astro:page-load", init);
	for (const event of extraEvents) document.addEventListener(event, init);
}
