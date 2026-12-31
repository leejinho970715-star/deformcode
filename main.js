const products = [
  {id:"split-lapel",name:"Split Lapel Jacket",type:"OUTERWEAR",color:"INK BLACK",price:248000,image:"jacket.jpg",alt:"흰색 스티치와 어긋난 라펠이 있는 검정 재킷",description:"가봉선을 따라 이어진 밝은 스티치와 중심에서 비켜난 라펠. 길이가 다른 앞단이 겹쳐지며 재킷의 윤곽을 만듭니다."},
  {id:"double-seam",name:"Double Seam Trousers",type:"BOTTOMS",color:"CHARCOAL",price:168000,image:"trousers.jpg",alt:"겹주름과 이중 봉제선이 있는 차콜 와이드 팬츠",description:"허리의 깊은 턱에서 시작하는 이중 봉제선. 넉넉한 바짓단이 움직일 때 옆 패널이 펼쳐집니다."},
  {id:"layered-hem",name:"Layered Hem Shirt",type:"TOPS",color:"BONE WHITE",price:132000,image:"shirt.jpg",alt:"길이가 다른 흰색 코튼 패널을 겹친 셔츠",description:"사선으로 자른 면 패널을 겹쳐 밑단에 단차를 냈습니다. 셔츠 한 장으로 비대칭 레이어를 만들 수 있습니다."}
];
const looks = [
  {image:"campaign.jpg",title:"EXPOSED SEAMS",caption:"콘크리트 위로 드리운 겹과 그림자.",alt:"노출된 시접이 돋보이는 블랙 테일러링 캠페인"},
  {image:"look-coat.jpg",detail:"campaign.jpg",id:"coat",title:"OFFSET BALANCE",caption:"긴 코트의 여밈이 중심을 비켜가는 순간.",alt:"비대칭 재단의 블랙 코트를 입은 모델"},
  {image:"look-shirt.jpg",detail:"shirt.jpg",id:"shirt",title:"LAYERED HEM",caption:"움직임에 따라 펼쳐지는 두 겹의 셔츠 밑단.",alt:"겹친 흰색 셔츠와 차콜 팬츠를 입은 모델"}
];
const $ = (selector) => document.querySelector(selector);
const itemById = new Map(products.map((item) => [item.id, item]));
const sizes = ["S", "M", "L"];
const currency = new Intl.NumberFormat("ko-KR", {style:"currency",currency:"KRW"});
const money = (value) => currency.format(value);
const keyFor = (id, size) => id + ":" + size;

function loadBag() {
  try {
    const saved = JSON.parse(localStorage.getItem("deformcode-bag") || "{}");
    return Object.fromEntries(Object.entries(saved).filter(([key, quantity]) => {
      const [id, size] = key.split(":");
      return key === keyFor(id, size) && itemById.has(id) && sizes.includes(size) &&
        Number.isSafeInteger(quantity) && quantity > 0 && quantity <= 99;
    }));
  } catch {
    return {};
  }
}

const bag = loadBag();
let look = 0;
let toastTimer;
let activeCategory = "ALL";
let lookRequest = 0;

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("shown");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("shown"), 2200);
}

function renderProducts(category) {
  activeCategory = category;
  for (const filter of $("#filters").children) {
    filter.setAttribute("aria-pressed", String(filter.dataset.category === category));
  }
  const visible = products.filter((item) => category === "ALL" || item.type === category);
  $("#products").innerHTML = visible.map((item) =>
    '<article><button class="product-card" type="button" data-product="' + item.id + '">' +
      '<span class="product-shot"><img src="assets/' + item.image + '" alt="' + item.alt + '" loading="lazy"><span class="quick" aria-hidden="true">+</span></span>' +
      '<span class="product-meta"><strong>' + item.name + '</strong><span class="price">' + money(item.price) +
      '</span><span class="mono">' + item.color + '</span></span></button></article>'
  ).join("");
}

