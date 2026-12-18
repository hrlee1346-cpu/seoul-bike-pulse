"use strict";

const pulseScreens = {
  story: { title: "분석 이야기", href: "#view=guide&area=story", legacy: "이용·부족 이야기 이야기·분석·현장 조치" },
  analysis: { title: "주제별 분석", href: "#view=guide&area=analysis", legacy: "지표별 분석 상세 분석" },
  operations: { title: "현장 조치", href: "#view=guide&area=operations", legacy: "현장조치 운영 가이드" },
  overview: { title: "이용 현황", href: "#view=overview", legacy: "서울 운영 개요",
    evidence: "2025년 대여는 6월에 가장 많았고, 유효 정시 재고의 0대율은 9월에 가장 높았습니다.",
    action: "대여가 많은 달과 재고가 자주 0대였던 달을 각각 골라, 같은 요일·시간대에 부족이 반복되는지 확인하세요.",
    check: "지역별 대여 건수, 관측 건수, 정시 0대율",
    next: ["#view=date","날짜별 기록 확인"] },
  stock: { title: "재고 현황", href: "#view=stock", legacy: "정시 재고 0대율 · 자치구·대여소별 추이" },
  date: { title: "날짜별 상세 기록", href: "#view=date", legacy: "일자별 지표",
    evidence: "달력은 일별 대여와 유효 정시 재고를 보여 주며, 재고 미관측일에는 0대율을 산출할 수 없습니다.",
    action: "정시 0대가 많았던 날은 같은 요일의 다른 날과 비교해, 반복되는 시간대를 현장 점검 후보로 좁히세요.",
    check: "비교일의 날씨·휴지 이력과 정시 재고 관측 수",
    next: ["#view=weather","날씨 조건 비교"] },
  weather: { title: "날씨별 대여 변화", href: "#view=weather&scatter=day", legacy: "날씨에 따른 대여 변화 기온·강수 비 건조 산점도",
    evidence: "건조 비교군의 월·요일 유형·시각·기온 조건과 표본 수에 따라 강수 비교값이 달라집니다.",
    action: "조건이 유사한 비교군이 충분할 때만 강수 전후의 보충 시간을 검토하세요. 표본이 적으면 배치 변경 판단을 보류하세요.",
    check: "비교군 표본 수, 강수 전후 대여량과 정시 0대율",
    next: ["#view=presentation&topic=weather","기상 수치와 분모 확인"] },
  hub: { title: "역권별 재고·대체", href: "#view=axhub", legacy: "개별 역권 문정 마곡 영등포",
    evidence: "같은 역도 300m·500m를 고르면 포함 대여소와 거래·재고 집계가 달라집니다.",
    action: "두 반경에서 공통으로 부족이 반복되는 대여소부터, 출입구별 보행 동선과 도착 시간대의 재고를 점검하세요.",
    check: "포함 대여소, 유효 재고 관측과 보행 경로",
    next: ["#view=inventory","대여소별 권장 재고 보기"] },
  map: { title: "대여소 진단과 공급 지도", href: "#view=workbench&section=map", legacy: "지도·시간 드릴다운",
    evidence: "같은 날짜와 시각의 대여소별 재고를 비교할 수 있습니다.",
    action: "0대가 모인 곳에서 가까운 대여소의 잔량을 확인하고, 공급 후보는 자체 대여 수요를 남길 수 있는 곳부터 검토하세요.",
    check: "동일 정시 관측 여부, 공급지 잔량, 실제 이동 경로",
    next: ["#view=overview&focus=access","주변 대체 후보 확인"] },
  inventory: { title: "대여소별 권장 재고", href: "#view=inventory", legacy: "대여소 재고 계획 P90 거치대 공급",
    evidence: "실제와 권장 재고가 함께 있는 정시에서 차이를 볼 수 있습니다. 권장값의 비교 기간은 표본에 따라 달라집니다.",
    action: "권장 미달이 반복되면 배치 직전 실재고와 공급처 잔량을 확인해 시험 대수를 정하세요. 비교값이 비어 있으면 대수를 보류하세요.",
    check: "권장 산출 표본, 거치 여력, 개입 전후 대여 실패",
    next: ["#view=presentation&topic=inventory","정시 관측 근거 확인"] },
  access: { title: "0대와 주변 대체", href: "#view=overview&focus=access", legacy: "주변 대체 대여소 300m 500m 1km",
    evidence: "대체율은 같은 정시의 주변 재고를 직선 반경과 최소 대수 조건으로 비교한 값입니다.",
    action: "대체 후보가 반복해 확인되면 앱 안내를, 판정 가능한 기록에서 대체 없음이 반복되면 사전 배치를 검토하세요. 판정 보류는 별도로 보세요.",
    check: "동일 정시 판정 건수, 보행 접근, 실제 대여 성공",
    next: ["#view=presentation&topic=overview","반경별 분모 확인"] },
  jung: { title: "중구 대여소 사례", href: "#view=overview&district=jung", legacy: "중구 사례 삼성사이버빌리지아파트 남산타운 중부세무서",
    evidence: "중구 상세는 선택 대여소와 시간대의 0대 관측 및 주변 재고를 비교합니다.",
    action: "같은 시간에 대체 가능 여부가 반복되는지 확인한 뒤, 보행 접근이 쉬운 곳과 배치가 필요한 곳을 구분해 점검하세요.",
    check: "사례 대여소별 관측 분모, 주변 접근 경로, 대여 실패",
    next: ["#view=overview&focus=access","다른 지역과 비교"] },
  zero: { title: "연속 0대 대여소", href: "#topic=D03&table=6", legacy: "연속 0대 품절",
    evidence: "연속 0대는 유효 정시 기록을 연이어 관측한 횟수입니다. 누락 시각에서는 연속 구간이 끊깁니다.",
    action: "장기 0대가 반복된 대여소의 휴지·이전·장비 상태부터 확인하고, 운영 중인 곳은 시간대별 대여·반납을 대조하세요.",
    check: "운영 로그, 실제 0대 지속시간, 대여 시도",
    next: ["#view=inventory","실제·권장 재고 비교"] },
  flows: { title: "자전거 위치 변경 후보", href: "#view=workbench&section=flows", legacy: "유입·유출과 이동 트럭 차량 작업",
    evidence: "동일 자전거의 직전 반납소와 다음 대여소가 달라진 기록을 후보로 집계합니다.",
    action: "거리·기록 간격을 좁혀도 반복되는 경로부터 차량 로그를 대조해 실제 작업 여부를 확인하세요.",
    check: "실제 작업 시각·이동 대수·도착지 재고",
    next: ["#view=inventory","도착지 권장 재고 확인"] },
  f01: { title: "당일 편도·양방향 거래", href: "#topic=F01&table=12", legacy: "같은 날 양방향 거래 당일 양방향 이동 단방향 양방향 순서 매칭",
    evidence: "당일 도착과 역방향 출발을 거래 순서로 대응합니다. 경로 상세에서 0대율과 실제·권장 재고를 함께 볼 수 있습니다.",
    action: "한 방향의 출발 피크에 0대나 권장 미달이 반복되는 대여소·시각을 골라 사전 배치 후보로 점검하세요.",
    check: "점검 시간의 실제 대여 실패와 주변 대여소 재고",
    next: ["#view=inventory","대여소별 배치 기준 확인"] },
  presentation: { title: "세부 근거표", href: "#view=presentation", legacy: "집계 근거·수치 검증",
    evidence: "수치 대조표에 원자료로 확인된 값, 분모가 다른 값, 모형 원표가 필요한 값이 표시됩니다.",
    action: "수치를 비교할 때 기간·분모를 먼저 맞추고, 모형 결과에는 가정과 검증 대기 상태를 함께 적으세요.",
    check: "2월 권종별 시간대 파일, 91일 모형 원표, 셔틀 정류장 근거",
    next: ["#view=presentation&topic=checks","슬라이드별 수치 대조"] },
  simulation: { title: "시민 재배치 효과 모의", href: "#view=workbench&section=simulation", legacy: "시민 재배치 모의 이용자 시뮬레이션",
    evidence: "참여율·보상·우회 범위의 가정을 바꾸면 모의 효과와 공급지 재고 영향이 달라집니다.",
    action: "공급지 여유가 확인되고 우회 거리가 짧은 곳에서 비교 대여소를 둔 소규모 안내·보상 시범을 검토하세요.",
    check: "실제 수락률, 이동 시간, 추가 대여, 공급지 품절",
    next: ["#view=presentation&topic=scenarios","모의와 실측의 검증 범위 확인"] },
  reports: { title: "운영 대안과 비용", href: "#view=workbench&section=reports", legacy: "운영 대안·비용 보고서 보고서·사업성",
    evidence: "문정역 사업성 보고서는 대안별 예상 회복과 가정 비용을 비교합니다.",
    action: "같은 회복 목표에서 비교할 대안을 고르고, 현장 비용과 효과가 확인된 뒤 확대 여부를 판단하세요.",
    check: "추가 대여 1건당 실비, 공급지 영향, 비용의 산정 기간",
    next: ["#view=presentation&topic=scenarios","사업성 가정 확인"] },
  catalog: { title: "지표·수치표 검색", href: "#view=catalog", legacy: "지표·분석 찾아보기 전체 지표·콘텐츠 수치표",
    evidence: "분석 주제마다 관련 수치표, 집계 단위와 원천 자료가 연결됩니다.",
    action: "표를 인용하기 전에 표 ID와 기간·분모를 확인하고, 직접 연결된 표가 없으면 필요한 원자료를 확인하세요.",
    check: "표 ID, 원천의 기준일, 같은 조건에서 재현되는 수치",
    next: ["#view=workbench&section=library","원본 자료 확인"] },
  library: { title: "원본 데이터·재현 자료", href: "#view=workbench&section=library", legacy: "자료 보관함 원본 다운로드 SQL DB",
    evidence: "원천별 적재 정보와 분석 스크립트를 통해 자료 범위와 버전을 확인할 수 있습니다.",
    action: "결과를 재현할 때 원본 파일과 SQL의 버전, 수록기간·단위를 기록하고 같은 조건으로 집계하세요.",
    check: "누락 일자, 표본 수, 원천별 교차 집계",
    next: ["#view=presentation&topic=checks","집계 근거 적용 예시"] },
};

