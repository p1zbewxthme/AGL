const SUPABASE_URL = "https://dwdrzmzurmgmjsemkcxs.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_wtt4NZc8XtHTWn19amfEIQ_-gt4Cx6Z";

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
const reportFeedback = document.getElementById("reportFeedback");

const openNightRules = document.getElementById("openNightRules");
const closeNightRules = document.getElementById("closeNightRules");
const nightRulesPanel = document.getElementById("nightRulesPanel");
const openMansionRules = document.getElementById("openMansionRules");
const closeMansionRules = document.getElementById("closeMansionRules");
const mansionRulesPanel = document.getElementById("mansionRulesPanel");

const supabaseClient =
  window.supabase && typeof window.supabase.createClient === "function"
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
    : null;

let isLoadingReports = false;
let refreshTimer = null;

function clearMobileFocus() {
  const active = document.activeElement;
  if (active && typeof active.blur === "function") active.blur();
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

async function switchPanel(panel) {
  const showReports = panel === "reports";

  if (nightRulesPanel) nightRulesPanel.classList.add("hidden");
  if (mansionRulesPanel) mansionRulesPanel.classList.add("hidden");

  docsPanel.classList.toggle("hidden", showReports);
  reportsPanel.classList.toggle("hidden", !showReports);
  docsTab.classList.toggle("active", !showReports);
  reportsTab.classList.toggle("active", showReports);

  docsTab.setAttribute("aria-selected", String(!showReports));
  reportsTab.setAttribute("aria-selected", String(showReports));

  if (showReports) {
    await loadAndRenderReports();
  }
}

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatReportTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function setReportFeedback(message = "", type = "") {
  if (!reportFeedback) return;
  reportFeedback.textContent = message;
  reportFeedback.classList.toggle("error", type === "error");
  reportFeedback.classList.toggle("success", type === "success");
}

function setReportsLoading() {
  if (!reportsList) return;
  reportsList.innerHTML = '<div class="empty-reports">제보 기록을 불러오는 중입니다.</div>';
}

async function fetchReportsFromSupabase() {
  if (!supabaseClient) {
    throw new Error("Supabase 클라이언트를 불러오지 못했습니다.");
  }

  const { data: reports, error: reportsError } = await supabaseClient
    .from("reports")
    .select("id,nickname,content,created_at")
    .order("created_at", { ascending: false });

  if (reportsError) throw reportsError;

  if (!reports || reports.length === 0) return [];

  const reportIds = reports.map((report) => report.id);

  const { data: replies, error: repliesError } = await supabaseClient
    .from("replies")
    .select("id,report_id,nickname,content,created_at")
    .in("report_id", reportIds)
    .order("created_at", { ascending: true });

  if (repliesError) throw repliesError;

  const repliesByReport = new Map();

  (replies || []).forEach((reply) => {
    if (!repliesByReport.has(reply.report_id)) {
      repliesByReport.set(reply.report_id, []);
    }
    repliesByReport.get(reply.report_id).push(reply);
  });

  return reports.map((report) => ({
    ...report,
    replies: repliesByReport.get(report.id) || [],
  }));
}

function renderReports(reports) {
  if (!reportsList || !reportTotal) return;

  reportTotal.textContent = `${reports.length}건`;

  if (reports.length === 0) {
    reportsList.innerHTML = `
      <div class="empty-reports">
        아직 등록된 주민 제보가 없습니다.
      </div>
    `;
    return;
  }

  reportsList.innerHTML = reports.map((report) => {
    const replies = Array.isArray(report.replies) ? report.replies : [];

    const repliesHTML = replies.length
      ? `
        <div class="reply-list">
          ${replies.map((reply) => `
            <div class="reply-item">
              <div class="reply-item-head">
                <span class="reply-nickname">${escapeHTML(reply.nickname)}</span>
                <span class="reply-time">${escapeHTML(formatReportTime(reply.created_at))}</span>
              </div>
              <p class="reply-body">${escapeHTML(reply.content)}</p>
            </div>
          `).join("")}
        </div>
      `
      : "";

    return `
      <article class="report-item" data-report-id="${escapeHTML(report.id)}">
        <div class="report-item-head">
          <span class="report-nickname">${escapeHTML(report.nickname)}</span>
          <span class="report-time">${escapeHTML(formatReportTime(report.created_at))}</span>
        </div>

        <p class="report-body">${escapeHTML(report.content)}</p>

        <div class="report-actions">
          <button
            type="button"
            class="reply-toggle"
            data-reply-toggle="${escapeHTML(report.id)}"
            aria-expanded="false"
          >
            답글${replies.length ? ` ${replies.length}` : ""}
          </button>
        </div>

        <form class="reply-form hidden" data-reply-form="${escapeHTML(report.id)}">
          <div class="form-row">
            <label>닉네임</label>
            <input
              name="replyNickname"
              type="text"
              maxlength="24"
              autocomplete="off"
              placeholder="이번 답글에 사용할 닉네임을 입력하십시오."
              required
            />
          </div>

          <div class="form-row">
            <label>답글 내용</label>
            <textarea
              name="replyText"
              maxlength="500"
              rows="4"
              placeholder="답글을 입력하십시오."
              required
            ></textarea>
          </div>

          <div class="reply-form-actions">
            <button type="button" class="reply-cancel">취소</button>
            <button type="submit" class="reply-submit">답글 등록</button>
          </div>
        </form>

        ${repliesHTML}
      </article>
    `;
  }).join("");

  bindReplyEvents();
}

async function loadAndRenderReports({ silent = false } = {}) {
  if (isLoadingReports) return;
  isLoadingReports = true;

  if (!silent) setReportsLoading();

  try {
    const reports = await fetchReportsFromSupabase();
    renderReports(reports);
    if (!silent) setReportFeedback("");
  } catch (error) {
    console.error("AGL report load error:", error);

    if (!silent) {
      reportsList.innerHTML = `
        <div class="empty-reports report-load-error">
          제보 기록을 불러오지 못했습니다.<br />
          잠시 후 다시 시도해 주십시오.
        </div>
      `;
      setReportFeedback(
        "데이터베이스 연결에 실패했습니다. Supabase의 테이블 및 RLS 설정을 확인해 주십시오.",
        "error"
      );
    }
  } finally {
    isLoadingReports = false;
  }
}

function bindReplyEvents() {
  document.querySelectorAll(".reply-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const item = button.closest(".report-item");
      const form = item ? item.querySelector(".reply-form") : null;
      if (!form) return;

      const willOpen = form.classList.contains("hidden");

      document.querySelectorAll(".reply-form").forEach((otherForm) => {
        if (otherForm !== form) otherForm.classList.add("hidden");
      });

      document.querySelectorAll(".reply-toggle").forEach((otherButton) => {
        if (otherButton !== button) otherButton.setAttribute("aria-expanded", "false");
      });

      form.classList.toggle("hidden", !willOpen);
      button.setAttribute("aria-expanded", String(willOpen));

      if (willOpen) {
        const input = form.querySelector('input[name="replyNickname"]');
        if (input) input.focus();
      }
    });
  });

  document.querySelectorAll(".reply-cancel").forEach((button) => {
    button.addEventListener("click", () => {
      const form = button.closest(".reply-form");
      const item = button.closest(".report-item");
      const toggle = item ? item.querySelector(".reply-toggle") : null;

      if (form) {
        form.reset();
        form.classList.add("hidden");
      }
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    });
  });

  document.querySelectorAll(".reply-form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!supabaseClient) {
        alert("데이터베이스 연결을 초기화하지 못했습니다.");
        return;
      }

      const item = form.closest(".report-item");
      const reportId = item ? item.dataset.reportId : "";
      const nickname = form.querySelector('input[name="replyNickname"]')?.value.trim() || "";
      const content = form.querySelector('textarea[name="replyText"]')?.value.trim() || "";
      const submitButton = form.querySelector(".reply-submit");

      if (!reportId || !nickname || !content) return;

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "등록 중";
      }

      try {
        const { error } = await supabaseClient
          .from("replies")
          .insert({
            report_id: reportId,
            nickname,
            content,
          });

        if (error) throw error;

        form.reset();
        await loadAndRenderReports({ silent: true });
      } catch (error) {
        console.error("AGL reply insert error:", error);
        alert("답글 등록에 실패했습니다. 잠시 후 다시 시도해 주십시오.");
      } finally {
        if (submitButton && document.body.contains(submitButton)) {
          submitButton.disabled = false;
          submitButton.textContent = "답글 등록";
        }
      }
    });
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

