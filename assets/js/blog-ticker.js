const ticker = document.querySelector(".blog-ticker");
const headlines = ticker.querySelector(".ticker-headlines");
const controls = ticker.querySelector(".ticker-controls");
const rotation = ticker.querySelector(".ticker-rotation");
const next = ticker.querySelector(".ticker-next");
const announcement = ticker.querySelector(".ticker-announcement");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const headlineInterval = 7000;
const firstPostYear = 2024;

let currentIndex = 0;
let hasAdvanced = false;
let isPlaying = false;
let timer;

function advanceHeadline(shouldAnnounce = false) {
  headlines.children[currentIndex].classList.remove("is-current", "ticker-enter");
  currentIndex = (currentIndex + 1) % headlines.children.length;
  const current = headlines.children[currentIndex];
  current.classList.add("is-current", "ticker-enter");
  hasAdvanced = true;

  if (shouldAnnounce) {
    announcement.textContent = current.querySelector("a").textContent;
  }
}

function setPlaying(play) {
  isPlaying = play;
  rotation.textContent = play ? "Pause" : "Play";
  rotation.setAttribute("aria-label", play ? "Pause blog headlines" : "Play blog headlines");
  window.clearInterval(timer);

  if (play) {
    timer = window.setInterval(() => {
      if (!document.hidden && !headlines.matches(":hover, :focus-within")) {
        advanceHeadline();
      }
    }, headlineInterval);
  }
}

// The embedded headlines also work when the prototype is opened as a local file.
async function refreshHeadlines() {
  const blogUrl = new URL(ticker.querySelector(".ticker-label").href);
  if (blogUrl.protocol !== "https:" && blogUrl.protocol !== "http:") return;

  try {
    const response = await fetch(blogUrl);
    if (!response.ok) return;

    const listing = new DOMParser().parseFromString(await response.text(), "text/html");
    const blogPath = new URL(".", blogUrl).pathname;
    const items = [];

    for (const postLink of listing.querySelectorAll(".post-list .post-link[href]")) {
      const url = new URL(postLink.getAttribute("href"), blogUrl);
      const title = postLink.textContent.trim();
      if (url.origin !== blogUrl.origin || !url.pathname.startsWith(blogPath) || !title) continue;

      const dateParts = url.pathname.match(/\/(\d{4})\/(\d{2})\/(\d{2})\//);
      if (!dateParts || Number(dateParts[1]) < firstPostYear) continue;

      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = url.href;
      link.textContent = title;
      item.append(link);

      const date = postLink.closest("li")?.querySelector(".post-meta")?.textContent.trim();
      if (date) {
        const time = document.createElement("time");
        time.className = "ticker-date";
        time.dateTime = dateParts.slice(1).join("-");
        time.textContent = date;
        item.append(time);
      }

      items.push(item);
    }

    if (items.length < 2 || hasAdvanced || headlines.matches(":hover, :focus-within")) return;
    items[0].classList.add("is-current");
    headlines.replaceChildren(...items);
  } catch {
    // Keep the embedded headlines if the blog index is unavailable.
  }
}

rotation.addEventListener("click", () => setPlaying(!isPlaying));
next.addEventListener("click", () => {
  advanceHeadline(true);
  setPlaying(isPlaying);
});
reducedMotion.addEventListener("change", (event) => {
  if (event.matches) setPlaying(false);
});

controls.hidden = false;
setPlaying(!reducedMotion.matches);
refreshHeadlines();
