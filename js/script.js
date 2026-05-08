/*
  Shrinks the header after the page scrolls a short distance.
  The only class we toggle is "is-shrunk", so the CSS stays in charge of visuals.
*/
const header = document.getElementById("site-header");
const scheduleCalendar = document.getElementById("schedule-calendar");
const shrinkTrigger = 48;
const expandTrigger = 20;
const root = document.documentElement;
const morphMinWidth = 500;
const morphMaxWidth = 1100;
const calendarMobileWidth = 760;
const sermonFeedUrl = "https://api.sermonaudio.com/v2/rss/broadcasters/srbc";
let rafId = null;

function syncHeaderState() {
  if (!header) {
    return;
  }

  const isShrunk = header.classList.contains("is-shrunk");
  const shouldShrink = isShrunk
    ? window.scrollY > expandTrigger
    : window.scrollY > shrinkTrigger;

  header.classList.toggle("is-shrunk", shouldShrink);
}

function syncHeaderMorph() {
  let ratio = (window.innerWidth - morphMinWidth) / (morphMaxWidth - morphMinWidth);
  ratio = Math.max(0, Math.min(1, ratio));

  root.style.setProperty("--header-morph-opacity", 1 - ratio);
}

function syncScheduleCalendarView() {
  if (!scheduleCalendar) {
    return;
  }

  const nextSrc = window.innerWidth <= calendarMobileWidth
    ? scheduleCalendar.dataset.mobileSrc
    : scheduleCalendar.dataset.desktopSrc;

  if (nextSrc && scheduleCalendar.src !== nextSrc) {
    scheduleCalendar.src = nextSrc;
  }
}

function getNodeText(parent, names) {
  if (!parent) {
    return "";
  }

  const lowerNames = names.map((name) => name.toLowerCase());
  const node = Array.from(parent.children).find((child) =>
    lowerNames.includes(child.localName.toLowerCase())
  );

  return node ? node.textContent.trim() : "";
}

function stripHtml(value) {
  const container = document.createElement("div");
  container.innerHTML = value;
  return container.textContent.replace(/\s+/g, " ").trim();
}

function formatSermonDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function findSermonPassage(item, title, description) {
  const explicitPassage = getNodeText(item, [
    "bibleText",
    "bible_text",
    "scripture",
    "passage"
  ]);

  if (explicitPassage) {
    return explicitPassage;
  }

  const categoryPassage = Array.from(item.querySelectorAll("category"))
    .map((category) => category.textContent.trim())
    .find((category) => /\b\d?\s?[A-Z][a-z]+\s+\d+(:\d+)?/.test(category));

  if (categoryPassage) {
    return categoryPassage;
  }

  const referenceMatch = `${title} ${description}`.match(
    /\b(?:[1-3]\s*)?[A-Z][a-z]+\s+\d{1,3}(?::\d{1,3})?(?:\s*[-–]\s*\d{1,3}(?::\d{1,3})?)?/,
  );

  return referenceMatch ? referenceMatch[0] : "See SermonAudio";
}

function applyLatestSermon(item) {
  const title = getNodeText(item, ["title"]);
  const rawDescription = getNodeText(item, ["description", "summary", "encoded"]);
  const description = stripHtml(rawDescription);
  const speaker = getNodeText(item, ["author", "creator", "speaker"]) || "Shepherd's Rock Bible Church";
  const date = getNodeText(item, ["pubDate", "date"]);
  const link = getNodeText(item, ["link", "guid"]);
  const passage = findSermonPassage(item, title, description);

  const titleNode = document.querySelector("[data-sermon-title]");
  const descriptionNode = document.querySelector("[data-sermon-description]");
  const speakerNode = document.querySelector("[data-sermon-speaker]");
  const dateNode = document.querySelector("[data-sermon-date]");
  const passageNode = document.querySelector("[data-sermon-passage]");
  const linkNode = document.querySelector("[data-sermon-link]");

  if (titleNode && title) {
    titleNode.textContent = title;
  }

  if (descriptionNode && description) {
    descriptionNode.textContent = description;
  }

  if (speakerNode && speaker) {
    speakerNode.textContent = speaker;
  }

  if (dateNode && date) {
    dateNode.textContent = formatSermonDate(date);
  }

  if (passageNode) {
    passageNode.textContent = passage;
  }

  if (linkNode && link) {
    linkNode.href = link;
  }
}

async function syncLatestSermon() {
  if (!document.querySelector("[data-sermon-title]")) {
    return;
  }

  try {
    const response = await fetch(sermonFeedUrl);

    if (!response.ok) {
      throw new Error(`SermonAudio feed returned ${response.status}`);
    }

    const xmlText = await response.text();
    const feed = new DOMParser().parseFromString(xmlText, "application/xml");
    const parseError = feed.querySelector("parsererror");
    const latestSermon = feed.querySelector("item");

    if (parseError || !latestSermon) {
      throw new Error("SermonAudio feed did not contain a sermon item");
    }

    applyLatestSermon(latestSermon);
  } catch (error) {
    console.warn("Unable to auto-fill latest SermonAudio data.", error);
  }
}

function queueHeaderSync() {
  if (rafId !== null) {
    return;
  }

  rafId = window.requestAnimationFrame(() => {
    rafId = null;
    syncHeaderState();
    syncHeaderMorph();
    syncScheduleCalendarView();
  });
}

window.addEventListener("scroll", queueHeaderSync, { passive: true });
window.addEventListener("load", () => {
  syncHeaderState();
  syncHeaderMorph();
  syncScheduleCalendarView();
  syncLatestSermon();
});
window.addEventListener("resize", queueHeaderSync);
