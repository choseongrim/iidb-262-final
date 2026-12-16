const main = document.querySelector("main");
const panel = document.querySelector("#report");
const toggle = document.querySelector("#toggle");
const cards = [...panel.querySelectorAll("details")];
const compact = matchMedia("(max-width: 959px)");
const about = document.querySelector("#about");
const buffett = document.querySelector("#buffett");

function showPanel(open) {
  main.classList.toggle("closed", !open);
  panel.inert = !open;
  toggle.setAttribute("aria-expanded", String(open));
  if (!open && panel.contains(document.activeElement)) toggle.focus();
}

function selectCard(index, focus = false) {
  showPanel(true);
  cards.forEach((card, i) => {
    card.open = i === index;
  });
  document.querySelectorAll("[data-day]").forEach((button) => {
    const active = Number(button.dataset.day) === index;
    button.classList.toggle("active", active);
    button.setAttribute("aria-expanded", String(active));
  });
  const card = cards[index];
  if (focus) card.querySelector("summary").focus({ preventScroll: true });
  panel.scrollTo({ top: Math.max(0, card.offsetTop - 16), behavior: "smooth" });
}

function resetLayout() {
  showPanel(!matchMedia("(max-width: 599px)").matches);
}
resetLayout();
compact.addEventListener("change", resetLayout);
toggle.onclick = () => showPanel(panel.inert);
document.querySelector("#close").onclick = () => showPanel(false);

document.querySelectorAll("[data-day], [data-card]").forEach((button) => {
  button.onclick = () =>
    selectCard(
      Number(button.dataset.day ?? button.dataset.card),
      compact.matches,
    );
});
cards.forEach((card, i) => {
  card.querySelector("summary").onclick = (event) => {
    event.preventDefault();
    if (card.open) card.open = false;
    else selectCard(i);
  };
});
document.querySelector("#secret").onclick = () => buffett.showModal();
document.querySelectorAll("[data-about]").forEach((button) => {
  button.onclick = () => about.showModal();
});
document.querySelectorAll("[data-timeline]").forEach((button) => {
  button.onclick = () => {
    showPanel(true);
    panel.scrollTo({ top: 0, behavior: "smooth" });
  };
});
document.querySelectorAll("[data-home]").forEach((button) => {
  button.onclick = () => {
    resetLayout();
    cards.forEach((card) => {
      card.open = false;
    });
    panel.scrollTop = 0;
    document.querySelectorAll(".axis > *").forEach((el) => {
      el.getAnimations().forEach((animation) => {
        if (animation.animationName === "enter") {
          animation.currentTime = 0;
          animation.play();
        }
      });
    });
  };
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !document.querySelector("dialog[open]"))
    showPanel(false);
});

// Scrub between selected archive cards.
const replay = document.querySelector("#replay");
const replayLabel = document.querySelector("#replay-label");
const sessions = [
  ["Jun 02", 0],
  ["Jun 04", 1],
  ["Jun 05", 6],
  ["Jun 08", 2],
  ["Jun–Dec chart", 3],
  ["Market events", 4],
  ["Dec 16", 5],
];
replay.addEventListener("input", () => {
  const [label, card] = sessions[Number(replay.value)];
  replayLabel.textContent = label;
  replay.setAttribute("aria-valuetext", label);
  selectCard(card);
});

const poster = document.querySelector(".poster");

// Pull a candle to the right, then release it with a spring.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
document.querySelectorAll(".axis .bar").forEach((bar) => {
  let pointer = null,
    startX = 0,
    distance = 0,
    moved = false,
    spring,
    lastX = 0,
    lastTime = 0,
    velocity = 0;
  bar.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    spring?.cancel();
    pointer = event.pointerId;
    startX = lastX = event.clientX;
    lastTime = event.timeStamp;
    velocity = 0;
    distance = 0;
    moved = false;
    bar.setPointerCapture(pointer);
  });
  bar.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointer) return;
    const elapsed = Math.max(1, event.timeStamp - lastTime);
    velocity = (event.clientX - lastX) / elapsed;
    lastX = event.clientX;
    lastTime = event.timeStamp;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 5) moved = true;
    if (!moved) return;
    bar.classList.add("dragging");
    distance = Math.min(120, Math.max(-40, delta * 0.7));
    bar.style.setProperty("--drag", distance + "px");
  });
  function release(event) {
    if (event.pointerId !== pointer) return;
    pointer = null;
    bar.classList.remove("dragging");
    bar.style.removeProperty("--drag");
    if (moved && !reduceMotion.matches) {
      spring = bar.animate(
        [
          { transform: "translateX(" + distance + "px)" },
          { transform: "translateX(0px)" },
        ],
        { duration: 280, easing: "ease-out" },
      );
    }
  }
  bar.addEventListener("pointerup", release);
  bar.addEventListener("pointercancel", release);
  bar.addEventListener("lostpointercapture", release);
  bar.addEventListener(
    "click",
    (event) => {
      if (moved && event.detail !== 0) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      moved = false;
    },
    true,
  );
});

