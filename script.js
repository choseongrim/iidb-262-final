const main = document.querySelector("main");
const panel = document.querySelector("#report");
const toggle = document.querySelector("#toggle");
const rows = [...panel.querySelectorAll("details")];
const bars = [...document.querySelectorAll("[data-day]")];
const compact = matchMedia("(max-width: 959px)");
const about = document.querySelector("dialog");
const timeline = panel.querySelector(".cta");

function showPanel(open) {
  main.classList.toggle("closed", !open);
  panel.inert = !open;
  document.querySelector(".quick").inert = open;
  document.querySelector(".poster").inert =
    open && matchMedia("(max-width: 460px)").matches;
  toggle.setAttribute("aria-expanded", String(open));
  if (!open && panel.contains(document.activeElement))
    toggle.focus({ preventScroll: true });
}

function resize() {
  showPanel(!compact.matches);
}
resize();
compact.addEventListener("change", resize);
matchMedia("(max-width: 460px)").addEventListener("change", resize);
toggle.onclick = () => showPanel(panel.inert);
document.querySelector("#close").onclick = () => showPanel(false);

// 날짜를 하나씩 선택하거나 전체 타임라인을 펼친다.
function displayDays(selected) {
  rows.forEach((row, i) => {
    row.open = selected === "all" || selected === i;
    bars[i].classList.toggle("active", selected === i);
    bars[i].setAttribute("aria-expanded", String(row.open));
  });
  timeline.firstChild.textContent =
    selected === "all" ? "Collapse timeline " : "Explore the timeline ";
  timeline.lastElementChild.textContent = selected === "all" ? "↑" : "↗";
}

function selectDay(i, fromPoster) {
  const collapse =
    !fromPoster && rows[i].open && rows.filter((row) => row.open).length === 1;
  showPanel(true);
  displayDays(collapse ? null : i);
  const row = rows[i];
  if (compact.matches && fromPoster)
    row.querySelector("summary").focus({ preventScroll: true });
  const bottom = row.offsetTop + row.offsetHeight;
  panel.scrollTop = Math.min(
    row.offsetTop,
    Math.max(0, bottom - panel.clientHeight + 24),
  );
}

document.querySelectorAll(".quick button").forEach((button, i) => {
  button.onclick = () => selectDay(i, true);
});

rows.forEach((row, i) => {
  row.querySelector("summary").onclick = (event) => {
    event.preventDefault();
    selectDay(i, false);
  };
  row.onmouseenter = () => bars[i].classList.add("preview");
  row.onmouseleave = () => bars[i].classList.remove("preview");
  bars[i].onclick = () => selectDay(i, true);
});

document.querySelectorAll("[data-timeline]").forEach((button) => {
  button.onclick = () => {
    showPanel(true);
    displayDays(
      button === timeline && rows.every((row) => row.open) ? null : "all",
    );
    panel.scrollTop = 0;
    if (compact.matches)
      rows[0].querySelector("summary").focus({ preventScroll: true });
  };
});
document.querySelectorAll("[data-home]").forEach((button) => {
  button.onclick = () => {
    resize();
    displayDays(null);
    panel.scrollTop = 0;
    document.querySelectorAll(".bar").forEach((bar) => {
      bar
        .getAnimations()
        .filter((animation) => animation.animationName === "enter")
        .forEach((animation) => {
          animation.currentTime = 0;
          animation.play();
        });
    });
  };
});
document.querySelectorAll("[data-about]").forEach((button) => {
  button.onclick = () => about.showModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !about.open && !panel.inert) showPanel(false);
});
displayDays(null);
