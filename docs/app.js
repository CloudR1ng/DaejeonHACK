const $ = (id) => document.getElementById(id);
const ico = (key, size = 19) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
  icons[key] +
  "</svg>";
const safe = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const cats = ["전체", "먹거리", "놀거리", "카페·쉼터"];
const source = {
  market: [
    "대전관광 · 중앙시장 구석구석",
    "https://daejeontour.co.kr/find_djt/1",
  ],
  lounge: [
    "대전관광 · 트래블라운지",
    "https://daejeontour.co.kr/content/travel_lounge",
  ],
  sky: ["대전관광 · 으능정이", "https://daejeontour.co.kr/sights_djt/73"],
  museum: [
    "대전시립박물관",
    "https://www.daejeon.go.kr/his/HisContentsHtmlView.do?menuSeq=5804",
  ],
  cafe: [
    "다이닝코드 · 하얀책상",
    "https://www.diningcode.com/profile.php?rid=3lRMVOWzfPR4",
  ],
  osm: ["OpenStreetMap", "https://www.openstreetmap.org/"],
};
const link = (href, label) =>
  '<a rel="noopener noreferrer" target="_blank" href="' +
  href +
  '">' +
  label +
  "</a>";
const mapLink = (p) =>
  link(
    "https://map.naver.com/p/search/" + encodeURIComponent("대전 " + p.name),
    ico("Navigation", 15) + " 네이버 지도",
  );
let cat = 0,
  saved = false,
  view = "list",
  visible = [],
  timer,
  active,
  planTags = [],
  excluded = new Set(),
  minutes = 100,
  station = true,
  only = false,
  request = "",
  lastPlan;
function notice(text) {
  clearTimeout(timer);
  $("toast").hidden = false;
  $("toast").textContent = text;
  timer = setTimeout(() => ($("toast").hidden = true), 2700);
}
function save(k, v) {
  try {
    localStorage.setItem("bread-v1-" + k, JSON.stringify(v));
    return true;
  } catch {
    if (k === "hearts") notice("이 브라우저에서는 임시로만 저장돼요.");
    return false;
  }
}
function modal(title, content) {
  $("modal").innerHTML =
    '<div class="spread"><h2>' +
    title +
    '</h2><button aria-label="닫기" onclick="$(\'modal\').close()">' +
    ico("X") +
    "</button></div>" +
    content;
  $("modal").showModal();
}
$("modal").onclick = (e) => {
  if (
    e.target === $("modal") &&
    e.clientX < $("modal").getBoundingClientRect().left
  )
    $("modal").close();
};
const map = L.map("map", {
  zoomControl: false,
  attributionControl: false,
  minZoom: 14.5,
  maxZoom: 19,
  zoomSnap: 0.25,
  zoomDelta: 0.75,
  preferCanvas: true,
  maxBounds: [
    [36.315, 127.406],
    [36.344, 127.448],
  ],
  maxBoundsViscosity: 1,
}).setView([36.329, 127.428], 16);
L.control
  .attribution({ prefix: false })
  .addAttribution(
    link(
      "https://www.openstreetmap.org/copyright",
      "© OpenStreetMap contributors",
    ),
  )
  .addTo(map);
const draw = (k, color, w, polygon = false) => {
  const options = {
    interactive: false,
    color,
    weight: w,
    opacity: 1,
    fillOpacity: 1,
    smoothFactor: 0.55,
  };
  return (polygon ? L.polygon : L.polyline)(streets[k], options).addTo(map);
};
draw("g", "#cce7c3", 1, true);
draw("b", "#e3e2db", 1, true);
draw("w", "#a8d9f5", 1, true);
draw("r", "#d5d3ce", 2);
draw("m", "#fff", 3);
const roads = [
  ["s", "#fff", 3],
  ["f", "#ffffff", 3.5],
  ["l", "#e2dfd6", 9],
  ["l", "#fff", 7],
  ["a", "#e1ddd0", 17],
  ["a", "#fffdf8", 15],
].map(([k, c, w]) => [draw(k, c, w), w]);
function roadWidth() {
  roads.forEach(([l, w]) =>
    l.setStyle({
      weight: Math.max(1, w * 2 ** ((map.getZoom() - 16.5) * 0.64)),
    }),
  );
}
map.on("zoomend", roadWidth);
const markers = L.layerGroup().addTo(map),
  traces = L.layerGroup().addTo(map);
