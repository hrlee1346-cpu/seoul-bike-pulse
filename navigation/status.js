"use strict";

const PulseStatus = (() => {
  const metrics = {
    overview: [
      { key: "both", label: "대여·반납", unit: "건", series: [["대여", a => a.rent], ["반납", a => a.returns]] },
      { key: "rent", label: "대여", unit: "건", series: [["대여", a => a.rent]] },
      { key: "returns", label: "반납", unit: "건", series: [["반납", a => a.returns]] },
    ],
    stock: [
      { key: "rate", label: "정시 재고 0대율", unit: "%", series: [["정시 재고 0대율", a => oRate(a.empty, a.observed)]] },
      { key: "empty", label: "정시 0대 관측", unit: "회", series: [["정시 0대 관측", a => a.observed ? a.empty : null]] },
      { key: "observed", label: "유효 정시 관측", unit: "회", series: [["유효 정시 관측", a => a.observed]] },
    ],
  };
  const labels = { overview: ["이용", "거래"], stock: ["재고", "재고"] };
  const selectedMetric = { overview: "both", stock: "rate" };
  const months = [1, 12];
  const count = (value, unit) => hn(value) + unit;
  const tally = () => ({ rent: 0, returns: 0, observed: 0, empty: 0 });
  const sum = (base, add) => {
    base.rent += add.rent;
    base.returns += add.returns;
    base.observed += add.observed;
    base.empty += add.empty;
    return base;
  };
  let stationMatches = [];
  let current = null;
  let revision = 0;
  let ready = false;

  function activeView(){return !archiveMode&&hState.view==='date'?'overview':hState.view}
  function refresh() {
    if ($("summaryPane").dataset.statusView === activeView() && metrics[activeView()]) render(activeView());
  }

  function chooseMonth(edge, month, updateDate) {
    months[edge] = month;
    const summary = $(edge === 0 ? "statusStartMonth" : "statusEndMonth");
    summary.textContent = month + "월";
    summary.setAttribute("aria-label", (edge === 0 ? "시작 월 " : "종료 월 ") + month + "월");
    const picker = summary.parentElement;
    for (const button of picker.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.month) === month));
    }
    if (picker.open) {
      summary.focus();
      picker.open = false;
    }
    if (updateDate) {
      const day = edge === 0 ? hMonths.indexOf(month) : hMonths.lastIndexOf(month);
      $(edge === 0 ? "statusStartDate" : "statusEndDate").value = hDates[day];
    }
  }

  function stationOptions() {
    const select = $("statusStation");
    const previous = select.value;
    const district = overviewData.areas[Number($("statusDistrict").value)][0];
    const query = $("statusSearch").value.toLocaleLowerCase().replace(/\s+/g, "");
    stationMatches = window.pulseAXCity.stations.flatMap(([id, name, region], index) => {
      const matchesDistrict = district === "서울 전체" || district === region;
      const matchesText = (name + " " + id).toLocaleLowerCase().replace(/\s+/g, "").includes(query);
      return matchesDistrict && matchesText ? [[index, name + " · " + id]] : [];
    });
    const allLabel = query && !stationMatches.length ? "검색 결과 없음" : "전체 대여소";
    options("statusStation", [["", allLabel], ...stationMatches], previous);
    if (select.selectedIndex < 0) select.value = "";
    select.disabled = stationMatches.length === 0;
    $("statusMatches").textContent = stationMatches.length ? hn(stationMatches.length) + "곳 · 목록에서 선택" : "일치하는 대여소가 없습니다.";
    return select.value !== previous;
  }

  function switchGrain() {
    const daily = $("statusGrain").value === "day";
    $("statusDaily").hidden = !daily;
    $("statusMonthly").hidden = daily;
  }

  function install() {
    if (ready) return;
    ready = true;
    options("statusDistrict", overviewData.areas.map(([district], index) => [index, district]), 0);
    stationOptions();
    document.querySelectorAll(".status-month-picker").forEach((picker, edge) => {
      const grid = picker.querySelector(".status-month-grid");
      for (let month = 1; month <= 12; month++) {
        const choice = button(month + "월", () => {
          chooseMonth(edge, month, true);
          refresh();
        });
        choice.type = "button";
        choice.dataset.month = month;
        grid.append(choice);
      }
      chooseMonth(edge, months[edge], false);
      picker.addEventListener("toggle", () => {
        if (!picker.open) return;
        for (const other of document.querySelectorAll(".status-month-picker[open]")) {
          if (other !== picker) other.open = false;
        }
      });
      picker.addEventListener("keydown", event => {
        if (event.key !== "Escape" || !picker.open) return;
        picker.querySelector("summary").focus();
        picker.open = false;
      });
    });
    $("statusGrain").addEventListener("change", () => { switchGrain(); refresh(); });
    ["statusStartDate", "statusEndDate"].forEach((id, edge) => {
      $(id).addEventListener("change", () => {
        const day = dateNum($(id).value);
        if (day !== null) chooseMonth(edge, hMonths[day], false);
        refresh();
      });
    });
    $("statusDistrict").addEventListener("change", () => {
      $("statusStation").value = "";
      stationOptions();
      refresh();
    });
    $("statusSearch").addEventListener("input", () => { if (stationOptions()) refresh(); });
    $("statusSearch").addEventListener("keydown", event => {
      if (event.key !== "Enter" || !stationMatches.length) return;
      const exact = stationMatches.find(([index]) => window.pulseAXCity.stations[index][0] === event.target.value.trim());
      const match = exact ?? (stationMatches.length === 1 ? stationMatches[0] : null);
      if (match) {
        $("statusStation").value = String(match[0]);
        refresh();
      }
      $("statusStation").focus();
    });
    $("statusStation").addEventListener("change", refresh);
    $("statusMetric").addEventListener("change", event => {
      selectedMetric[activeView()] = event.target.value;
      refresh();
    });
    $("statusReset").addEventListener("click", () => {
      $("statusGrain").value = "month";
      chooseMonth(0, 1, true);
      chooseMonth(1, 12, true);
      $("statusDistrict").value = "0";
      $("statusSearch").value = "";
      $("statusStation").value = "";
      selectedMetric[activeView()] = metrics[activeView()][0].key;
      stationOptions();
      switchGrain();
      refresh();
    });
  }

  async function loadDays(area, station) {
    if (station === null) {
      const { days } = await loadOverviewArea(area);
      return days.map(a => ({ rent: a[4], returns: a[5], observed: a[0], empty: a[1] }));
    }
    const { series } = await AX.loadStation(station);
    const hours = hDates.length * 24;
    return hDates.map((_, day) => {
      const a = tally();
      for (let t = day * 24; t < (day + 1) * 24; t++) {
        const stock = series[t];
        a.rent += series[hours + t];
        a.returns += series[2 * hours + t];
        if (stock !== 65535) {
          a.observed++;
          if (stock === 0) a.empty++;
        }
      }
      return a;
    });
  }

  function group(days, start, end, daily) {
    const buckets = new Map();
    for (let day = start; day <= end; day++) {
      const key = daily ? hDates[day] : hDates[day].slice(0, 7);
      if (!buckets.has(key)) buckets.set(key, tally());
      sum(buckets.get(key), days[day]);
    }
    return [...buckets];
  }

  function showInsights(view, metric, rows, days) {
    const total = rows.reduce((a, [, day]) => sum(a, day), tally());
    const [metricName, value] = metric.series[0];
    const peak = rows.reduce((best, row) => {
      const measured = value(row[1]);
      return measured !== null && measured > (best ? value(best[1]) : -Infinity) ? row : best;
    }, null);
    const format = (a, unit) => unit === "%" ? a.toFixed(2) + "%" : count(a, unit);
    const peakTitle = metric.key === "both" ? "대여 최다 구간" : metricName + " 최고 구간";
    const peakValue = peak ? peak[0] + " · " + format(value(peak[1]), metric.unit) : "산출 불가";
    const peakDetail = peak && metric.unit === "%" ? count(peak[1].empty, "회") + " / " + count(peak[1].observed, "회") : "";
    const cards = view === "overview"
      ? [["대여", count(total.rent, "건")], ["반납", count(total.returns, "건")], [peakTitle, peakValue, peakDetail]]
      : [
          ["정시 재고 0대율", total.observed ? hPct(total.empty, total.observed) : "미관측", "0대 " + count(total.empty, "회") + " / 유효 " + count(total.observed, "회")],
          ["유효 정시 관측", count(total.observed, "회")],
          [peakTitle, peakValue, peakDetail],
        ];
    const net = total.returns - total.rent;
    $("statusInterpretation").textContent = view === "overview"
      ? "달력일 기준 하루 평균 대여 "+hn(Math.round(total.rent/days))+"건, 반납 "+hn(Math.round(total.returns/days))+"건입니다."
      : !total.observed ? "유효한 재고 관측이 없습니다. 기간을 넓혀 확인하세요."
      : "재고가 0대였던 정시 관측의 비율입니다. 관측 수가 다른 기간은 횟수보다 비율로 비교하고, 미관측 시간과 장기 휴지 여부를 확인하세요.";
    $("statusCards").replaceChildren(...cards.map(([title, value, note]) => {
      const card = create("div");
      card.append(create("span", title), create("strong", value));
      if (note) card.append(create("small", note));
      return card;
    }));
  }

  function draw(view, metric, rows, daily) {
    const chart = $("statusChart");
    const axis = view === "overview" ? "거래 건수 (건)" : metric.label + " (" + metric.unit + ")";
    const series = metric.series.map(([name, get]) => [name, rows.map(([, a]) => get(a))]);
    chart.setAttribute("aria-label", $("statusTitle").textContent + " 추이");
    $("statusYAxis").textContent = "Y축 · " + axis;
    $("statusXAxis").textContent = "X축 · " + (daily ? "날짜" : "월");
    hLegend("statusLegend", series.map(([name]) => name));
    hLine("statusChart", "statusChartDetail", rows.map(([key]) => daily ? key.slice(5) : Number(key.slice(5)) + "월"), series, metric.unit, null, null, index => {
      const [date, a] = rows[index];
      if (view === "overview") return date + " · 대여 " + count(a.rent, "건") + " · 반납 " + count(a.returns, "건");
      if (!a.observed) return date + " · 재고 미관측";
      return date + " · 0대율 " + hPct(a.empty, a.observed) + " · 0대 " + count(a.empty, "회") + " / 유효 관측 " + count(a.observed, "회");
    }, { adaptiveTicks: true, keyboard: true, dashSecondary: true, idle: "그래프에서 날짜나 월을 가리키면 상세 지표가 표시됩니다." });
  }

  async function render(view) {
    install();
    const ticket = ++revision;
    const [title, filter] = labels[view];
    $("statusCards").parentElement.querySelectorAll('.story-more a').forEach(a=>a.hidden=a.hash==='#view='+view);
    const daily = $("statusGrain").value === "day";
    const start = daily ? dateNum($("statusStartDate").value) : hMonths.indexOf(months[0]);
    const end = daily ? dateNum($("statusEndDate").value) : hMonths.lastIndexOf(months[1]);
    const area = Number($("statusDistrict").value);
    const stationValue = $("statusStation").value;
    const station = stationValue === "" ? null : Number(stationValue);
    const metric = metrics[view].find(option => option.key === selectedMetric[view]);
    if ($("statusTitle").dataset.view !== view) {
      options("statusMetric", metrics[view].map(({ key, label }) => [key, label]), metric.key);
      $("statusTitle").dataset.view = view;
    }
    $("statusMetric").value = metric.key;
    $("statusTitle").textContent = title + " 현황";
    $("statusMetricLabel").textContent = filter + " 지표";
    $("statusTrendTitle").textContent = title + " 추이";
    const key = [view, start, end, daily, area, station, metric.key].join("/");
    if (current?.key === key) {
      draw(view, metric, current.rows, daily);
      return;
    }
    current = null;
    $("statusInterpretation").textContent = "";
    AnalysisStory.render($("statusCards").parentElement,null);
    $("statusCards").replaceChildren();
    $("statusLegend").replaceChildren();
    $("statusChartHover").hidden = true;
    $("statusPlot").hidden = true;
    if (start === null || end === null || start > end) {
      $("statusScope").textContent = "2025년 안에서 종료일 또는 종료 월을 시작과 같거나 이후로 선택해 주세요.";
      return;
    }
    $("statusScope").textContent = "선택 범위의 지표를 불러오는 중…";
    try {
      const days = await loadDays(area, station);
      if (ticket !== revision || activeView() !== view || $("summaryPane").dataset.statusView !== view) return;
      const rows = group(days, start, end, daily);
      const scope = station === null ? overviewData.areas[area][0] : $("statusStation").selectedOptions[0].textContent;
      $("statusScope").textContent = scope + " · " + hDates[start] + " ~ " + hDates[end] + " · " + rows.length + (daily ? "일" : "개월");
      showInsights(view, metric, rows, end-start+1);
      const totals=rows.reduce((a,[,v])=>sum(a,v),tally());
      const stock=view==='stock', delta=totals.returns-totals.rent;
      const highest=days.slice(start,end+1).reduce((best,v,i)=>v.observed&&(!best||v.empty/v.observed>best.rate)?{day:start+i,rate:v.empty/v.observed}:best,null);
      const date=highest?.day??start;
      AnalysisStory.render($('statusCards').parentElement,[
        stock?'재고가 자주 바닥나는지 확인하려고 관측 횟수가 다른 기간을 0대율로 비교했습니다.':'대여량만 보고 보충을 결정하지 않도록 같은 기간에 반납으로 돌아온 물량을 함께 봤습니다.',
        stock?(totals.observed?scope+'의 0대율은 '+hPct(totals.empty,totals.observed)+'입니다. 하루 중 반복 소진인지 휴지 기간인지 확인한 뒤 보충을 결정해야 합니다.':'재고 관측이 없어 소진 여부를 판단할 수 없습니다.'):
        scope+'에서 '+(delta===0?'대여와 반납의 합계가 같습니다.':(delta>0?'반납이 대여보다 ':'대여가 반납보다 ')+hn(Math.abs(delta))+'건 많습니다.')+' 기간 합계만 보면 시간대별 부족을 놓칠 수 있습니다.',
        highest?'0대율이 가장 높은 날을 같은 요일과 비교합니다. '+(station===null?'':'일별 비교는 지역 단위로 전환합니다.'):'재고 자료가 누락된 구간을 먼저 확인합니다.',
        highest?hDates[date]+' 기록 보기':'데이터 정리 보기',highest?'#view=date&area='+area+'&month='+hMonths[date]+'&date='+hDates[date]:'#topic=A06&table=30'
      ]);
      $("statusPlot").hidden = false;
      draw(view, metric, rows, daily);
      current = { key, rows };
    } catch (error) {
      if (ticket === revision && activeView() === view) $("statusScope").textContent = "선택한 범위의 데이터를 읽지 못했습니다.";
      console.error(error);
    }
  }

  return { render };
})();
