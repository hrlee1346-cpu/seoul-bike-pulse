"use strict";

const { revision, topics, tables, files } = window.pulseData;
const main = document.querySelector("#main");
const embedded = document.documentElement.classList.contains("pulse-embedded");
const areaNames = { story: "분석 이야기", analysis: "주제별 분석", operations: "현장 조치" };
const sections = { story, analysis, operations };
const topicById = new Map(topics.map(topic => [topic.id, topic]));
const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });

function groupFor(id) {
  return groups.find(([, , ranges]) => ranges.some(range => {
    const [start, end] = range.split("-");
    return id >= start && id <= end;
  }));
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function link(href, label, className = "") {
  return `<a class="${className}" href="${escapeHTML(href)}">${escapeHTML(label)}<span aria-hidden="true"> →</span></a>`;
}

function getRoute() {
  const [area, id] = location.hash.slice(1).split("/");
  if (area === "topic" && topicById.has(id)) return [area, id];
  if (Object.hasOwn(sections, area) && Object.hasOwn(sections[area], id)) return [area, id];
  return ["home", ""];
}

function tableMarkup(id) {
  const table = tables[id];
  if (!table) return "";
  return `<div class="table-wrap" tabindex="0" aria-label="${escapeHTML(table.title)}">
    <table><caption>원본 표 ${escapeHTML(id)} · ${escapeHTML(table.title)}</caption>
      <thead><tr>${table.columns.map(column => `<th scope="col">${escapeHTML(column)}</th>`).join("")}</tr></thead>
      <tbody>${table.rows.map(row => `<tr>${table.columns.map((_, i) =>
        i === 0 ? `<th scope="row">${escapeHTML(row[i] ?? "—")}</th>` : `<td>${escapeHTML(row[i] ?? "—")}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>
  </div>`;
}

function tableDetails(ids) {
  return `<section class="section-block" aria-labelledby="table-heading">
    <h2 id="table-heading">근거 수치표</h2>
    <div class="table-stack">${ids.map(id => `<details><summary><span>표 ${escapeHTML(id)}</span> ${escapeHTML(tables[id].title)}</summary>${tableMarkup(id)}</details>`).join("")}</div>
  </section>`;
}

function parseValue(raw, config) {
  const value = raw.replaceAll(",", "");
  if (config.ratio) {
    const [count, total] = value.split("/").map(part => Number(part.trim()));
    return total > 0 ? 100 * count / total : NaN;
  }
  if (config.cost) return Number(value.match(/([\d.]+)원\/건/)?.[1]);
  return Number(value.replace("%", ""));
}

function barData(view, selected) {
  const [tableId, column, , unit] = view.options[selected];
  const table = tables[tableId];
  if (column === null) return [];
  let rows = table.rows.slice(view.offset ?? 0, view.first);
  if (view.exclude) rows = rows.filter(row => !row[0].includes(view.exclude));
  if (view.dateType) rows = rows.filter(row => row[0] === (selected < 2 ? "평일" : "주말"));
  const bars = rows.map(row => {
    const value = parseValue(row[column], view);
    return {
      label: row[view.dateType ? 1 : (view.labelColumn ?? 0)],
      original: row[column],
      value,
      display: view.ratio ? `${number.format(value)}%` : view.cost ? `${number.format(value)}원` : `${row[column]}${unit}`,
    };
  }).filter(row => Number.isFinite(row.value));
  if (view.sort) bars.sort((a, b) => b.value - a.value);
  return bars.slice(0, view.max);
}

function chartBody(view, selected) {
  const [tableId, column, option] = view.options[selected];
  if (column === null) return tableMarkup(tableId);
  const bars = barData(view, selected);
  if (bars.length === 0) return '<p class="empty">이 항목에서 비교할 유효 집계가 없습니다.</p>';
  const scale = Math.max(1, ...bars.map(bar => Math.abs(bar.value)));
  const peak = bars.reduce((current, bar) => Math.abs(bar.value) > Math.abs(current.value) ? bar : current);
  return `<div class="chart-summary"><span>선택 지표</span> <strong>${escapeHTML(option)}</strong><span class="source-chip">원본 표 ${escapeHTML(tableId)}</span></div>
    <ul class="bars" aria-label="${escapeHTML(option)}">${bars.map(bar => `<li class="${bar === peak ? "peak" : ""}">
      <span class="bar-name">${escapeHTML(bar.label)}</span>
      <span class="track" aria-hidden="true"><span style="--percent:${100 * Math.abs(bar.value) / scale}%"></span></span>
      <span class="bar-value">${escapeHTML(bar.display)}${view.ratio ? ` <small>${escapeHTML(bar.original)}</small>` : ""}</span>
    </li>`).join("")}</ul>`;
}

function rankedRoutes(selected) {
  const source = tables["17"];
  const column = [2, 3, 4][selected];
  const routes = [...source.rows].sort((a, b) =>
    parseValue(b[column], {}) - parseValue(a[column], {}));
  return `<ol class="route-ranking">${routes.slice(0, 3).map(row => `<li>
    <span>${escapeHTML(row[0])} → ${escapeHTML(row[1])}</span>
    <strong>${escapeHTML(row[column])}건</strong>
  </li>`).join("")}</ol>`;
}

function chart(viewName) {
  const view = views[viewName];
  const selected = view.initial ?? 0;
  return `<section class="panel chart-panel" data-view="${viewName}" aria-labelledby="chart-title">
    <div class="panel-head"><div><h2 id="chart-title">${escapeHTML(view.title)}</h2><p>${escapeHTML(view.note)}</p></div>
      ${view.options.length > 1 ? `<label class="metric-picker"><span>비교 지표</span><select data-chart-select>${view.options.map(([, , name], i) =>
        `<option value="${i}"${i === selected ? " selected" : ""}>${escapeHTML(name)}</option>`).join("")}</select></label>` : ""}
    </div>
    <div class="chart-body" aria-live="polite">${chartBody(view, selected)}</div>
    ${view.movement ? `<p class="chart-foot" aria-live="polite" data-chart-takeaway>${movementTakeaway(selected)}</p>
      <div class="route-panel"><h3>원본 상위 15개 경로 안에서 다시 비교</h3>
        <div data-route-ranking aria-live="polite">${rankedRoutes(selected)}</div>
        <p>원본 표 17의 전체 후보 상위 15개를 현재 필터 기준으로 다시 정렬합니다.</p>
      </div>` : ""}
  </section>`;
}

function movementTakeaway(selected) {
  const view = views.movement;
  const bars = barData(view, selected);
  if (!bars.length) return "이 기준으로 비교할 유효 집계가 없습니다.";
  const peak = bars.reduce((current, bar) => bar.value > current.value ? bar : current);
  return `${view.options[selected][2]} 기준으로 ${peak.label}에 ${peak.display}으로 가장 많았습니다. 반복 경로와 해당 기간의 작업 로그를 대조할 출발점으로 보세요.`;
}

function insightCard(data) {
  const scope = data.scope ?? "2025년 서울 기준 또는 아래 근거에 명시된 사례";
  const highlights = data.highlights ?? data.metrics.slice(0, 3).map(([label, value, basis]) => `${label} ${value} · ${basis}`);
  return `<aside class="pulse-advice" aria-labelledby="decision-title">
    <h2 id="decision-title">핵심 인사이트</h2>
    <ul class="pulse-insight-list">${highlights.map(text => `<li>${escapeHTML(text)}</li>`).join("")}</ul>
    <details><summary>더보기</summary>
      <dl><div><dt>근거와 해석</dt><dd>${escapeHTML(data.evidence)}</dd></div>
        <div><dt>운영 제언</dt><dd>${escapeHTML(data.action)}</dd></div>
        <div><dt>검증 지표</dt><dd>${escapeHTML(data.measure)}</dd></div></dl>
      <p>범위 · ${escapeHTML(scope)}${data.limit ? ` · ${escapeHTML(data.limit)}` : ""}</p>
      ${data.next ? link(...data.next, "text-link") : ""}
    </details>
  </aside>`;
}

function fileCards(keys) {
  return keys.map(key => {
    const file = files[key];
    const type = file.path.endsWith(".csv") ? "CSV" : "원본 HTML";
    return `<a class="file" href="../${escapeHTML(file.path)}"><span>${escapeHTML(file.title)}</span><small>${type} <span aria-hidden="true">↗</span></small></a>`;
  }).join("");
}

function home() {
  const data = analysis.city;
  const prompts = [
    ["어디서 언제 빌리기 어려웠나?", "월별 대여와 0대율로 살펴보기", "#story/demand"],
    ["주변에서 대신 빌릴 수 있었나?", "0대 관측과 반경별 대체 비교", "#analysis/inventory"],
    ["어디에 몇 대를 먼저 배치할까?", "공급 후보와 시범 배치 조건", "#operations/design"],
  ];
  return `${insightCard(data)}<section class="hero">
      <div class="hero-content"><p class="eyebrow"><span></span> 2025년 1–12월 · 서울 25개 자치구</p>
        <h1>서울 따릉이,<br>어디서 언제 부족했을까?</h1>
        <p>대여와 정시 재고 기록으로 부족이 반복된 곳을 찾고,<br class="desktop-break"> 주변 대여 안내와 재배치 방안을 살펴봅니다.</p>
        <div class="hero-links">${link("#story/demand", "이야기 시작", "primary")}${link("#analysis/movement", "자전거 위치 변경 후보", "hero-link")}</div></div>
    </section>
    <section class="section-block pathways" aria-labelledby="path-heading">
      <div class="section-head"><h2 id="path-heading">무엇을 알아보고 싶나요?</h2><a href="#analysis/city">주제별 분석 열기 <span aria-hidden="true">→</span></a></div>
      <div class="prompt-grid">${prompts.map(([title, description, href], i) => `<a class="prompt" href="${href}">
        <span aria-hidden="true" class="prompt-icon">${["▥", "⌖", "↗"][i]}</span>
        <strong>${title}</strong><span>${description}</span><span class="prompt-go" aria-hidden="true">↗</span>
      </a>`).join("")}</div>
    </section>
    <div class="home-chart">${chart(data.view)}</div>`;
}

function localNav(area, selected) {
  const items = area === "analysis"
    ? groups.map(([id, label]) => [id, label])
    : Object.entries(sections[area]).map(([id, { title }]) => [id, title]);
  return `<nav class="local-nav" aria-label="${areaNames[area]} 메뉴">${items.map(([id, label]) =>
    `<a href="#${area}/${id}"${id === selected ? ' aria-current="page"' : ""}>${escapeHTML(label)}</a>`).join("")}</nav>`;
}

function catalog(areaId) {
  return `<section class="section-block" aria-labelledby="catalog-heading">
    <div class="section-head catalog-head"><div><h2 id="catalog-heading">전체 지표·콘텐츠</h2><p>분류, 대여소명, 지표명, 주제 ID로 ${topics.length}개 주제와 원본 파일을 찾습니다.</p></div>
    <label class="search"><span class="visually-hidden">주제별 분석 검색</span><input type="search" id="catalog-search" placeholder="예: 문정, 트럭, G10"></label></div>
    <div id="catalog-results" data-domain="${areaId}">${catalogResults(areaId, "")}</div>
  </section>`;
}

function catalogResults(areaId, input) {
  const query = input.toLocaleLowerCase().trim();
  const matches = value => value.toLocaleLowerCase().includes(query);
  const selected = groups.find(([id]) => id === areaId);
  const items = topics.filter(topic => {
    if (!query) return groupFor(topic.id) === selected;
    const synonyms = topic.group === "G" ? "트럭 차량 이동 작업 로그" : "";
    return matches(`${topic.id} ${topic.title} ${topic.scope} ${topic.status} ${groupFor(topic.id)[1]} ${synonyms}`);
  });
  const keys = query ? Object.keys(files).filter(key => {
    const synonyms = ["flows", "timing", "standaloneRebalancing"].includes(key) ? "트럭 차량 이동" : "";
    return matches(`${files[key].title} ${synonyms}`);
  }) : selected[3];
  const extras = !query && areaId === "sources"
    ? link("../index.html#view=workbench&section=library", "기존 자료 보관함 · DB·SQL·재현 자료", "text-link") : "";
  return `<p class="results-count" role="status">${query ? "검색 결과" : escapeHTML(selected[1])} · 주제 ${items.length}개 · 파일 ${keys.length}개</p>
    ${items.length ? `<ul class="topics">${items.map(topic => `<li><a href="#topic/${topic.id}">
      <span class="topic-id">${topic.id}</span><strong>${escapeHTML(topic.title)}</strong>
      <span class="topic-status">${topic.id==="A06"?"":escapeHTML(topic.status)}</span><span class="topic-scope">${escapeHTML(topic.scope)}</span>
      <span class="topic-arrow" aria-hidden="true">↗</span>
    </a></li>`).join("")}</ul>` : ""}
    ${keys.length ? `<div class="source-files">${fileCards(keys)}</div>` : ""}${extras}
    ${!items.length && !keys.length ? '<p class="empty">해당하는 주제나 파일이 없습니다. 지역명, 주제 ID 또는 다른 검색어를 사용해 보세요.</p>' : ""}`;
}

function areaScreen(area, id) {
  const page = sections[area][id];
  const areaId = page.source ?? id;
  const data = { ...analysis[areaId], ...page };
  return `<div class="breadcrumb"><a href="#home">홈</a><span aria-hidden="true">/</span><span>${areaNames[area]}</span></div>
    ${insightCard(data)}
    ${localNav(area, id)}
    <header class="page-header"><p class="eyebrow"><span></span> ${areaNames[area]} · 2025 서울</p><h1>${escapeHTML(data.title)}</h1>
      <p class="page-question">${escapeHTML(data.question)}</p><p>${escapeHTML(data.guide)}</p>
      ${area !== "analysis" ? `<div class="related">${link(`#analysis/${areaId}`, "주제별 분석에서 상세 근거 보기")}
        ${area === "story" ? link(`#operations/${({ demand: "discover", access: "check", flows: "check", supply: "design", pilot: "evaluate" })[id]}`, "현장 조치에서 검토") : ""}</div>` : ""}
    </header>
    ${areaId === "places" || areaId === "inventory" ? `<p class="related">
      ${link("../index.html#view=axhub", "0대와 주변 대체 · 개별 역권")}
      ${link("../index.html#view=workbench&section=map", "지도 시간 개선형")}
    </p>` : ""}
    ${areaId === "movement" ? `<p class="related">${link("../index.html#view=workbench&section=flows&doc=inventoryBalance", "정시 재고–거래 차이 보기")}</p>` : ""}
    <div class="analysis-chart">${chart(data.view)}</div>
    ${tableDetails(data.tables)}
    ${area === "analysis" ? catalog(id) : ""}`;
}

function topicScreen(id) {
  const topic = topicById.get(id);
  const group = groupFor(id);
  const summary = analysis[group[0]];
  const hasEvidence = topic.evidence.some(tableId => Object.hasOwn(tables, tableId));
  const tableIds = topic.evidence.filter(tableId => Object.hasOwn(tables, tableId));
  const source = `../index.html#topic=${id}${tableIds.length ? `&table=${tableIds[0]}` : ""}`;
  const firstTable = tables[tableIds[0]];
  const highlights = tableIds.length ? firstTable.rows.slice(0,3).map(row => row.slice(0,4).join(" · ")) : [];
  if (highlights.length < 3) highlights.push(`자료 상태 · ${topic.status}`, `연결 근거 표 ${tableIds.length}개`, topic.scope);
  const data = {
    highlights: highlights.slice(0,3),
    evidence: hasEvidence ? `연결 표 ${tableIds.join(", ")}에서 주제에 관련된 수치를 확인하세요. 범위와 분모는 표의 조건과 함께 읽습니다.` : `원본 자료 상태는 ‘${topic.status}’입니다. 이 주제에 연결된 집계표는 없습니다.`,
    action: hasEvidence ? topicAdvice[topic.group] : `‘${topic.title}’에 필요한 별도 자료를 확인한 뒤 판단하세요. 현재 단계에서는 관련 요약 화면으로 비교할 지역·시간대를 좁힐 수 있습니다.`,
    measure: summary.measure,
    scope: hasEvidence ? "이 주제에 연결된 원본 수치표" : "원자료 확보 전 점검 기준",
    limit: topic.kind === "model" ? "이 주제는 가정에 따른 모형 또는 모의로 분류됩니다. 현장 확인과 비교군이 필요합니다." : "",
    next: [`#analysis/${group[0]}`, "분류의 사례와 제언 보기"],
  };
  return `<div class="breadcrumb"><a href="#home">홈</a><span aria-hidden="true">/</span><a href="#analysis/${group[0]}">${group[1]}</a></div>
    ${insightCard(data)}
    ${localNav("analysis", group[0])}
    <header class="page-header"><p class="eyebrow"><span></span> ${id}${id==="A06"?"":" · "+escapeHTML(topic.status)}</p>
      <h1>${escapeHTML(topic.title)}</h1><details class="topic-read"><summary>해석 방법</summary><p>${escapeHTML(AnalysisHelp.topic(topic))}</p></details><p>${escapeHTML(topic.scope)}</p><div class="related">${link(source, "원본의 방법과 범위 보기")}</div></header>
    <div class="topic-detail"><section class="panel topic-tables"><h2>원본 분석 수치</h2>
      ${hasEvidence ? tableIds.map(tableMarkup).join("") : '<p class="empty">아직 연결된 수치표가 없는 주제입니다. 자료를 확보한 뒤 운영 판단에 반영하세요.</p>'}</section>
    </div>`;
}

function render() {
  const [area, id] = getRoute();
  const currentArea = area === "topic" ? "analysis" : area;
  for (const item of document.querySelectorAll("[data-area]")) {
    if (item.dataset.area === currentArea) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  main.innerHTML = area === "home" ? home() : area === "topic" ? topicScreen(id) : areaScreen(area, id);
  document.title = `${main.querySelector("h1").textContent} | 서울 따릉이`;
  if (embedded) parent.postMessage({ type: "pulse-guide-route", route: `${area}/${id}` }, "*");
}

if (embedded) document.addEventListener("click", event => {
  const anchor = event.target.closest("a");
  if (!anchor || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const href = anchor.getAttribute("href");
  if (!href) return;
  if (href === "#home") {
    event.preventDefault();
    parent.postMessage({ type: "pulse-guide-open", hash: "#view=overview" }, "*");
  } else if (href.startsWith("../index.html#")) {
    event.preventDefault();
    parent.postMessage({ type: "pulse-guide-open", hash: anchor.hash }, "*");
  } else if (!href.startsWith("#")) {
    anchor.target = "_blank";
    anchor.rel = "noopener";
  }
});

main.addEventListener("change", event => {
  const selector = event.target.closest("[data-chart-select]");
  if (!selector) return;
  const panel = selector.closest("[data-view]");
  const selected = Number(selector.value);
  panel.querySelector(".chart-body").innerHTML = chartBody(views[panel.dataset.view], selected);
  const takeaway = panel.querySelector("[data-chart-takeaway]");
  if (takeaway) {
    takeaway.textContent = movementTakeaway(selected);
    panel.querySelector("[data-route-ranking]").innerHTML = rankedRoutes(selected);
  }
});

main.addEventListener("input", event => {
  if (event.target.id !== "catalog-search") return;
  const results = main.querySelector("#catalog-results");
  results.innerHTML = catalogResults(results.dataset.domain, event.target.value);
});

window.addEventListener("hashchange", () => {
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
});

document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  main.focus();
});

document.querySelector("#source-version").textContent = `2025 서울 따릉이 분석 · 원본 origin/main ${revision.slice(0, 7)}`;
render();
