const projectScreens = {
  rafikii: {
    mobile: [
      ["rafikii-home", "Tenant home"],
      ["rafikii-rent", "Pay rent"],
      ["rafikii-luku", "Top up electricity"],
      ["rafikii-success", "Payment confirmation"],
      ["rafikii-lease", "Lease details"],
      ["rafikii-invoices", "Invoices"],
      ["rafikii-find", "Find an apartment"],
      ["rafikii-support", "Support request"],
    ],
    property: [
      ["pms-property", "Property overview", "desktop"],
      ["pms-dashboard", "Property dashboard", "portrait"],
      ["pms-tenants", "Tenant management", "desktop"],
      ["pms-leases", "Lease management", "desktop"],
      ["pms-invoices", "Invoice management", "desktop"],
      ["pms-maintenance", "Maintenance", "desktop"],
      ["pms-owner", "Owner overview", "desktop"],
    ],
    gateway: [
      ["gateway-portal", "Merchant dashboard", "desktop"],
      ["gateway-mobile-money", "Mobile money setup", "desktop"],
      ["gateway-checkout", "Checkout", "widget"],
      ["gateway-landing", "Gateway home"],
      ["gateway-developers", "Developer portal"],
      ["gateway-docs", "Developer documentation", "desktop"],
      ["gateway-sample", "API documentation example", "desktop"],
    ],
  },
  otapp: {
    discover: [
      ["otapp-home", "Travel home"],
      ["otapp-movies", "Browse movies"],
      ["otapp-movie", "Movie details"],
      ["otapp-events", "Discover events"],
      ["otapp-event", "Event details"],
    ],
    booking: [
      ["otapp-flights", "Flight results"],
      ["otapp-seats", "Bus seat selection"],
      ["otapp-movie-seats", "Movie seat and date"],
      ["otapp-payment", "Payment"],
      ["otapp-ticket", "Movie ticket"],
    ],
    cargo: [
      ["otapp-cargo", "Cargo home"],
      ["otapp-track", "Track a delivery"],
      ["otapp-delivery", "Request delivery"],
    ],
  },
};

const galleryFrames = {
  mobile: "phone",
  desktop: "tablet",
  portrait: "tablet-portrait",
};

const caseMotion = matchMedia("(prefers-reduced-motion: reduce)");