function showProduct(item) {
  $("#product-content").innerHTML =
    '<div class="detail-grid"><img class="detail-image" src="assets/' + item.image + '" alt="' + item.alt + '"><div class="detail-copy">' +
    '<div class="mono">' + item.color + '</div><h2 id="product-title">' + item.name + '</h2>' +
    '<strong>' + money(item.price) + '</strong><p>' + item.description + '</p></div></div>' +
    '<div class="product-options"><div class="product-options-top">' +
    '<span class="mono">SIZE</span><div class="size" role="group" aria-label="사이즈 선택">' +
    sizes.map((size) => '<button type="button" aria-pressed="false" data-size="' + size + '">' + size + '</button>').join("") +
    '</div></div><button type="button" class="button" id="add-item" data-id="' + item.id + '">ADD TO BAG <span aria-hidden="true">+</span></button>' +
    '<p class="form-note" id="size-note" role="status"></p></div>';
  $("#product").showModal();
}

function renderBag() {
  let count = 0;
  let total = 0;
  const lines = Object.entries(bag).map(([key, quantity]) => {
    const [id, size] = key.split(":");
    const item = itemById.get(id);
    count += quantity;
    total += quantity * item.price;
    return '<article class="bag-line"><img src="assets/' + item.image + '" alt=""><div><strong>' + item.name +
      '</strong><p>' + size + ' · ' + money(item.price) + '</p><div class="qty" data-line="' + key + '">' +
      '<button type="button" data-change="-1" aria-label="' + item.name + ' 수량 줄이기">−</button><span>' + quantity + '</span>' +
      '<button type="button" data-change="1" aria-label="' + item.name + ' 수량 늘리기">+</button>' +
      '<button type="button" class="remove" data-change="remove" aria-label="' + item.name + ' 삭제">삭제</button></div></div></article>';
  });
  $("#bag-count").textContent = count;
  $(".bag-button").setAttribute("aria-label", "쇼핑백 열기, " + count + "개");
  $("#bag-content").innerHTML = count
    ? lines.join("") + '<div class="bag-total"><strong>합계</strong><strong>' + money(total) + '</strong></div><p class="form-note">스토어 프리뷰입니다. 상품 탐색과 쇼핑백을 체험할 수 있습니다.</p>'
    : '<p>쇼핑백이 비어 있습니다.</p><p><a href="' + $("a[data-shop]").getAttribute("href") + '" class="button" data-close-bag>SHOP THE COLLECTION</a></p>';
}

function updateBag(key, quantity) {
  if (quantity > 0) bag[key] = Math.min(quantity, 99);
  else delete bag[key];
  try { localStorage.setItem("deformcode-bag", JSON.stringify(bag)); } catch {}
  renderBag();
}

function showLook(direction) {
  window.labMetrics?.theme('lookbook');
  look = (look + direction + looks.length) % looks.length;
  const request = ++lookRequest;
  const entry = looks[look];
  document.querySelector('#style-edit')?.choose?.(['해체주의','비대칭','레이어링'][look]);
  const image = $("#look-image");
  const detail = $("#look-detail");
  Promise.all([entry.image, entry.detail].filter(Boolean).map((file) => {
    const preload = new Image();
    preload.src = "assets/" + file;
    return preload.decode();
  })).then(() => {
    if (lookRequest !== request) return;
    image.src = "assets/" + entry.image;
    image.alt = entry.alt;
    detail.hidden = !entry.detail;
    if (entry.detail) detail.src = "assets/" + entry.detail;
    $(".look-frame").classList.toggle("look-spread", Boolean(entry.detail));
    $(".look-frame").dataset.look = entry.id || "";
    $("#look-index").textContent = "0" + (look + 1) + " / 0" + looks.length;
    $("#look-title").textContent = entry.title;
    $("#look-caption").textContent = entry.caption;
    $(".look-controls").style.setProperty("--look-progress", (look + 1) / looks.length);
    image.dispatchEvent(new CustomEvent("lookchange", {detail: {direction}}));
  }).catch(() => {
    if (lookRequest === request) look = Number($("#look-index").textContent.slice(0, 2)) - 1;
  });
}

