const pageLoadBound = new Set<string>();

function revealUnderLqip(img: HTMLImageElement, wrapper: HTMLElement) {
	// The img onload attribute has already set --opacity to 0, which starts
	// dissolving the preview. Put it back and paint the sharp photo
	// underneath while the preview is still opaque, then fade the preview.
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
		if (img.complete) {
			wrapper.classList.add("lqip-cached");
			img.style.transition = "none";
			img.classList.add("loaded");
			img.offsetHeight;
			img.style.transition = "";
			return;
		}
		img.addEventListener("load", () => revealUnderLqip(img, wrapper), { once: true });
		img.addEventListener("error", () => img.classList.add("loaded"), { once: true });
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