const pulseInsights = {
  overview: ["2025년 서울 대여 3,737만 건", "대여는 6월, 정시 0대율은 9월이 최고", "연간 정시 0대율 10.69%"],
  date: ["평일 시간당 평균 대여는 18시가 최고", "평일 정시 0대율은 10시가 최고", "평일 10시의 정시 0대율 13.05%"],
  weather: ["양의 강수·신적설 기록일의 대여는 일평균 31.5% 적음", "시간 단위 비교는 월·요일·시각·기온을 맞춰 추정", "2월 대여 건수는 공개 파일마다 차이"],
  hub: ["마곡나루는 300→500m에서 대여소 5→14곳", "마곡나루 0대율은 9.08→12.13%", "잠실은 같은 반경 변경에서 12.53→12.61%"],
  map: ["문정 법조단지7의 9월 4일 재고는 16시 1대 → 17시 0대", "같은 사례의 17시 대여·반납은 각각 7건", "문정 법조단지7 평상시 평일 저녁 0대 관측은 22/318회"],
  inventory: ["신도림역 3번출구 7월 10일 08시 실제 58대", "해당 시간대 대여 12건·반납 39건", "다음 정시 재고 85대"],
  access: ["500m 대체 가능 74.98% · 2025년 서울 단기 판정 가능 기준", "500m 대체 없음 25.02% · 같은 분모", "단기 0대 중 32,682회는 판정 보류"],
  jung: ["남산타운아파트 정류장은 평상시 평일 일과 중 1,270/2,192회 0대", "같은 조건의 대체 미충족 1,038/1,101회", "주말 오후에는 157/317회 0대"],
  zero: ["전체 0대 관측 중 1회 연속 기록은 9.7%", "2~3회 연속은 16.7%", "24회 이상 연속은 25.0%"],
  flows: ["2025년 위치 변경 후보 170.9만 건", "300m 이상·6시간 이내로 좁히면 25.2만 건", "정시 재고와 거래가 설명한 재고는 유효 시간의 7.14%에서 차이"],
  f01: ["신정보도육교–오목교역은 당일 양방향 매칭 12,484건", "같은 경로의 방향별 거래 16,943건·13,040건", "마곡13단지–마곡역은 당일 양방향 매칭 10,067건"],
  presentation: ["2025년 정기권 이용 비중 83.40%", "월–금 08시 정기권 비중 94.25% · 2월 제외", "500m 대체 없음은 분모에 따라 18.45% 또는 25.02%"],
  simulation: ["마곡역–공항초등학교 사례에서 0대율 50.6→27.3% · 모의", "영등포역–신길선원가와인아파트 사례는 40.0→17.9% · 모의", "두 사례 모두 평일 08→09시의 반납지 변경 조건"],
  reports: ["문정역 300m 권역의 비교군 기대 대여 차이 223.2건", "500m 권역의 차이는 186.3건", "두 값은 각 반경의 실제 대여와 모형 기대치의 차이"],
  catalog: ["대여 거래는 2025년 12개월을 수록", "정시 0대율은 2,418.8만 유효 정시 관측 기준", "월별·시간대별 권종 파일은 수록 범위가 다름"],
  library: ["대여 원천 D01은 37,372,654건", "대여소 월간 이용 D02는 32,975행", "최신 좌표 스냅샷은 2,823개 대여소"],
};

