(() => {
  const model = document.querySelector("[data-hero-model]");
  const chat = document.querySelector("[data-portrait-chat]");
  if (!model || !chat) return;

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const toggles = [...model.querySelectorAll("[data-guide-toggle]")];
  const form = chat.querySelector("form");
  const input = form.querySelector("input");
  const history = chat.querySelector(".guide-messages");
  const close = chat.querySelector(".guide-close");
  let opener;
  let closeTimer;
  let frame;
  let pointer;

  const clearPointer = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    pointer = null;
    model.classList.remove("is-tracking");
    for (const key of ["--bust-x", "--bust-y", "--bust-rotate"]) model.style.removeProperty(key);
  };

  const renderPointer = () => {
    frame = 0;
    if (!pointer || !chat.hidden) return;
    const bounds = model.getBoundingClientRect();
    const x = pointer.clientX - bounds.left;
    const y = pointer.clientY - bounds.top;
    const horizontal = x / Math.max(1, bounds.width) - .5;
    const vertical = y / Math.max(1, bounds.height) - .5;
    model.style.setProperty("--bust-x", horizontal * 24 + "px");
    model.style.setProperty("--bust-y", vertical * 16 + "px");
    model.style.setProperty("--bust-rotate", horizontal * 15 + "deg");
    model.style.setProperty("--follow-x", Math.max(0, Math.min(bounds.width - 122, x + 12)) + "px");
    model.style.setProperty("--follow-y", Math.max(0, Math.min(bounds.height - 35, y + 3)) + "px");
    model.classList.add("is-tracking");
  };

  model.addEventListener("pointermove", event => {
    if (motion.matches || event.pointerType === "touch" || !chat.hidden) return;
    pointer = event;
    if (!frame) frame = requestAnimationFrame(renderPointer);
  });
  model.addEventListener("pointerleave", clearPointer);
  motion.addEventListener("change", clearPointer);

  const openChat = trigger => {
    clearTimeout(closeTimer);
    opener = trigger;
    clearPointer();
    model.classList.add("is-chat-open");
    chat.classList.remove("is-closing");
    chat.hidden = false;
    toggles.forEach(toggle => toggle.setAttribute("aria-expanded","true"));
    input.focus({preventScroll:true});
  };
  const closeChat = restoreFocus => {
    if (chat.hidden || chat.classList.contains("is-closing")) return;
    model.classList.remove("is-chat-open");
    toggles.forEach(toggle => toggle.setAttribute("aria-expanded","false"));
    if (restoreFocus) opener?.focus({preventScroll:true});
    if (motion.matches) {
      chat.hidden = true;
      return;
    }
    chat.classList.add("is-closing");
    closeTimer = setTimeout(() => {
      chat.hidden = true;
      chat.classList.remove("is-closing");
    }, 200);
  };
  toggles.forEach(toggle => toggle.addEventListener("click", () => openChat(toggle)));
  close.addEventListener("click", () => closeChat(true));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !chat.hidden) closeChat(true);
  });
  document.addEventListener("pointerdown", event => {
    if (!chat.contains(event.target) && !model.contains(event.target)) closeChat(false);
  });

  const answers = [
    {terms:/otapp|travel|tickets?|movies?|events?|cargo|flights?|bus(es)?/i, text:"Otapp brings travel booking and entertainment into one app.", label:"View Otapp", url:"otapp.html"},
    {terms:/rafikii|payments?|property|tenant|rent|merchant|gateway/i, text:"Rafikii connects property management, rent payments and the merchant gateway.", label:"View Rafikii", url:"rafikii.html"},
    {terms:/contact|email|availab|hire|book|rates?|price/i, text:"Tell me a little about the project and when you’d like to start.", label:"Get in touch", url:"#contact"},
    {terms:/process|services?|strategy|build/i, text:"I work with teams from discovery through design and launch.", label:"See services", url:"services.html"},
    {terms:/work|projects?|design|portfolio|screens?/i, text:"Explore my work across property, payments, travel and mobile apps.", label:"View all work", url:"work.html"},
  ];
  form.addEventListener("submit", event => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    const userMessage = document.createElement("p");
    userMessage.className = "guide-message guide-question";
    userMessage.textContent = question;
    const response = document.createElement("p");
    response.className = "guide-message guide-answer";
    const topic = answers.find(answer => answer.terms.test(question));
    if (topic) {
      const link = document.createElement("a");
      link.href = topic.url;
      link.textContent = topic.label;
      response.append(topic.text + " ", link);
    } else {
      response.textContent = "Ask about Otapp, Rafikii, my process, or how to get in touch.";
    }
    history.append(userMessage,response);
    history.scrollTop = history.scrollHeight;
    input.value = "";
  });
  chat.addEventListener("click", event => {
    if (event.target.closest("a")) closeChat(false);
  });

  if (motion.matches) return;
  let index = 0;
  for (const line of document.querySelectorAll("[data-headline]")) {
    const letters = Array.from(line.textContent, character => {
      const clip = document.createElement("span");
      clip.className = "hero-letter-clip";
      const letter = document.createElement("span");
      letter.className = "hero-letter";
      letter.style.setProperty("--letter-delay", 35 + index++ * 29 + "ms");
      letter.textContent = character;
      clip.append(letter);
      return clip;
    });
    line.replaceChildren(...letters);
  }

  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-rising");
      observer.unobserve(entry.target);
    }
  }, {threshold:.28});

  for (const title of document.querySelectorAll("[data-rise]")) {
    if (title.getBoundingClientRect().top < innerHeight * .82) continue;
    let wordIndex = 0;
    for (const child of [...title.childNodes]) {
      if (child.nodeType !== Node.TEXT_NODE) continue;
      const words = child.textContent.split(/(\s+)/).map(word => {
        if (!word || /^\s+$/.test(word)) return word;
        const clip = document.createElement("span");
        clip.className = "rise-word";
        const text = document.createElement("span");
        text.className = "rise-inner";
        text.style.setProperty("--rise-delay", wordIndex++ * 38 + "ms");
        text.textContent = word;
        clip.append(text);
        return clip;
      });
      child.replaceWith(...words);
    }
    observer.observe(title);
  }
})();