const categories = ["ALL", "OUTERWEAR", "BOTTOMS", "TOPS"];
if ($("#filters")) {
  $("#filters").innerHTML = categories.map((category) =>
    '<button type="button" data-category="' + category + '">' + category + '</button>'
  ).join("");
  renderProducts(activeCategory);
}
renderBag();

const quickTop = $(".quick-top");
const homeFooter = $("#footer");

if (homeFooter && location.hash === "#footer") {
  // Wait for the campaign and its scroll triggers to finish laying out the page.
  window.addEventListener("load", () => requestAnimationFrame(() => {
    if (location.hash === "#footer") homeFooter.scrollIntoView({behavior: "instant", block: "end"});
  }), {once: true});
}
function updateQuickTop() {
  const hidden = scrollY < 360;
  if (quickTop.hidden !== hidden) quickTop.hidden = hidden;
}
addEventListener("scroll", updateQuickTop, {passive:true});
addEventListener("pageshow", updateQuickTop);
updateQuickTop();

const menu = $(".menu-toggle");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.querySelector("span").textContent = open ? "−" : "+";
  $("#navigation").classList.toggle("expanded", open);
}
menu.addEventListener("click", () => toggleMenu(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menu.focus();
  }
});

document.addEventListener("click", (event) => {
  const filter = event.target.closest("[data-category]");
  if (filter) renderProducts(filter.dataset.category);
  const card = event.target.closest("[data-product]");
  if (card) showProduct(itemById.get(card.dataset.product));
  const opener = event.target.closest("[data-open]");
  if (event.target.closest("#navigation") || (opener && opener.dataset.open === "bag")) toggleMenu(false);
  if (opener) $("#" + opener.dataset.open).showModal();
  if (event.target.closest("[data-close-bag]")) $("#bag").close();
  if (event.target.tagName === "DIALOG") {
    const rect = event.target.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.target.close();
  }
});

$("#product")?.addEventListener("click", (event) => {
  const size = event.target.closest("[data-size]");
  if (size) {
    for (const button of $("#product").querySelectorAll("[data-size]")) {
      button.setAttribute("aria-pressed", String(button === size));
    }
    $("#size-note").textContent = "";
  }
  const add = event.target.closest("#add-item");
  if (!add) return;
  const selected = $("#product [data-size][aria-pressed=true]");
  if (!selected) {
    $("#size-note").textContent = "사이즈를 선택해 주세요.";
    return;
  }
  const key = keyFor(add.dataset.id, selected.dataset.size);
  if (bag[key] === 99) {
    $("#size-note").textContent = "이 옵션은 쇼핑백에 최대 99개까지 담을 수 있습니다.";
    return;
  }
  updateBag(key, (bag[key] || 0) + 1);
  $("#product").close();
  showToast("쇼핑백에 담았습니다.");
});

$("#bag-content").addEventListener("click", (event) => {
  const button = event.target.closest("[data-change]");
  if (!button) return;
  const {line} = button.closest("[data-line]").dataset;
  const {change} = button.dataset;
  updateBag(line, change === "remove" ? 0 : bag[line] + Number(change));
  const row = [...$("#bag-content").querySelectorAll("[data-line]")].find((element) => element.dataset.line === line);
  (row?.querySelector('[data-change="' + change + '"]') || $("#bag .close-button")).focus();
});

$("#previous")?.addEventListener("click", () => showLook(-1));
$("#next")?.addEventListener("click", () => showLook(1));

$(".look-buttons")?.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  showLook(event.key === "ArrowRight" ? 1 : -1);
});