const pulsePresentationInsights = {
  overview: pulseInsights.access,
  inventory: pulseInsights.inventory,
  stations: ["12월 말 대여소 2,799곳 중 2,790곳은 직선 700m 이내에 이웃 있음", "가장 가까운 이웃까지 평균 직선거리 189.9m", "칸당 하루 대여의 최고·최저 10분위 평균은 약 22배 차이"],
  weather: pulseInsights.weather,
  passes: ["정기권 이용은 연간 83.40% · 월별 12개월", "월–금 08시 정기권 이용 비중 94.25% · 시간대별 11개월", "2월 일별 이용에는 시간대 구분이 없음"],
  scenarios: pulseInsights.simulation,
  checks: pulseInsights.presentation,
};

const pulseFlowPages = {
  standaloneRebalancing: { title: "경로 지도", insights: pulseInsights.flows },
  inventoryBalance: { title: "정시 재고·거래 차이", insights: ["유효 대여소·시간 24,165,567구간 중 7.14%에서 차이", "절댓값 5대 이상 차이는 248,345구간", "신도림역 3번출구 사례는 08시 차이 0대, 10시 차이 −10대"],
    evidence: "다음 정시 재고에서 대여·반납을 반영한 예상 재고를 뺀 값입니다.", action: "큰 차이가 반복되는 대여소와 시간대를 먼저 확인하세요.", check: "차이가 난 정시의 작업·정비 기록과 재고 수집 시각", next: ["#view=workbench&section=flows","경로 지도에서 대조"] },
  flows: { title: "월별 유입·유출과 경로", insights: ["상왕십리역 1번출구는 후보 기준 유입 10,555건·유출 318건", "응암역2번출구→역촌 센트레빌은 전체 3,820건", "같은 경로는 300m 이상·6시간 이내 조건에서 825건"] },
  timing: { title: "자치구별 위치 변경 가능 시간", insights: ["전체 후보 중 300m 이상·6시간 이내는 252,116건", "직전 반납과 다음 대여가 같은 3시간대인 기록은 42,462건", "강남구 평일 후보는 유출 09~12시·유입 18~21시가 최고"] },
};

