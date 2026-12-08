(() => {
  "use strict";

  const ENDPOINT = "/__unavailable-api/notify";
  const STORAGE_KEY = "puranemone-unavailable:notify-cooldown-until";
  const LABEL_IDLE = "管理人に通知する";
  const LABEL_SENDING = "送信中…";
  const LABEL_DONE = "通知済み";
  const LABEL_RELOAD = "再読み込み";

  const section = document.getElementById("notify");
  const button = document.getElementById("notify-button");
  const status = document.getElementById("notify-status");
  // 毎秒更新するため、読み上げ対象の status とは分ける
  const remaining = document.getElementById("notify-remaining");
  let countdownTimer;

  // JavaScript が動かない環境では押しても何も起きないため、動作する場合だけ表示する
  section.hidden = false;
  button.addEventListener("click", send);
  restoreCooldown();

  async function send() {
    setSending();
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const body = await response.json().catch(() => ({}));

      if (body.status === "notified") {
        startCooldown(body.retryAfterSeconds, "管理人に通知しました。");
      } else if (body.status === "already_notified") {
        startCooldown(body.retryAfterSeconds, "管理人には既に通知済みです。");
      } else if (body.status === "reachable") {
        setReachable();
      } else {
        setFailed();
      }
    } catch {
      setFailed();
    }
  }

  function setSending() {
    button.disabled = true;
    button.textContent = LABEL_SENDING;
    button.setAttribute("aria-busy", "true");
    setStatus("", "info");
  }

  function setFailed() {
    button.disabled = false;
    button.textContent = LABEL_IDLE;
    button.removeAttribute("aria-busy");
    setStatus("通知に失敗しました。時間をおいて再度お試しください。", "error");
  }

  // 復旧済みのため通知ではなく再読み込みを促す
  function setReachable() {
    button.removeEventListener("click", send);
    button.addEventListener("click", () => location.reload());
    button.disabled = false;
    button.textContent = LABEL_RELOAD;
    button.removeAttribute("aria-busy");
    setStatus("サーバーは復旧しています。ページを再読み込みしてください。", "success");
  }

  function setIdle() {
    clearInterval(countdownTimer);
    localStorage.removeItem(STORAGE_KEY);
    button.disabled = false;
    button.textContent = LABEL_IDLE;
    button.removeAttribute("aria-busy");
    remaining.textContent = "";
    setStatus("", "info");
  }

  function startCooldown(seconds, message) {
    const until = Date.now() + Math.max(0, Number(seconds) || 0) * 1000;
    localStorage.setItem(STORAGE_KEY, String(until));
    runCooldown(until, message);
  }

  function restoreCooldown() {
    const until = Number(localStorage.getItem(STORAGE_KEY));
    if (until > Date.now()) {
      runCooldown(until, "管理人には既に通知済みです。ありがとうございます。");
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  function runCooldown(until, message) {
    button.disabled = true;
    button.textContent = LABEL_DONE;
    button.removeAttribute("aria-busy");
    setStatus(message, "success");

    const tick = () => {
      const seconds = Math.ceil((until - Date.now()) / 1000);
      if (seconds <= 0) {
        setIdle();
        return;
      }
      remaining.textContent = `通知再送信可能になるまで ${formatDuration(seconds)}`;
    };

    clearInterval(countdownTimer);
    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  function setStatus(message, tone) {
    status.textContent = message;
    status.dataset.tone = tone;
  }

  function formatDuration(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }
})();