function openMansionRulesDocument() {
  clearMobileFocus();
  if (!docsPanel || !mansionRulesPanel) return;

  docsPanel.classList.add("hidden");
  if (nightRulesPanel) nightRulesPanel.classList.add("hidden");
  mansionRulesPanel.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeMansionRulesDocument() {
  clearMobileFocus();
  if (!docsPanel || !mansionRulesPanel) return;

  mansionRulesPanel.classList.add("hidden");
  docsPanel.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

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

function shouldBackgroundRefresh() {
  if (!reportsPanel || reportsPanel.classList.contains("hidden")) return false;

  const active = document.activeElement;
  if (
    active &&
    (active.tagName === "INPUT" || active.tagName === "TEXTAREA")
  ) {
    return false;
  }

  const openReply = document.querySelector(".reply-form:not(.hidden)");
  return !openReply;
}

function startBackgroundRefresh() {
  if (refreshTimer) clearInterval(refreshTimer);

  refreshTimer = setInterval(() => {
    if (shouldBackgroundRefresh()) {
      loadAndRenderReports({ silent: true });
    }
  }, 20000);
}

if (enterBtn) {
  enterBtn.addEventListener("click", async () => {
    openArchive();
    await switchPanel("docs");
  });
}

if (backBtn) backBtn.addEventListener("click", openNotice);
if (docsTab) docsTab.addEventListener("click", () => switchPanel("docs"));
if (reportsTab) reportsTab.addEventListener("click", () => switchPanel("reports"));

if (reportText) {
  reportText.addEventListener("input", () => {
    reportCount.textContent = String(reportText.value.length);
  });
}

if (reportForm) {
  reportForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!supabaseClient) {
      setReportFeedback("데이터베이스 연결을 초기화하지 못했습니다.", "error");
      return;
    }

    const nickname = nicknameInput.value.trim();
    const content = reportText.value.trim();
    const submitButton = reportForm.querySelector(".submit-report");

    if (!nickname || !content) return;

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "접수 중";
    }

    setReportFeedback("제보를 데이터베이스에 접수하고 있습니다.");

    try {
      const { error } = await supabaseClient
        .from("reports")
        .insert({
          nickname,
          content,
        });

      if (error) throw error;

      nicknameInput.value = "";
      reportText.value = "";
      reportCount.textContent = "0";

      setReportFeedback("제보가 정상적으로 접수되었습니다.", "success");
      await loadAndRenderReports({ silent: true });

      if (window.matchMedia("(min-width: 761px)").matches) {
        nicknameInput.focus();
      }
    } catch (error) {
      console.error("AGL report insert error:", error);
      setReportFeedback(
        "제보 등록에 실패했습니다. 잠시 후 다시 시도해 주십시오.",
        "error"
      );
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "제보 등록";
      }
    }
  });
}

if (openMansionRules) openMansionRules.addEventListener("click", openMansionRulesDocument);
if (closeMansionRules) closeMansionRules.addEventListener("click", closeMansionRulesDocument);
if (openNightRules) openNightRules.addEventListener("click", openNightRulesDocument);
if (closeNightRules) closeNightRules.addEventListener("click", closeNightRulesDocument);

if (!supabaseClient) {
  setReportFeedback(
    "Supabase 클라이언트를 불러오지 못했습니다. 네트워크 상태를 확인해 주십시오.",
    "error"
  );
}

updateClock();
setInterval(updateClock, 1000);
startBackgroundRefresh();