const halt = document.querySelector("#halt");
const haltStatus = document.querySelector("#halt-status");
let haltTimer;
function stopHalt() {
  clearTimeout(haltTimer);
  halt.classList.remove("paused");
}
function playHalt() {
  stopHalt();
  haltStatus.textContent = "Market session in progress";
  haltTimer = setTimeout(() => {
    halt.classList.add("paused");
    haltStatus.textContent = "Circuit breaker activated · Trading paused";
  }, 750);
}
document.querySelectorAll("[data-breaker]").forEach((button) => {
  button.addEventListener("click", () => {
    halt.showModal();
    playHalt();
  });
});
document.querySelector("#replay-halt").addEventListener("click", playHalt);
halt.addEventListener("close", stopHalt);

// Swipeable snapshots for narrow screens.
const snapshots = [
  ["June 02", "8,801.49", 0],
  ["June 04", "8,639.41", 1],
  ["June 05", "8,160.59", 6],
  ["June 08", "7,484.41", 2],
  ["July 31", "6,595.45", 3],
  ["August 31", "6,820.02", 3],
  ["September 30", "6,838.04", 3],
  ["October 30", "5,730.74", 3],
  ["November 30", "5,221.17", 3],
  ["December 16", "5,039.69", 5],
];
let snapshot = 0;
const story = document.querySelector(".mobile-story");
const prev = document.querySelector("#prev-story");
const next = document.querySelector("#next-story");
function renderStory(index) {
  snapshot = Math.max(0, Math.min(snapshots.length - 1, index));
  const [date, price] = snapshots[snapshot];
  document.querySelector("#story-date").textContent = date;
  document.querySelector("#story-price").textContent = price;
  document.querySelector("#story-count").textContent =
    String(snapshot + 1).padStart(2, "0") + " / " + snapshots.length;
  story.style.setProperty(
    "--progress",
    ((snapshot + 1) / snapshots.length) * 100 + "%",
  );
  prev.disabled = snapshot === 0;
  next.disabled = snapshot === snapshots.length - 1;
}
prev.onclick = () => renderStory(snapshot - 1);
next.onclick = () => renderStory(snapshot + 1);
document.querySelector("#story-open").onclick = () =>
  selectCard(snapshots[snapshot][2], true);
let swipe;
function startSwipe(event) {
  if (event.pointerType !== "touch" || event.target.closest("button, input"))
    return;
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  event.currentTarget.setPointerCapture(event.pointerId);
}
function endSwipe(event) {
  if (!swipe || swipe.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x,
    dy = event.clientY - swipe.y;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    renderStory(snapshot + (dx < 0 ? 1 : -1));
  }
  swipe = null;
}
[story, poster].forEach((surface) => {
  surface.addEventListener("pointerdown", startSwipe);
  surface.addEventListener("pointerup", endSwipe);
  surface.addEventListener("pointercancel", () => {
    swipe = null;
  });
});
renderStory(0);
matchMedia("(max-width: 599px)").addEventListener("change", resetLayout);

// Press FALL three times to open the hidden simulation.
const trigger = document.querySelector(".crash-trigger");
const crash = document.querySelector("#crash");
const stage = crash.querySelector(".crash-stage");
let presses = 0,
  lastPress = 0,
  crashMotion = [];
for (let i = 0; i < 18; i++) {
  const bar = document.createElement("i");
  bar.style.setProperty("--bar-height", 38 + ((i * 17) % 54) + "%");
  stage.append(bar);
}
function stopCrash() {
  crashMotion.forEach((animation) => animation.cancel());
  crashMotion = [];
}
function playCrash() {
  stopCrash();
  if (reduceMotion.matches) return;
  [...stage.children].forEach((bar, i) => {
    crashMotion.push(
      bar.animate(
        [
          { transform: "scaleY(1)", background: "#498aff" },
          { transform: "scaleY(.22)", background: "#2456b5", offset: 0.55 },
          { transform: "scaleY(.3)", offset: 0.73 },
          { transform: "scaleY(1)", background: "#498aff" },
        ],
        { duration: 1450, delay: i * 32, fill: "both", easing: "ease-in-out" },
      ),
    );
  });
}
trigger.addEventListener("click", () => {
  const now = performance.now();
  presses = now - lastPress < 900 ? presses + 1 : 1;
  lastPress = now;
  if (presses >= 3) {
    presses = 0;
    crash.showModal();
    playCrash();
  }
});
document.querySelector("#crash-replay").onclick = playCrash;
crash.addEventListener("close", stopCrash);

// Adjust the spacing of the poster as its own viewport changes.
const posterSize = new ResizeObserver((entries) => {
  const width = entries[0].contentRect.width;
  const spread = Math.max(-5, Math.min(7, (width - 850) / 90));
  poster.style.setProperty("--spread", spread + "em");
});
posterSize.observe(poster);