function pulseGuideRoute(params) {
  const defaults = { story: "demand", analysis: "city", operations: "discover" };
  const pages = {
    story: ["demand", "access", "flows", "supply", "pilot"],
    analysis: ["city", "places", "inventory", "movement", "weather", "simulation", "sources"],
    operations: ["discover", "check", "design", "evaluate"],
  };
  const area = Object.hasOwn(defaults, params.get("area")) ? params.get("area") : "story";
  const page = params.get("page");
  if (area === "analysis" && /^[A-K][0-9]{2}$/.test(page ?? "")) return { area, route: "topic/" + page };
  return { area, route: area + "/" + (pages[area].includes(page) ? page : defaults[area]) };
}

function pulseScreenKey(view, params) {
  if (view === "workbench") {
    const section = params.get("section");
    return ["map", "flows", "simulation", "reports", "library"].includes(section) ? section : "map";
  }
  if (view === "overview") {
    if (params.get("district") === "jung") return "jung";
    if (params.get("focus") === "access") return "access";
  }
  if (view === "catalog" && params.get("topic") === "D03" &&
      (!params.has("table") || params.get("table") === "6")) return "zero";
  return view;
}

function renderPulseAdvice(key, params) {
  const box = document.getElementById("pulseAdvice");
  const flow = key === "flows" ? pulseFlowPages[params.get("doc")] : null;
  const data = flow ? { ...pulseScreens[key], ...flow } : pulseScreens[key];
  const presentationTopic = key === "presentation" ? params.get("topic") : null;
  const section = presentationTopic && document.getElementById("presentation-" + presentationTopic);
  box.hidden = !data;
  if (!data) return;
  const wrap = key === "access" ? document.getElementById("accessTitle").closest("section")
    : key === "jung" ? document.getElementById("jungPanel") : document.getElementById("pulseMain").firstElementChild;
  if (section) {
    section.querySelector("header").after(box);
  } else if (wrap && wrap !== box && box.nextElementSibling !== wrap) {
    wrap.before(box);
  }
  const context = [key, params.get("doc"), presentationTopic].join("/");
  if (box.dataset.context !== context) {
    const detail = box.querySelector("details");
    detail.open = ["access","weather","inventory","date"].includes(key);
    detail.querySelector("summary").textContent = detail.open ? "해석과 제언" : "더보기";
    box.dataset.context = context;
  }
  setPulseInsights(box, flow?.insights ?? pulsePresentationInsights[presentationTopic] ?? pulseInsights[key], data);
}
