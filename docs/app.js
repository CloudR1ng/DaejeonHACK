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
  } catch {
    notice("이 브라우저에서는 임시로만 저장돼요.");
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
  markers.clearLayers();
  traces.clearLayers();
  let groups = [];
  for (const p of points) {
    let c = map.latLngToLayerPoint(p.xy);
    let group = groups.find(
      (g) => !order && p.id > 1 && c.distanceTo(g.c) < 39,
    );
    if (group) {
      group.ids.push(p.id);
      continue;
    }
    groups.push({ p, c, ids: [p.id] });
  }
  const areas = [];
  for (const { p, c, ids } of groups) {
    const fixed = p.id < 2,
      current = selected === p.id;
    const w = p.name.length * 12 + 24;
    const screenX = map.layerPointToContainerPoint(c).x;
    const canLabel =
      fixed ||
      current ||
      (screenX >= w / 2 && screenX <= map.getSize().x - w / 2 && !groups.some(
        (g) =>
          g.p !== p &&
          Math.abs(g.c.x - c.x) < w / 2 + 20 &&
          Math.abs(g.c.y - c.y - 17) < 30,
      ) &&
        !areas.some(
          ([x, y, b]) =>
            Math.abs(x - c.x) < (b + w) / 2 && Math.abs(y - c.y) < 25,
        ));
    if (canLabel) areas.push([c.x, c.y, w]);
    const html =
      '<span aria-hidden="true" class="pin c' +
      cats.indexOf(p.cat) +
      (fixed ? " fixed" : "") +
      (current ? " current" : "") +
      '">' +
      (order && !fixed && selected < 0
        ? "<strong>" + points.indexOf(p) + "</strong>"
        : p.id === 0
          ? '<img src="loaf.svg" alt="">'
          : ico(p.icon, 18)) +
      (ids.length > 1 ? "<b>" + ids.length + "</b>" : "") +
      "</span>" +
      (canLabel
        ? '<span class="caption ' +
          (fixed ? "mainCap" : "") +
          '">' +
          p.name +
          "</span>"
        : "");
    const marker = L.marker(p.xy, {
      icon: div(html),
      title: p.name,
      zIndexOffset: fixed || current ? 1000 : 0,
    }).addTo(markers);
    marker
      .getElement()
      .setAttribute(
        "aria-label",
        p.name + (ids.length > 1 ? " 외 " + (ids.length - 1) + "곳" : ""),
      );
    marker.on("click", () => {
      if (fixed && ids.length === 1) {
        if (order) notice(p.name);
        else chooseStart();
        return;
      }
      if (fixed) {
        modal(
          p.name + " 주변",
          '<button class="choice" onclick="chooseStart()">출발지 선택 ' +
            ico("MapPin") +
            "</button>" +
            ids
              .slice(1)
              .map(
                (i) =>
                  '<button class="choice" onclick="$(\'modal\').close();detail(' +
                  i +
                  ')">' +
                  places[i].name +
                  ico("ChevronRight") +
                  "</button>",
              )
              .join(""),
        );
        return;
      }
      if (ids.length > 1) {
        modal(
          "가까이 있는 장소",
          ids
            .map(
              (i) =>
                '<button class="choice" onclick="$(\'modal\').close();detail(' +
                i +
                ')">' +
                places[i].name +
                ico("ChevronRight") +
                "</button>",
            )
            .join(""),
        );
        return;
      }
      detail(p.id);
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
map.on("zoomend", () => pins(mapPoints, ordered, chosen));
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
    "<h3>맞춤 점수는 어떻게 계산하나요?</h3><p>선택한 태그와의 일치도 50점, 출발지에서의 거리 30점, 내 저장과 후기 20점을 더해요. 장소의 품질을 평가하는 별점과는 달라요.</p><p>태그를 고르기 전에는 기본 25점, 개인 기록이 없으면 10점을 줘요. 걷는 시간 1분마다 거리 점수가 2점씩 줄어요.</p><h3>지도와 추천 코스</h3><p>입력한 문장을 브라우저에서 한글 글자 조합으로 분석해 관심사를 추정해요. 지도에 담긴 도로를 따라 분당 67m로 계산한 여행 계획용 예상 경로예요. 핀 위치와 실제 출입구에 차이가 있을 수 있어요.</p><p>영업시간, 휴무, 줄 서는 시간과 공사 정보는 반영되지 않아요. 장소별 상세 화면의 링크에서 방문 정보를 살펴보세요.</p><p>장소 자료는 대전관광 등 각 상세 페이지에 표시했어요. 저장과 후기는 이 브라우저에서만 이용할 수 있어요.</p>" +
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
function changeStart(i) {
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
  $("query").value = "";
  showList();
};
$("query").oninput = () => render();
$("sort").onchange = () => render(false);
function reset() {
  saved = false;
  cat = 0;
  picks = [];
  $("query").value = "";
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
  save("hearts", [...hearts]);
  if (view === "list") {
    const y = $("list").scrollTop;
    render(false);
    $("list").scrollTop = y;
  } else detail(i, false);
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
  view = "list";
  $("subview").hidden = true;
  $("explore").hidden = false;
  render();
}
function render(auto = true) {
  header();
  $("cats").innerHTML = cats
    .map(
      (k, i) =>
        '<button aria-pressed="' +
        (i === cat) +
        '" class="c' +
        i +
        '" onclick="cat=' +
        i +
        ';render()">' +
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
  const q = $("query").value.replace(/[ #]/g, "");
  visible = stops.filter(
    (p) =>
      (!saved || hearts.has(p.id)) &&
      (!cat || p.cat === cats[cat]) &&
      [p.name, p.cat, p.address, p.desc, ...p.tags]
        .join("")
        .replaceAll(" ", "")
        .includes(q),
  );
  const sort = $("sort").selectedIndex;
  visible.sort((a, b) =>
    sort === 1
      ? routes[start][a.id][0] - routes[start][b.id][0]
      : sort === 2
        ? a.dwell - b.dwell
        : score(b).total - score(a).total,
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
          p.desc +
          '</span><span class="chips">' +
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
  $("list").scrollTop = 0;
  refresh([places[start], places[1 - start], ...visible], false, -1, auto);
}
function tagButtons(target) {
  const arr = target === "picks" ? picks : planTags;
  return Object.keys(examples)
    .map(
      (t) =>
        '<button aria-pressed="' +
        arr.includes(t) +
        '" onclick="toggleTag(this,' +
        target +
        ",'" +
        t +
        "')\">" +
        t +
        "</button>",
    )
    .join("");
}
function toggleTag(b, arr, t) {
  if (arr.includes(t)) arr.splice(arr.indexOf(t), 1);
  else arr.push(t);
  b.setAttribute("aria-pressed", arr.includes(t));
}
$("tags").onclick = () => {
  const before = picks.slice();
  modal(
    "어떤 곳을 좋아하세요?",
    '<p>고른 태그와 잘 맞는 장소를 먼저 보여드려요.</p><div class="options">' +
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
