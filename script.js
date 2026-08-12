const notice = document.getElementById("notice");
const archive = document.getElementById("archive");
const enterBtn = document.getElementById("enterBtn");
const backBtn = document.getElementById("backBtn");
const clock = document.getElementById("clock");

const docsTab = document.getElementById("docsTab");
const reportsTab = document.getElementById("reportsTab");
const docsPanel = document.getElementById("docsPanel");
const reportsPanel = document.getElementById("reportsPanel");

const reportForm = document.getElementById("reportForm");
const nicknameInput = document.getElementById("nickname");
const reportText = document.getElementById("reportText");
const reportCount = document.getElementById("reportCount");
const reportsList = document.getElementById("reportsList");
const reportTotal = document.getElementById("reportTotal");

const openNightRules = document.getElementById("openNightRules");
const closeNightRules = document.getElementById("closeNightRules");
const nightRulesPanel = document.getElementById("nightRulesPanel");

const REPORT_STORAGE_KEY = "agl_baekseok_resident_reports_v1";

function clearMobileFocus() {
  const active = document.activeElement;
  if (active && typeof active.blur === "function") {
    active.blur();
  }
}

function openArchive() {
  clearMobileFocus();
  notice.classList.add("hidden");
  archive.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openNotice() {
  clearMobileFocus();
  archive.classList.add("hidden");
  notice.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function switchPanel(panel) {
  const showReports = panel === "reports";

  if (nightRulesPanel) {
    nightRulesPanel.classList.add("hidden");
  }

  docsPanel.classList.toggle("hidden", showReports);
  reportsPanel.classList.toggle("hidden", !showReports);
  docsTab.classList.toggle("active", !showReports);
  reportsTab.classList.toggle("active", showReports);

  docsTab.setAttribute("aria-selected", String(!showReports));
  reportsTab.setAttribute("aria-selected", String(showReports));
}

function loadReports() {
  try {
    const saved = localStorage.getItem(REPORT_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveReports(reports) {
  localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(reports));
}

function formatReportTime(isoString) {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function renderReports() {
  const reports = loadReports();
  reportsList.replaceChildren();
  reportTotal.textContent = `${reports.length}건`;

  if (reports.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-reports";
    empty.textContent = "현재 이 브라우저에 저장된 주민 제보가 없습니다.";
    reportsList.appendChild(empty);
    return;
  }

  [...reports].reverse().forEach((report) => {
    const item = document.createElement("article");
    item.className = "report-item";

    const head = document.createElement("div");
    head.className = "report-item-head";

    const nickname = document.createElement("span");
    nickname.className = "report-nickname";
    nickname.textContent = report.nickname;

    const time = document.createElement("time");
    time.className = "report-time";
    time.dateTime = report.createdAt;
    time.textContent = formatReportTime(report.createdAt);

    const body = document.createElement("p");
    body.className = "report-body";
    body.textContent = report.text;

    head.append(nickname, time);
    item.append(head, body);
    reportsList.appendChild(item);
  });
}

function updateClock() {
  if (!clock) return;
  const now = new Date();
  const parts = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const map = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  clock.textContent = `${map.year}.${map.month}.${map.day} ${map.hour}:${map.minute}:${map.second}`;
}

enterBtn.addEventListener("click", () => {
  openArchive();
  switchPanel("docs");
});
backBtn.addEventListener("click", openNotice);
docsTab.addEventListener("click", () => switchPanel("docs"));
reportsTab.addEventListener("click", () => switchPanel("reports"));

reportText.addEventListener("input", () => {
  reportCount.textContent = String(reportText.value.length);
});

reportForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const nickname = nicknameInput.value.trim();
  const text = reportText.value.trim();
  if (!nickname || !text) return;

  const reports = loadReports();
  reports.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    nickname,
    text,
    createdAt: new Date().toISOString(),
  });

  saveReports(reports);
  renderReports();

  // 닉네임을 저장하지 않아, 다음 제보 때마다 작성자가 다시 설정하도록 한다.
  nicknameInput.value = "";
  reportText.value = "";
  reportCount.textContent = "0";
  nicknameInput.focus();
});

renderReports();
updateClock();
setInterval(updateClock, 1000);



function openNightRulesDocument() {
  clearMobileFocus();
  if (!docsPanel || !nightRulesPanel) return;
  docsPanel.classList.add("hidden");
  nightRulesPanel.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeNightRulesDocument() {
  clearMobileFocus();
  if (!docsPanel || !nightRulesPanel) return;
  nightRulesPanel.classList.add("hidden");
  docsPanel.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

if (openNightRules) openNightRules.addEventListener("click", openNightRulesDocument);
if (closeNightRules) closeNightRules.addEventListener("click", closeNightRulesDocument);