const div = (html, cls = "spot") =>
  L.divIcon({ html, className: cls, iconSize: [0, 0] });
for (const [t, y, x, a = 0] of [
  ["은행동", 36.3307, 127.4252],
  ["대흥동", 36.3246, 127.4273],
  ["중동", 36.33236, 127.4298],
  ["원동", 36.3271, 127.4339],
  ["선화동", 36.3304, 127.4207],
  ["대전천", 36.3268, 127.43052, -65],
  ["중앙로", 36.32766, 127.42286, -22],
  ["중앙로역", 36.3286, 127.4259],
  ["대전중앙시장", 36.32793, 127.43263],
  ["정동", 36.3349, 127.4308],
  ["대전로", 36.33078, 127.43311, -64],
  ["대종로", 36.325, 127.4279, 63],
]) {
  L.marker([y, x], {
    interactive: false,
    keyboard: false,
    zIndexOffset: -1000,
    icon: div(
      '<span style="transform:translate(-50%,-50%) rotate(' +
        a +
        'deg)">' +
        t +
        "</span>",
      "geo " + (a ? "road" : "") + (t.endsWith("역") ? " metro" : ""),
    ),
  }).addTo(map);
}
function fit(points) {
  const mini = $("stage").clientWidth < 600;
  map.invalidateSize(false);
  map.fitBounds(
    points.map((p) => p.xy),
    {
      paddingTopLeft: mini ? [56, 72] : [92, 95],
      paddingBottomRight: mini ? [56, 59] : [90, 80],
      maxZoom: 17.75,
      animate: false,
    },
  );
}
function pins(points, order = false, selected = -1) {
  hidePreview();
  markers.clearLayers();
  traces.clearLayers();
  const size = map.getSize();
  const small = size.x < 600;
  if (!size.x || !size.y) return;
  const busy = !order && points.length > 8 && map.getZoom() < 18.5;
  const groups = [];
  const priority = (p) => (p.id < 2 ? 0 : p.meta.label ? 1 : 2);
  const entries = points.map((p) => ({
    p,
    xy: map.latLngToContainerPoint(p.xy),
    members: [p],
  }));
  // Only dense areas need clusters. Pairs keep two independent click targets.
  const pending = entries.filter((e) => busy && priority(e.p) === 2);
  while (pending.length) {
    const entry = pending.shift();
    const near = pending.filter(
      (e) => entry.xy.distanceTo(e.xy) < (size.y < 220 ? 58 : small ? 38 : 43),
    );
    if (near.length >= 2) {
      for (const e of near) {
        pending.splice(pending.indexOf(e), 1);
        entry.members.push(e.p);
        e.absorbed = true;
      }
    }
  }
  const obstacles = [];
  const mapRect = $("map").getBoundingClientRect();
  for (const node of [
    $("origin"),
    $("about"),
    $("chat-launch"),
    document.querySelector(".toolbar"),
  ]) {
    const r = node.getBoundingClientRect();
    obstacles.push([
      r.left - mapRect.left,
      r.top - mapRect.top,
      r.right - mapRect.left,
      r.bottom - mapRect.top,
    ]);
  }
  const box = (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
  function free(r) {
    return (
      r[0] > 2 &&
      r[1] > 2 &&
      r[2] < size.x - 2 &&
      r[3] < size.y - 16 &&
      !obstacles.some(
        (b) =>
          r[0] < b[2] + 3 &&
          r[2] > b[0] - 3 &&
          r[1] < b[3] + 3 &&
          r[3] > b[1] - 3,
      )
    );
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const layout = entries
    .filter((e) => !e.absorbed)
    .sort(
      (a, b) =>
        Number(b.p.id === selected) - Number(a.p.id === selected) ||
        priority(a.p) - priority(b.p) ||
        b.members.length - a.members.length,
    );
  for (const { p, xy, members } of layout) {
    if (xy.x < -12 || xy.y < -12 || xy.x > size.x + 12 || xy.y > size.y + 12)
      continue;
    const fixed = p.id < 2,
      current = selected === p.id,
      cluster = members.length > 1;
    const named =
      !cluster &&
      (current ||
        (size.y >= 210 && (fixed || p.meta.label || points.length <= 7)));
    const sz = fixed ? 38 : small ? 29 : 33;
    const width = named
      ? Math.max(sz, Math.min(170, p.name.length * (small ? 11 : 12) + 16))
      : sz;
    const extra = named ? 21 : 0;
    const candidates = [];
    const check = (dx, dy) => {
      const x = clamp(xy.x + dx, width / 2 + 4, size.x - width / 2 - 4);
      const y = clamp(xy.y + dy, sz / 2 + 3, size.y - sz / 2 - extra - 19);
      const r = box(x, y + extra / 2, width, sz + extra);
      if (free(r))
        candidates.push({
          x,
          y,
          r,
          dist: Math.hypot(x - xy.x, y - xy.y + sz / 2),
        });
    };
    check(0, -sz / 2);
    for (
      let radius = 12;
      radius < Math.max(size.x, size.y) && !candidates.length;
      radius += 8
    ) {
      for (let j = 0; j < 16; j++) {
        const a = (j * Math.PI) / 8;
        check(radius * Math.sin(a), -sz / 2 - radius * Math.cos(a));
      }
    }
    const best = candidates.sort((a, b) => a.dist - b.dist)[0];
    if (!best) {
      // Retain crowded stops in the nearest expandable group on narrow screens.
      const nearest = groups
        .filter((g) => !g.fixed && !g.current)
        .sort((a, b) => xy.distanceTo(a.xy) - xy.distanceTo(b.xy))[0];
      if (busy && nearest) {
        nearest.members.push(...members);
        nearest.cluster = true;
        nearest.named = false;
      }
      continue;
    }
    obstacles.push(best.r);
    groups.push({
      p,
      members,
      xy,
      fixed,
      current,
      cluster,
      named,
      sz,
      ...best,
    });
  }
  for (const {
    p,
    members,
    xy,
    fixed,
    current,
    cluster,
    named,
    sz,
    x,
    y,
  } of groups) {
    const dx = Math.round(x - xy.x),
      dy = Math.round(y - xy.y);
    let label = named;
    if (!label && !cluster) {
      const r = box(x, y + sz / 2 + 14, p.name.length * 12 + 14, 19);
      if (free(r)) {
        obstacles.push(r);
        label = true;
      }
    }
    const color = cluster
      ? "many"
      : fixed
        ? "fixed"
        : "c" + cats.indexOf(p.cat);
    const title = cluster
      ? members.length + "곳 확대 · " + members.map((q) => q.name).join(", ")
      : p.name;
    const content = cluster
      ? "<strong>" + members.length + "</strong>"
      : order && !fixed && selected < 0
        ? "<strong>" + points.indexOf(p) + "</strong>"
        : p.id === 0
          ? '<img src="loaf.svg" alt="">'
          : ico(p.icon, small ? 15 : 18);
    const html =
      '<span class="marker-wrap ' +
      color +
      (current ? " current" : "") +
      '" style="--side:' +
      sz +
      "px;left:" +
      dx +
      "px;top:" +
      dy +
      'px">' +
      '<span class="bubble">' +
      content +
      "</span>" +
      (label ? '<span class="map-name">' + safe(p.name) + "</span>" : "") +
      "</span>";
    if (Math.hypot(dx, dy) > sz / 2 + 3) {
      const end = map.containerPointToLatLng([x, y]);
      const stroke =
        cluster || fixed
          ? "#54504c"
          : ["", "#d75122", "#745bc4", "#118766"][cats.indexOf(p.cat)];
      L.polyline([p.xy, end], {
        color: stroke,
        weight: 1.65,
        opacity: 0.85,
        interactive: false,
      }).addTo(traces);
      L.circleMarker(p.xy, {
        radius: 3,
        color: "#fff",
        weight: 1,
        fillColor: stroke,
        fillOpacity: 1,
        interactive: false,
      }).addTo(traces);
    }
    const marker = L.marker(p.xy, {
      icon: div(html),
      title,
      zIndexOffset: named ? 1000 : 0,
    }).addTo(markers);
    marker.getElement().setAttribute("aria-label", title);
    if (!cluster && !fixed) attachPreview(marker.getElement(), p);
    marker.on("click", () => {
      hidePreview();
      if (cluster) {
        const bounds = L.latLngBounds(members.map((m) => m.xy));
        const zoom = Math.max(
          map.getZoom() + 1.75,
          map.getBoundsZoom(bounds, false, [125, 140]),
        );
        map.setView(bounds.getCenter(), Math.min(19, zoom), { animate: false });
      } else if (fixed) {
        if (order) notice(p.name);
        else chooseStart();
      } else detail(p.id);
    });
  }
  if (order)
    points.slice(1).forEach((p, i) => {
      const line = routes[points[i].id][p.id][1];
      L.polyline(line, { weight: 8, color: "#fff", interactive: false }).addTo(
        traces,
      );
      L.polyline(line, {
        weight: 4,
        color: "#ff5c2a",
        interactive: false,
      }).addTo(traces);
    });
}
let mapPoints = [],
  ordered = false,
  chosen = -1;
function refresh(points, order = false, selected = -1, auto = true) {
  mapPoints = points;
  ordered = order;
  chosen = selected;
  if (auto) fit(points);
  pins(points, order, selected);
}
map.on("moveend resize", () => pins(mapPoints, ordered, chosen));
$("zin").innerHTML = ico("Plus");
$("zin").onclick = () => map.zoomIn(0.75);
$("zout").innerHTML = ico("Minus");
$("zout").onclick = () => map.zoomOut(0.75);
$("recenter").innerHTML = ico("LocateFixed");
$("recenter").onclick = () => fit(mapPoints);
$("about").innerHTML = ico("Info");
$("about").onclick = () =>
  modal(
    "빵다음 이용 안내",
    "<h3>대전에서 많이 검색한 곳</h3><p>2025년 대전 식음료 목적지 검색에서 성심당 본점은 외지인 1위, 현지인 2위였어요. 케익부띠끄 본점은 외지인 9위였어요. 태화장은 2024년 외지인 10위였어요. 내비게이션 검색 순위여서 만족도 점수에는 더하지 않아요.</p>" +
      link(rankReport, "대전연구원 · 티맵 목적지 순위 표 3-36 ↗") +
      "<h3>맞춤 점수는 어떻게 계산하나요?</h3><p>선택한 태그와의 일치도 50점, 출발지에서의 거리 30점, 내 저장과 후기 20점을 더해요. 연령대나 동행을 고르면 취향 50점 중 40점은 활동, 10점은 해당 분류의 추천 활동에 배정해요. 연령대별 추천은 예시이며 실제 이용 통계나 입장 기준과는 별개예요.</p><p>활동 태그가 비어 있으면 활동 배점의 절반, 개인 기록이 없으면 10점을 줘요. 걷는 시간 1분마다 거리 점수가 2점씩 줄어요.</p><h3>지도와 추천 코스</h3><p>입력한 문장을 브라우저에서 한글 글자 조합으로 분석해 관심사를 추정해요. 지도에 담긴 도로를 따라 분당 67m로 계산한 여행 계획용 예상 경로예요. 핀 위치와 실제 출입구에 차이가 있을 수 있어요.</p><p>영업시간, 휴무, 줄 서는 시간과 공사 정보는 반영되지 않아요. 장소별 상세 화면의 링크에서 방문 정보를 살펴보세요.</p><p>장소 자료는 대전관광 등 각 상세 페이지에 표시했어요. 저장과 후기는 이 브라우저에서만 이용할 수 있어요.</p>" +
      link(
        "https://www.openstreetmap.org/copyright",
        "지도 데이터 © OpenStreetMap · ODbL",
      ) +
      " · " +
      link("https://leafletjs.com/", "Leaflet") +
      " · " +
      link("https://lucide.dev", "Lucide"),
  );
function chooseStart() {
  modal(
    "출발지 선택",
    places
      .slice(0, 2)
      .map(
        (p) =>
          '<button class="choice" onclick="changeStart(' +
          p.id +
          ')">' +
          ico(p.icon) +
          p.name +
          (p.id === start ? ico("Check") : "") +
          "</button>",
      )
      .join(""),
  );
}
let listStart = 0;
function changeStart(i) {
  if (parseNeeds($("query").value).origin != null && i !== start) {
    $("query").value = $("query")
      .value.replace(
        /(?:대전역|성심당(?:\s*본점)?)\s*(?:근처|가까운|주변|인근|에서|출발|옆)/g,
        "",
      )
      .trim();
  }
  listStart = i;
  start = i;
  station = i === 0;
  $("modal").close();
  showList();
}
$("origin").onclick = chooseStart;
$("magnify").innerHTML = ico("Search", 20);
$("plan").innerHTML = ico("Sparkles") + " AI 코스 짜기";
$("home").onclick = reset;
$("saved").onclick = () => {
  saved = !saved;
  cat = 0;
  subcat = "";
  $("query").value = "";
  showList();
};
$("query").oninput = () => render();
$("sort").onchange = () => render(false);
function reset() {
  saved = false;
  cat = 0;
  subcat = "";
  picks = [];
  $("query").value = "";
  start = listStart = 0;
  station = true;
  minutes = 100;
  $("sort").selectedIndex = 0;
  showList();
}
function saveButton(p) {
  return (
    '<button aria-pressed="' +
    hearts.has(p.id) +
    '" class="heart" aria-label="' +
    p.name +
    ' 저장" onclick="heart(' +
    p.id +
    ')">' +
    ico("Heart", 20) +
    "</button>"
  );
}
function heart(i) {
  hearts.has(i) ? hearts.delete(i) : hearts.add(i);
  const persisted = save("hearts", [...hearts]);
  if (view === "list") {
    const y = $("list").scrollTop;
    render(false);
    $("list").scrollTop = y;
  } else detail(i, false);
  if (persisted)
    notice(hearts.has(i) ? "저장한 장소에 담았어요" : "저장을 취소했어요");
}
function header() {
  $("saved").innerHTML =
    ico("Heart") + " 저장" + (hearts.size ? " " + hearts.size : "");
  $("saved").classList.toggle("on", saved);
  $("origin").innerHTML =
    ico("MapPin", 17) +
    " 출발 · " +
    places[start].name +
    ico("ChevronDown", 15);
}
function showList() {
  document.body.classList.remove("planning");
  view = "list";
  $("subview").hidden = true;
  $("explore").hidden = false;
  render();
}
let subcat = "";
const subcats = [
  [],
  ["전통시장", "칼국수", "한식", "일식", "중식", "양식", "분식"],
  ["보드게임", "볼링", "방탈출", "오락실", "만화"],
  ["디저트", "커피", "그림", "휴식"],
];
function pickCategory(i) {
  cat = i;
  subcat = "";
  render();
}
function quick(t) {
  subcat = subcat === t ? "" : t;
  render();
}
function inCategory(p) {
  return (
    (!cat ||
      p.cat === cats[cat] ||
      (cat === 2 && p.tags.includes("보드게임"))) &&
    (!subcat || p.tags.includes(subcat))
  );
}
function render(auto = true) {
  const q = compact($("query").value);
  const conditions = q ? structuredSearch(q) : null;
  const origin = conditions?.origin ?? listStart;
  if (start !== origin) {
    start = origin;
    station = start === 0;
  }
  header();
  $("quick").innerHTML = subcats[cat]
    .map(
      (t) =>
        `<button aria-pressed="${subcat === t}" onclick="quick('${t}')">${t}</button>`,
    )
    .join("");
  $("cats").innerHTML = cats
    .map(
      (k, i) =>
        '<button aria-pressed="' +
        (i === cat) +
        '" class="c' +
        i +
        '" onclick="pickCategory(' +
        i +
        ')">' +
        (i ? ico(["", "Utensils", "Camera", "Coffee"][i], 16) : "") +
        k +
        "</button>",
    )
    .join("");
  $("tags").innerHTML =
    ico("SlidersHorizontal", 15) +
    " 태그" +
    (picks.length ? " " + picks.length : "");
  $("tags").classList.toggle("on", !!picks.length);
  const help = facilityKind(q);
  if (conditions?.duration != null) {
    conditions.toStation ||= conditions.origin != null ? start === 0 : station;
    conditions.duration = Math.min(conditions.duration, maxMinutes);
  }
  visible = help
    ? []
    : stops.filter(
        (p) =>
          (!saved || hearts.has(p.id)) &&
          inCategory(p) &&
          (conditions
            ? eligible(p, conditions, start, true)
            : [
                p.name,
                p.cat,
                p.address,
                p.desc,
                ...p.tags,
                p.tags.includes("보드게임") ? "보드게임카페" : "",
                p.tags.includes("볼링") ? "볼링장" : "",
              ]
                .join("")
                .replaceAll(" ", "")
                .toLowerCase()
                .includes(q)),
      );
  const sort = $("sort").selectedIndex;
  visible.sort((a, b) =>
    sort === 1 || (sort === 0 && conditions?.origin != null)
      ? routes[start][a.id][0] - routes[start][b.id][0]
      : sort === 2
        ? a.dwell - b.dwell
        : (!q && !picks.length && start === 0
            ? Number(a.name.startsWith("성심당")) -
              Number(b.name.startsWith("성심당"))
            : 0) || score(b).total - score(a).total,
  );
  $("count").innerHTML =
    (saved ? "저장한 장소" : "주변 장소") + " <em>" + visible.length + "</em>";
  $("list").innerHTML =
    visible
      .map(
        (p) =>
          '<article class="c' +
          cats.indexOf(p.cat) +
          '"><button class="row" onclick="detail(' +
          p.id +
          ')">' +
          art(p) +
          '<span class="text"><small>' +
          p.cat +
          " <span>· 도보 " +
          walk(start, p.id) +
          "분</span>" +
          (picks.length ? " · 맞춤 " + score(p).total + "점" : "") +
          "</small><strong>" +
          p.name +
          '</strong><span class="line">' +
          safe(p.desc) +
          "</span>" +
          (priceText(p)
            ? '<span class="price">' + priceText(p) + "</span>"
            : "") +
          '<span class="chips">' +
          (badgeText(p)
            ? '<span class="seal">' + badgeText(p) + "</span>"
            : "") +
          p.tags
            .slice(0, 2)
            .map((t) => "<span>#" + t + "</span>")
            .join("") +
          "</span></span></button>" +
          saveButton(p) +
          "</article>",
      )
      .join("") ||
    '<div class="empty">' +
      ico("Search", 28) +
      "<h3>" +
      (saved ? "조건에 맞는 저장 장소가 없어요" : "검색 결과가 없어요") +
      '</h3><button class="soft" onclick="reset()">전체 장소 보기</button></div>';
  if (!help && !visible.length && conditions?.duration != null) {
    const available = stops.filter(
      (p) =>
        (!saved || hearts.has(p.id)) &&
        inCategory(p) &&
        eligible(p, { ...conditions, duration: null }, start, true),
    );
    const fastest = fastestVisit(available, start, conditions.toStation);
    if (fastest) {
      const { place, total } = fastest;
      $("list").innerHTML =
        '<div class="empty"><h3>' +
        conditions.duration +
        "분 안에 다녀올 수 있는 곳이 없어요</h3>" +
        safe(place.name) +
        " 기준 총 " +
        total +
        "분<br>" +
        safe(timeDetail(place, start, conditions.toStation)) +
        '<br><button class="soft" onclick="$(\'plan\').click()">코스 조건 바꾸기</button></div>';
    }
  }
  if (help) {
    $("count").textContent = "편의 정보";
    $("list").innerHTML = facilityHTML(help);
  }
  $("list").scrollTop = 0;
  refresh([places[start], places[1 - start], ...visible], false, -1, false);
  if (auto) {
    fit((q || subcat) && visible.length ? visible : mapPoints);
    pins(mapPoints, ordered, chosen);
  }
}
const tagLabel = (t) => (t === "외지인인기" ? "외지인 인기" : t);
const groupOf = (t) => tagGroups.findIndex((g) => g[2].includes(t));
function tagButtons(target, group) {
  const selected = target === "picks" ? picks : planTags;
  if (group == null)
    group = selected.length
      ? groupOf(selected.at(-1))
      : ([1, 0, 1, 2][cat] ?? 1);
  if (group < 0) group = 1;
  const [title, , items] = tagGroups[group];
  const current = items.find((t) => selected.includes(t));
  const nav = tagGroups
    .map(([name, icon, tags], index) => {
      const count = tags.filter((t) => selected.includes(t)).length;
      return `<button type="button" class="group-tab" data-group="${index}" aria-pressed="${group === index}" onclick="switchTags(this,'${target}',${index})">${ico(icon, 15)}${name}${count ? "<b>" + count + "</b>" : ""}</button>`;
    })
    .join("");
  const chips = items
    .map(
      (t, i) =>
        `<button type="button" class="subtag" data-tag="${i}" aria-pressed="${selected.includes(t)}" onclick="toggleTag(this,'${target}',${group},${i})">${t === title ? t + " 전체" : tagLabel(t)}</button>`,
    )
    .join("");
  const chosen = selected.filter((t) => !items.includes(t));
  const summary = chosen.length
    ? '<div class="chosen-tags"><small>다른 분류에서 선택</small>' +
      chosen
        .map(
          (t) =>
            `<button type="button" aria-label="${tagLabel(t)} 선택 해제" onclick="removeChoice(this,'${target}',${group},${selected.indexOf(t)})">${tagLabel(t)}${ico("X", 12)}</button>`,
        )
        .join("") +
      "</div>"
    : "";
  const hint = profileThemes[items[0]]
    ? current
      ? profileThemes[current].join(" · ") + " 관련 장소를 우선 추천해요."
      : "하나를 고르면 추천에 반영할 활동을 보여드려요."
    : "";
  return `<div class="tag-box"><div class="group-tabs" role="group" aria-label="태그 대분류">${nav}</div><div class="subtags" role="group" aria-label="${title} 세부 태그">${chips}</div>${hint ? '<div class="tag-hint" role="status">' + hint + "</div>" : ""}${summary}</div>`;
}
function switchTags(b, target, group, focus) {
  const host = b.closest(".options");
  host.innerHTML = tagButtons(target, group);
  host
    .querySelector(focus || '[data-group="' + group + '"]')
    .focus({ preventScroll: true });
  if (target === "plan") showPriority();
}
function removeChoice(b, target, group, index) {
  const arr = target === "picks" ? picks : planTags;
  arr.splice(index, 1);
  switchTags(b, target, group);
}
function toggleTag(b, target, group, index) {
  const arr = target === "picks" ? picks : planTags;
  const items = tagGroups[group][2],
    t = items[index];
  if (arr.includes(t)) arr.splice(arr.indexOf(t), 1);
  else {
    if (profileThemes[t]) {
      const old = arr.findIndex((v) => items.includes(v));
      if (old !== -1) arr.splice(old, 1);
    }
    arr.push(t);
  }
  switchTags(b, target, group, '[data-tag="' + index + '"]');
}
$("tags").onclick = () => {
  const before = picks.slice();
  modal(
    "어떤 곳을 좋아하세요?",
    '<p>분류를 고른 뒤 원하는 태그를 눌러 주세요.</p><div class="options">' +
      tagButtons("picks") +
      "</div><div class=\"actions\"><button class=\"soft\" onclick=\"picks=[];$('modal').close('ok');render()\">초기화</button><button class=\"primary grow\" onclick=\"$('modal').close('ok');$('sort').selectedIndex=0;render()\">추천 받기</button></div>",
  );
  $("modal").returnValue = "";
  $("modal").addEventListener(
    "close",
    () => {
      if ($("modal").returnValue !== "ok") picks = before;
    },
    { once: true },
  );
};

function hidePreview() {
  $("preview")?.remove();
}
function attachPreview(node, p) {
  node.removeAttribute("title");
  const pin = node.querySelector(".marker-wrap");
  function preview() {
    if (!node.isConnected) return;
    hidePreview();
    const el = document.createElement("div");
    el.id = "preview";
    el.setAttribute("role", "tooltip");
    el.className = "c" + cats.indexOf(p.cat);
    el.innerHTML =
      art(p) +
      "<div><small>" +
      p.tags.slice(0, 3).join(" · ") +
      "</small><strong>" +
      p.name +
      "</strong>" +
      p.desc +
      '<div class="price">도보 ' +
      walk(start, p.id) +
      "분 · " +
      (priceText(p) || "체류 " + p.dwell + "분") +
      "</div></div>";
    $("stage").append(el);
    const r = pin.querySelector(".bubble").getBoundingClientRect(),
      s = $("stage").getBoundingClientRect();
    el.style.left =
      Math.max(
        6,
        Math.min(
          s.width - el.offsetWidth - 6,
          r.left + r.width / 2 - s.left - el.offsetWidth / 2,
        ),
      ) + "px";
    el.style.top =
      (r.top - s.top > el.offsetHeight + 16
        ? r.top - s.top - el.offsetHeight - 10
        : Math.min(s.height - el.offsetHeight - 6, r.bottom - s.top + 18)) +
      "px";
  }
  pin.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "touch") preview();
  });
  pin.addEventListener("pointerleave", hidePreview);
  node.addEventListener("focus", (e) => {
    if (node.matches(":focus-visible")) preview();
  });
  node.addEventListener("blur", hidePreview);
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") hidePreview();
});
map.on("movestart", hidePreview);
