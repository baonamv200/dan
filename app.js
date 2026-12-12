"use strict";

// Cấu hình công khai. Để trống để dùng trạng thái chờ; không đặt khóa bí mật tại đây.
const TIKTOK_VIDEO_URL = ""; // Ví dụ: https://www.tiktok.com/@user/video/123
const LOCAL_VIDEO_FILE = ""; // Ví dụ: assets/dan-promo.mp4 (ưu tiên hơn TikTok)
const EDGE_STORE_URL = "";
const CHROME_STORE_URL = "";
const CONTACT_URL = ""; // URL Zalo / Facebook / trang hỗ trợ chính thức.

function publicWebURL(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function externalLink(element, url) {
  element.href = url.href;
  element.target = "_blank";
  element.rel = "noopener noreferrer";
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

// Tabs: chuột, Enter / Space, mũi tên, Home và End.
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
function selectTab(tab, moveFocus = false) {
  tabs.forEach((item) => {
    const selected = item === tab;
    item.setAttribute("aria-selected", String(selected));
    item.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(item.getAttribute("aria-controls"));
    if (panel) panel.hidden = !selected;
  });
  if (moveFocus) tab.focus();
}
tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (event) => {
    let next;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      selectTab(tabs[next], true);
    }
  });
});

// Clipboard API; phương án dự phòng cho trình duyệt không hỗ trợ / không cấp quyền.
async function copyText(value) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Tiếp tục thử sao chép bằng vùng văn bản tạm.
    }
  }
  const field = document.createElement("textarea");
  field.value = value;
  field.className = "sr-only";
  field.setAttribute("aria-label", "Địa chỉ cần sao chép");
  field.readOnly = true;
  document.body.append(field);
  field.select();
  let success = false;
  try {
    success = document.execCommand("copy");
  } catch {
    success = false;
  } finally {
    field.remove();
  }
  return success;
}

let feedbackTimer;
document.querySelectorAll("[data-copy]").forEach((button) => {
  const label = button.textContent;
  let labelTimer;
  button.addEventListener("click", async () => {
    const success = await copyText(button.dataset.copy);
    button.focus({ preventScroll: true });
    button.textContent = success ? "Đã sao chép ✓" : "Thử lại";
    const feedback = document.getElementById("copy-feedback");
    if (feedback) {
      feedback.textContent = success
        ? "Đã sao chép. Dán vào thanh địa chỉ rồi nhấn Enter."
        : "Chưa sao chép được. Hãy chọn địa chỉ và nhấn Ctrl + C.";
      feedback.classList.add("is-visible");
      clearTimeout(feedbackTimer);
      feedbackTimer = setTimeout(() => feedback.classList.remove("is-visible"), 4500);
    }
    clearTimeout(labelTimer);
    labelTimer = setTimeout(() => { button.textContent = label; }, 3000);
  });
});

// Dùng details/summary để FAQ vẫn hoạt động khi JavaScript bị tắt.
const questions = Array.from(document.querySelectorAll(".faq-list details"));
questions.forEach((question) => {
  question.addEventListener("toggle", () => {
    if (question.open) questions.forEach((other) => {
      if (other !== question) other.open = false;
    });
  });
});

const storeURLs = { edge: EDGE_STORE_URL, chrome: CHROME_STORE_URL };
document.querySelectorAll("[data-store]").forEach((badge) => {
  const url = publicWebURL(storeURLs[badge.dataset.store]);
  if (!url) return;
  externalLink(badge, url);
  badge.removeAttribute("aria-disabled");
  badge.removeAttribute("role");
  const status = badge.querySelector("[data-store-status]");
  if (status) status.textContent = "Mở cửa hàng ↗";
});

const contactURL = publicWebURL(CONTACT_URL);
if (contactURL) document.querySelectorAll("[data-contact]").forEach((link) => {
  externalLink(link, contactURL);
  link.hidden = false;
});

const videoContainer = document.getElementById("video-container");
if (videoContainer) {
  let localURL = null;
  if (LOCAL_VIDEO_FILE.trim()) {
    try {
      const url = new URL(LOCAL_VIDEO_FILE, document.baseURI);
      if (url.origin === window.location.origin && /\.(mp4|webm|ogv)$/i.test(url.pathname)) localURL = url;
    } catch {
      // Cấu hình không hợp lệ: giữ khung chờ.
    }
  }
  if (localURL) {
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.setAttribute("aria-label", "Video giới thiệu và hướng dẫn DAN");
    video.src = localURL.href;
    const fallback = document.createElement("a");
    fallback.href = localURL.href;
    fallback.textContent = "Tải video giới thiệu DAN";
    video.append(fallback);
    videoContainer.replaceChildren(video);
  } else {
    const url = publicWebURL(TIKTOK_VIDEO_URL);
    const match = url && /^(www\.)?tiktok\.com$/i.test(url.hostname)
      ? url.pathname.match(/^\/@[^/]+\/video\/(\d+)\/?$/) : null;
    if (match) {
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.tiktok.com/embed/v2/${match[1]}`;
      iframe.title = "Video giới thiệu DAN trên TikTok";
      iframe.loading = "lazy";
      iframe.allow = "fullscreen";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      videoContainer.replaceChildren(iframe);
      const link = document.getElementById("tiktok-link");
      if (link) {
        externalLink(link, url);
        link.hidden = false;
      }
    }
  }
}

// Đọc kích thước thực của ZIP để số liệu vẫn đúng sau khi thay bản phát hành.
if (document.querySelector("[data-download-size]") && /^https?:$/.test(location.protocol)) {
  fetch("downloads/DAN-latest.zip", { method: "HEAD", cache: "no-cache" })
    .then((response) => {
      if (!response.ok) return;
      const bytes = Number(response.headers.get("content-length"));
      if (!Number.isFinite(bytes) || bytes <= 0) return;
      const unit = bytes >= 1048576 ? "MB" : "KB";
      const size = bytes / (unit === "MB" ? 1048576 : 1024);
      const label = `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(size)} ${unit}`;
      document.querySelectorAll("[data-download-size]").forEach((element) => { element.textContent = label; });
    })
    .catch(() => { /* Giữ kích thước có sẵn nếu kết nối bị gián đoạn. */ });
}
