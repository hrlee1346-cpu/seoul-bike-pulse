"use strict";

if (parent !== window && new URLSearchParams(location.search).has("embed")) {
  document.documentElement.classList.add("pulse-embedded");
  document.addEventListener("DOMContentLoaded", () => {
    const observer = new ResizeObserver(() => {
      parent.postMessage({ type: "pulse-embed-height", height: Math.ceil(document.body.getBoundingClientRect().height) }, "*");
    });
    observer.observe(document.body);
  }, { once: true });
}

function setPulseInsights(box, highlights, { evidence, action, check, next, story }) {
  const list = box.querySelector("[data-advice-highlights]");
  list.replaceChildren(...highlights.map(text => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  }));
  box.querySelector("[data-advice-evidence]").textContent = evidence;
  box.querySelector("[data-advice-action]").textContent = action;
  box.querySelector("[data-advice-check]").textContent = check;
  const link = box.querySelector("details > a");
  link.hidden = !next;
  if (next) [link.href, link.textContent] = next;
  if(typeof AnalysisStory!=='undefined')AnalysisStory.render(box,story);
}
