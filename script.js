// Cafe Joy concept: small, dependency-free interactions.
(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Mobile menu: toggle, close on link tap, close on outside tap or Escape
  const toggle = document.querySelector(".nav-toggle");
  const links = document.getElementById("nav-links");
  const setMenu = (open) => { toggle.setAttribute("aria-expanded", String(open)); links.classList.toggle("open", open); };
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  links.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("click", (e) => {
    if (!links.classList.contains("open") || links.contains(e.target) || toggle.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation(); setMenu(false);
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && links.classList.contains("open")) { setMenu(false); toggle.focus(); } });

  // Reveal on scroll
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Opening hours (London time). Index 0 = Sunday. Values in minutes from midnight.
  const HOURS = [[480, 1050], [450, 1110], [450, 1110], [450, 1110], [450, 1110], [450, 1110], [450, 1080]];
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const fmt = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  const london = () => {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    return { day, mins: (+get("hour") % 24) * 60 + +get("minute") };
  };
  const { day, mins } = london();
  const body = document.getElementById("hours-body");
  [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
    const tr = document.createElement("tr");
    if (d === day) tr.className = "today";
    tr.innerHTML = `<td>${DAYS[d]}${d === day ? '<span class="today-tag">today</span>' : ""}</td><td>${fmt(HOURS[d][0])} – ${fmt(HOURS[d][1])}</td>`;
    body.appendChild(tr);
  });
  const status = document.getElementById("status");
  const [o, c] = HOURS[day];
  let text;
  if (mins >= o && mins < c) text = `Open now · until ${fmt(c)}`;
  else if (mins < o) { text = `Opens today at ${fmt(o)}`; status.classList.add("closed"); }
  else { text = `Closed · opens tomorrow at ${fmt(HOURS[(day + 1) % 7][0])}`; status.classList.add("closed"); }
  status.lastElementChild.textContent = text;

  // Clock hands show London time
  const setClock = () => {
    const t = london();
    const h = document.querySelector(".hand.h"), m = document.querySelector(".hand.m");
    if (!h) return;
    h.style.transform = `rotate(${((t.mins / 60) % 12) * 30}deg)`;
    m.style.transform = `rotate(${(t.mins % 60) * 6}deg)`;
  };
  setClock(); setInterval(setClock, 30000);

  // Drink picker: each drink fills the glass with its own layers (bottom to top)
  const DRINKS = {
    cappuccino: { name: "Cappuccino", desc: "Espresso, steamed milk and a thick cap of foam. The classic.", price: "Regular £3.70 · Large £4.50", pair: "a slice of cake from the counter", layers: [70, 70, 0, 80] },
    latte: { name: "Caramel latte", desc: "Smooth espresso, lots of milk and a sweet ribbon of caramel.", price: "Latte £3.70 + caramel flavouring 70p", pair: "something sweet, or a slow morning", layers: [50, 120, 30, 20] },
    choc: { name: "Hot chocolate", desc: "Rich, warm and comforting. Perfect for a grey London afternoon.", price: "Regular £3.00 · Large £3.70", pair: "a cosy corner and a good book", layers: [0, 0, 40, 170] },
    tea: { name: "Tea", desc: "A proper cup of tea, the way you like it. Milk on the side.", price: "English breakfast £2.20 · Herbal £2.40", pair: "a sandwich at lunchtime", layers: [0, 160, 20, 0] },
  };
  // Layer order in the SVG: l1 espresso, l2 milk/tea, l3 foam, l4 caramel/chocolate
  const ORDER = { cappuccino: ["l1", "l2", "l4", "l3"], latte: ["l4", "l1", "l2", "l3"], choc: ["l1", "l2", "l4", "l3"], tea: ["l1", "l2", "l4", "l3"] };
  const COLORS = { tea: { l2: "#b5713a" }, choc: { l4: "#5a3020" }, latte: { l4: "#c97b2a" }, cappuccino: { l4: "#fff3df", l2: "#d9b28a" } };
  const BASE = { l1: "#3b2116", l2: "#d9b28a", l3: "#fff3df", l4: "#c97b2a" };
  const fill = (key) => {
    const d = DRINKS[key];
    const amounts = { l1: d.layers[0], l2: d.layers[1], l3: d.layers[2], l4: d.layers[3] };
    let y = 292;
    ORDER[key].forEach((id) => {
      const el = document.querySelector(`.layer.${id}`);
      const h = amounts[id];
      el.setAttribute("fill", (COLORS[key] && COLORS[key][id]) || BASE[id]);
      el.style.y = `${y - h}px`; el.style.height = `${h}px`;
      el.setAttribute("y", y - h); el.setAttribute("height", h);
      y -= h;
    });
    document.getElementById("cup-name").textContent = d.name;
    document.getElementById("cup-desc").textContent = d.desc;
    document.getElementById("cup-pair").textContent = d.pair;
    document.getElementById("cup-price").textContent = d.price;
  };
  const chips = document.querySelectorAll(".chips button");
  chips.forEach((b) => b.addEventListener("click", () => {
    chips.forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    fill(b.dataset.drink);
  }));
  // Arrow keys move between options, like a native radio group
  document.querySelector(".chips").addEventListener("keydown", (e) => {
    const list = [...chips]; const i = list.indexOf(document.activeElement);
    if (i < 0 || !["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const next = list[(i + (e.key === "ArrowRight" ? 1 : list.length - 1)) % list.length];
    next.focus(); next.click();
  });
  // Pour the first drink once the section is on screen
  const cup = document.getElementById("cup");
  const pour = new IntersectionObserver((en) => { if (en[0].isIntersecting) { fill("cappuccino"); pour.disconnect(); } }, { threshold: .3 });
  if (reduceMotion) fill("cappuccino"); else pour.observe(cup);

  // Photo gallery: tap a photo to see it larger
  const lb = document.getElementById("lightbox");
  if (lb && lb.showModal) {
    const lbImg = lb.querySelector("img"), lbCap = lb.querySelector(".lb-cap");
    document.querySelectorAll(".ph-btn").forEach((b) => b.addEventListener("click", () => {
      const img = b.querySelector("img"), cap = b.closest("figure").querySelector("figcaption");
      lbImg.src = b.dataset.full; lbImg.alt = img.alt;
      lbCap.textContent = cap.innerText.replace(/\n+/g, " · ");
      lb.showModal();
    }));
    lb.querySelector(".lb-close").addEventListener("click", () => lb.close());
    lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
  }
})();