function mountScreenGallery(gallery) {
  const groups = projectScreens[gallery.dataset.screenProject];
  const viewport = gallery.querySelector(".screen-viewport");
  const track = gallery.querySelector(".screen-track");
  const filters = [...gallery.querySelectorAll("[data-group]")];
  const previous = gallery.querySelector("[data-gallery-previous]");
  const next = gallery.querySelector("[data-gallery-next]");
  const progress = gallery.querySelector(".gallery-progress");
  const status = gallery.querySelector("[data-gallery-status]");
  let drag;
  let skipClick = false;

  const maxScroll = () => Math.max(0, viewport.scrollWidth - viewport.clientWidth);

  const syncControls = () => {
    const max = maxScroll();
    previous.disabled = viewport.scrollLeft <= 4;
    next.disabled = viewport.scrollLeft >= max - 4;
    const position = max ? Math.max(0, Math.min(100, viewport.scrollLeft / max * 100)) : 0;
    progress.disabled = max <= 4;
    progress.value = String(Math.round(position));
    progress.style.setProperty("--gallery-position", position + "%");
  };

  const showGroup = button => {
    const group = button.dataset.group;
    const screens = group === "all" ? Object.values(groups).flat() : groups[group];
    const slides = screens.map(([asset, name, device = "mobile"], index) => {
      const item = document.createElement("li");
      item.className = `screen-slide screen-slide-${device}`;
      const link = document.createElement("a");
      const frame = galleryFrames[device];
      link.className = frame ? `screen-open device-mockup device-mockup-${frame}` : "screen-open";
      link.href = `assets/screens/${asset}.webp`;
      link.dataset.preview = name;
      link.setAttribute("aria-label", `Enlarge ${name.toLowerCase()}`);
      const image = document.createElement("img");
      image.src = link.href;
      image.alt = name;
      image.loading = index < 3 ? "eager" : "lazy";
      image.decoding = "async";
      image.draggable = false;
      if (asset === "otapp-movie") image.classList.add("device-screen-bottom");
      const caption = document.createElement("p");
      caption.textContent = name;
      link.append(image);
      item.append(link, caption);
      return item;
    });

    filters.forEach(filter => filter.setAttribute("aria-pressed", String(filter === button)));
    track.replaceChildren(...slides);
    viewport.scrollLeft = 0;
    syncControls();
    if (status) status.textContent = screens.length + " screens";
  };

  const scroll = left => {
    viewport.scrollTo({
      left,
      behavior: caseMotion.matches ? "auto" : "smooth",
    });
  };

  const advance = direction => {
    const end = maxScroll();
    if (!end) return;
    const origin = track.firstElementChild.offsetLeft;
    const starts = [...track.children]
      .map(slide => slide.offsetLeft - origin)
      .filter(left => left < end);
    starts.push(end);
    const position = viewport.scrollLeft;
    const target = direction > 0
      ? starts.find(left => left > position + 4)
      : starts.findLast(left => left < position - 4);
    scroll(target ?? (direction > 0 ? end : 0));
  };

  filters.forEach(button => button.addEventListener("click", () => showGroup(button)));
  previous.addEventListener("click", () => advance(-1));
  next.addEventListener("click", () => advance(1));
  progress.addEventListener("input", () => {
    gallery.classList.add("is-scrubbing");
    viewport.scrollLeft = maxScroll() * Number(progress.value) / 100;
  });
  progress.addEventListener("change", () => gallery.classList.remove("is-scrubbing"));
  progress.addEventListener("blur", () => gallery.classList.remove("is-scrubbing"));
  viewport.addEventListener("dragstart", event => event.preventDefault());
  viewport.addEventListener("pointerdown", event => {
    skipClick = false;
    if (event.pointerType !== "mouse" || event.button !== 0 || maxScroll() <= 4) return;
    drag = { id: event.pointerId, x: event.clientX, left: viewport.scrollLeft, moved: false };
  });
  viewport.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId || !event.buttons) return;
    const distance = event.clientX - drag.x;
    if (!drag.moved && Math.abs(distance) < 7) return;
    if (!drag.moved) {
      viewport.setPointerCapture(event.pointerId);
      gallery.classList.add("is-dragging");
      drag.moved = true;
    }
    viewport.scrollLeft = drag.left - distance;
  });
  const finishDrag = event => {
    if (!drag || drag.id !== event.pointerId) return;
    skipClick = drag.moved && event.type === "pointerup";
    gallery.classList.remove("is-dragging");
    drag = null;
  };
  viewport.addEventListener("pointerup", finishDrag);
  viewport.addEventListener("pointercancel", finishDrag);
  viewport.addEventListener("lostpointercapture", finishDrag);
  viewport.addEventListener("click", event => {
    if (!skipClick) return;
    skipClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, { capture: true });
  viewport.addEventListener("scroll", syncControls, { passive: true });
  viewport.addEventListener("keydown", event => {
    if (event.target !== viewport) return;
    switch (event.key) {
      case "ArrowLeft": advance(-1); break;
      case "ArrowRight": advance(1); break;
      case "Home": scroll(0); break;
      case "End": scroll(maxScroll()); break;
      default: return;
    }
    event.preventDefault();
  });
  if ("ResizeObserver" in window) new ResizeObserver(syncControls).observe(viewport);
  showGroup(filters[0]);
}

for (const gallery of document.querySelectorAll("[data-screen-project]")) mountScreenGallery(gallery);

const caseCover = document.querySelector(".case-cover");
const coverScroll = caseCover?.closest(".case-cover-scroll");
if (coverScroll) {
  if (!location.hash && !caseMotion.matches) caseCover.classList.add("is-entering");
  let coverFrame = 0;
  const updateCover = () => {
    coverFrame = 0;
    if (caseMotion.matches) {
      caseCover.style.removeProperty("--case-progress");
      return;
    }
    const distance = Math.max(1, coverScroll.offsetHeight - caseCover.offsetHeight);
    const progress = -coverScroll.getBoundingClientRect().top / distance;
    caseCover.style.setProperty("--case-progress", String(Math.max(0, Math.min(1, progress))));
  };
  const onCoverScroll = () => {
    if (!coverFrame) coverFrame = requestAnimationFrame(updateCover);
  };
  updateCover();
  window.addEventListener("scroll", onCoverScroll, { passive: true });
  window.addEventListener("resize", onCoverScroll, { passive: true });
  caseMotion.addEventListener("change", onCoverScroll);

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(records => {
      for (const record of records) {
        if (!record.isIntersecting) continue;
        record.target.classList.add("is-revealed");
        observer.unobserve(record.target);
      }
    }, { threshold: .14 });
    document.querySelectorAll("[data-case-reveal]").forEach(section => observer.observe(section));
  }
}