const lookFrame = $(".look-frame");
let swipeStart;
lookFrame?.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.pointerType !== "touch") return;
  swipeStart = {id: event.pointerId, x: event.clientX, y: event.clientY};
});
lookFrame?.addEventListener("pointercancel", () => { swipeStart = undefined; });
lookFrame?.addEventListener("pointerup", (event) => {
  if (swipeStart?.id !== event.pointerId) return;
  const x = event.clientX - swipeStart.x;
  const y = event.clientY - swipeStart.y;
  swipeStart = undefined;
  if (Math.abs(x) > 42 && Math.abs(x) > Math.abs(y) * 1.4) showLook(x < 0 ? 1 : -1);
});

const studies = $(".studies");
const studyPreview = $(".study-preview");
const studyEntries = [...(studies?.querySelectorAll("[data-study]") ?? [])];
let selectedStudy = studyPreview?.dataset.current;
let hoveredStudy;

function showStudy(id) {
  if (studyPreview.dataset.current === id) return;
  studyPreview.dataset.current = id;
  const active = studyEntries.find((study) => study.dataset.study === id);
  for (const study of studyEntries) study.toggleAttribute("data-active", study === active);
  for (const image of studyPreview.querySelectorAll("[data-preview]")) {
    image.setAttribute("aria-hidden", String(image.dataset.preview !== id));
  }
  const caption = studyPreview.querySelector(".study-caption");
  if (caption) caption.textContent = active.querySelector("summary").textContent.trim();
  studyPreview.dispatchEvent(new CustomEvent("studychange"));
}

for (const study of studyEntries) {
  const id = study.dataset.study;
  const summary = study.querySelector("summary");
  summary.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    hoveredStudy = id;
    showStudy(id);
  });
  summary.addEventListener("focus", () => showStudy(id));
  study.addEventListener("toggle", () => {
    if (!study.open) return;
    selectedStudy = id;
    showStudy(hoveredStudy ?? id);
  });
}
studies?.addEventListener("pointerleave", () => {
  hoveredStudy = undefined;
  showStudy(document.activeElement.closest("[data-study]")?.dataset.study ?? selectedStudy);
});
studies?.addEventListener("focusout", (event) => {
  if (!studies.contains(event.relatedTarget)) showStudy(hoveredStudy ?? selectedStudy);
});

// Shared footer on the storefront and project pages.
;(() => {
  const info = document.querySelector("footer .brand-purpose > div")
  if (!info || info.querySelector(".brand-info")) return
  const credits = info.closest("footer").querySelector(".footer-brand > span")
  if (credits?.textContent.includes("©")) credits.remove()
  info.querySelector("p")?.remove()
  info.insertAdjacentHTML("beforeend", "<div class=\"brand-info\"><p>DEFORM CODE는 옷의 익숙한 구조를 새롭게 해석한 해체주의 패션 포트폴리오입니다.</p><p>자체 컬렉션 룩북에서 겉으로 드러난 봉제선과 비대칭 재단, 여러 겹으로 포갠 밑단을 찾아보세요.</p><p>무신사 추천 코너에서는 눈길을 끈 디테일을 일상에서 입어 볼 수 있도록 다른 브랜드의 제품과 코디를 소개합니다.</p><div class=\"brand-credits\"><strong>© 2026 DEFORM CODE. All rights reserved.</strong><span>Designed &amp; Developed By EungyuLee</span><span>문의 : <a href=\"mailto:leejinho970715@gmail.com\">leejinho970715@gmail.com</a></span></div><p class=\"brand-notice\">DEFORM CODE는 무신사 입점 상품을 소개하는 비공식 개인 포트폴리오입니다.<br>무신사 및 소개된 입점 브랜드와 제휴한 서비스가 아닙니다.<br />그러나 향후 정식으로 브랜드 런칭과 제휴 성공 절차를 목표로 준비하고 있습니다.</p></div>")
})()
