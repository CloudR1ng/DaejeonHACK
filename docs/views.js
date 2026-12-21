function show(html) {
  $("explore").hidden = true;
  $("subview").hidden = false;
  $("subview").innerHTML = html;
  $("subview").scrollTop = 0;
}
const back = (label = "장소 목록", action = "showList()") =>
  '<button class="back" onclick="' +
  action +
  '">' +
  ico("ChevronLeft", 17) +
  label +
  "</button>";
let detailTags = [];
function detail(id, auto = true, context = null) {
  if (context) detailTags = [...context];
  else if (view !== "detail" || auto) {
    const fromPlan = ["result", "planner"].includes(
      view === "detail" ? active : view,
    );
    detailTags = fromPlan
      ? [...planTags]
      : [
          ...new Set([
            ...picks,
            ...(subcat ? [subcat] : []),
            ...(structuredSearch($("query").value)?.tags || []),
          ]),
        ];
  }
  document.body.classList.remove("planning");
  if (view !== "detail") active = view;
  view = "detail";
  header();
  const p = places[id],
    s = score(p, detailTags),
    r = reviews[id],
    src = Array.isArray(p.src) ? p.src : source[p.src];
  const tags = p.tags.map((t) => "<span>#" + t + "</span>").join("");
  show(
    (active === "result" ? back("내 코스", "result(true)") : back()) +
      '<div class="detail c' +
      cats.indexOf(p.cat) +
      '">' +
      art(p) +
      '<div class="spread"><h2>' +
      p.name +
      "</h2>" +
      saveButton(p) +
      '</div><p class="intro">' +
      safe(p.desc) +
      '</p><div class="chips">' +
      tags +
      '</div><div class="meta">' +
      ico("MapPin", 16) +
      p.address +
      '</div><div class="meta">' +
      ico("Footprints", 16) +
      "도보 약 " +
      walk(start, id) +
      "분 · 예상 체류 " +
      p.dwell +
      "분</div>" +
      '<div class="transit-origin">' +
      safe(places[start].name) +
      "에서 출발</div>" +
      transitButton(places[start], p) +
      facts(p) +
      '<div class="sources">' +
      mapLink(p) +
      " " +
      link(src[1], src[0] + " ↗") +
      "</div>" +
      (approved[id]
        ? "<small>관리자 반영 · " +
          approved[id].date +
          " · " +
          link(repoURL + "/issues/" + approved[id].issue, "제안 보기 ↗") +
          "</small>"
        : "") +
      '<button class="soft full" onclick="suggest(' +
      id +
      ')">' +
      ico("Camera", 16) +
      " 정보 수정 제안하기</button></div>" +
      '<div class="scores"><div class="spread"><b>내 조건과 맞는 정도</b><strong>' +
      s.total +
      " / 100</strong></div>" +
      [
        ["취향", s.fit, 50],
        ["거리", s.near, 30],
        ["내 기록", s.personal, 20],
      ]
        .map(
          ([k, n, d]) =>
            '<div class="meter">' +
            k +
            '<progress value="' +
            n +
            '" max="' +
            d +
            '"></progress>' +
            n +
            " / " +
            d +
            "</div>",
        )
        .join("") +
      "<p>" +
      (detailTags.length
        ? "일치 태그 · " +
          ([...s.matched, ...s.relevant].join(", ") || "없음") +
          (profiles(detailTags).length
            ? "<br>활동 40점과 연령대·동행 10점으로 계산해요."
            : "")
        : "취향 태그 선택 전에는 기본 25점이에요.") +
      "</p><button onclick=\"$('about').click()\">추천 기준 보기 " +
      ico("CircleHelp", 14) +
      "</button></div>" +
      '<div class="spread"><h3>내 방문 후기</h3><button class="soft" onclick="review(' +
      id +
      ')">' +
      (r ? "수정" : "후기 쓰기") +
      "</button></div>" +
      (r
        ? '<p class="note">' + "★".repeat(r.stars) + " " + safe(r.note) + "</p>"
        : "<p>이 브라우저에만 저장하고 추천에 반영해요.</p>") +
      (r?.photo
        ? '<img class="review-pic" alt="내 후기 사진" src="' +
          safe(r.photo) +
          '"><button class="soft full" onclick="suggest(' +
          id +
          ',true)">내 사진을 대표 이미지로 제안하기</button>'
        : "") +
      '<button class="primary full" onclick="includeStop(' +
      id +
      ')">' +
      ico("Sparkles") +
      " 이곳 포함해 코스 짜기</button>",
  );
  refresh([places[start], p], true, id, auto);
}
function review(id) {
  const r = reviews[id] || { stars: 4, note: "" };
  modal(
    "내 방문 후기",
    "<p>" +
      places[id].name +
      ' · 이 기기에만 저장돼요.</p><form id="rating"><label>만족도<select id="stars">' +
      [5, 4, 3, 2, 1]
        .map(
          (i) =>
            '<option value="' +
            i +
            '" ' +
            (r.stars === i ? "selected" : "") +
            ">" +
            i +
            "점</option>",
        )
        .join("") +
      '</select></label><textarea id="note" maxlength="240" placeholder="다음에 기억하고 싶은 점">' +
      safe(r.note) +
      "</textarea>" +
      pictureInput("후기 사진 1장") +
      '<small>저장한 뒤 대표 이미지로 따로 제안할 수 있어요.</small><div class="actions">' +
      (reviews[id]
        ? '<button type="button" class="soft" onclick="saveReview(' +
          id +
          ',null)">삭제</button>'
        : "") +
      '<button class="primary grow">저장</button></div></form>',
  );
  const picture = bindPicture(r.photo);
  $("rating").onsubmit = (e) => {
    e.preventDefault();
    saveReview(id, {
      stars: +$("stars").value,
      note: $("note").value,
      photo: picture(),
    });
  };
}
function saveReview(id, r) {
  const updated = { ...reviews };
  if (r) updated[id] = r;
  else delete updated[id];
  if (!save("reviews", updated)) {
    const msg = $("pic-message");
    msg.textContent =
      "저장 공간이 부족하거나 브라우저 저장이 차단됐어요. 사진을 빼거나 브라우저의 저장 설정을 변경해 주세요.";
    msg.scrollIntoView({ block: "nearest" });
    return;
  }
  reviews = updated;
  $("modal").close();
  detail(id, false);
}
let must = null,
  inherited = null,
  priority = "";
function showPriority() {
  const interests = activities(planTags);
  if (!interests.includes(priority)) priority = "";
  const box = $("priority-box");
  box.hidden = interests.length < 2;
  box.innerHTML =
    '꼭 넣을 활동<select id="priority"><option value="">최대한 골고루</option>' +
    interests
      .map(
        (t) =>
          "<option " +
          (priority === t ? "selected" : "") +
          ">" +
          t +
          "</option>",
      )
      .join("") +
    "</select>";
  $("priority").onchange = (e) => (priority = e.target.value);
}
const maxMinutes = 240;
let planStart = 0,
  planStation = true;
function preparePlan(text, pinned = null, filters = null, tags = []) {
  const c = parseNeeds(text);
  planStart = filters?.query && c.origin != null ? listStart : start;
  planStation = planStart === start ? station : planStart === 0;
  inherited = filters;
  priority = "";
  must = pinned;
  excluded.clear();
  request = text;
  only = false;
  planTags = [...new Set([...tags, ...c.tags])].filter(
    (t) => !c.avoid.includes(t),
  );
  if (c.origin != null) {
    start = c.origin;
    station = start === 0;
    header();
  }
  if (c.toStation) station = true;
  if (c.duration != null) minutes = Math.min(c.duration, maxMinutes);
}
function includeStop(id) {
  preparePlan("", id, null, detailTags);
  planner();
}
function listFilter(q) {
  const conditions = q ? structuredSearch(q) : null;
  // The time slider and saved-only checkbox can change after opening the planner.
  const pool = conditions
    ? stops.filter(
        (p) =>
          inCategory(p) &&
          eligible(p, { ...conditions, duration: null }, start, true),
      )
    : q
      ? visible
      : stops.filter(inCategory);
  return cat || q
    ? {
        query: q,
        label: [cats[cat], subcat, q].filter(Boolean).join(" · "),
        ids: new Set(pool.map((p) => p.id)),
      }
    : null;
}
$("plan").onclick = () => {
  if (view === "planner") {
    $("wish").focus();
    return;
  }
  if (view === "result" || view === "direct") {
    planner();
    return;
  }
  const q = $("query").value.trim();
  if (facilityKind(q)) {
    preparePlan(q);
    return result();
  }
  const filters = listFilter(q);
  preparePlan(q, null, filters, [...picks, ...(subcat ? [subcat] : [])]);
  only = saved;
  planner();
};
function syncRequestTime() {
  const c = parseNeeds(request);
  if (c.duration == null || c.duration === minutes) return;
  const items = Array.from(
    request.matchAll(
      /(?:(?:\d+|한|두|세|네)\s*시간\s*(?:반)?\s*)?\d+\s*분|(?:\d+|한|두|세|네)\s*시간(?:\s*반)?/g,
    ),
  );
  for (const m of items.reverse()) {
    const changed =
      request.slice(0, m.index) +
      minutes +
      "분" +
      request.slice(m.index + m[0].length);
    const updated = parseNeeds(changed);
    if (updated.duration === minutes && updated.foot === c.foot) {
      request = changed;
      return;
    }
  }
}
function refreshPlanControls(c) {
  $("plan-start").textContent = places[start].name;
  $("end").checked = station;
  $("needs").textContent =
    describeNeeds({ ...c, tags: [], duration: null }) +
    (c.duration > maxMinutes ? " · 최대 4시간까지 계산해요." : "");
  const time = $("time");
  time.min = Math.min(30, minutes);
  time.value = minutes;
  $("mins").textContent = minutes + "분";
  $("min-label").textContent = time.min + "분";
}
function planner() {
  view = "planner";
  document.body.classList.add("planning");
  show(
    back() +
      '<h2>어떤 하루를 보낼까요?</h2><p><span id="plan-start"></span>에서 걸어서 갈 수 있는 코스를 찾아요.</p>' +
      (inherited
        ? '<button class="soft full" id="drop-filter">' +
          safe(inherited.label) +
          " · 검색 결과 " +
          inherited.ids.size +
          "곳에서 선택 " +
          ico("X", 15) +
          "</button>"
        : "") +
      (must !== null
        ? '<button class="soft" onclick="must=null;this.remove()">' +
          places[must].name +
          " 필수 방문 " +
          ico("X", 15) +
          "</button>"
        : "") +
      '<h3>하고 싶은 일</h3><textarea id="wish" maxlength="200" placeholder="시장 간식 먹고 사진도 찍고 싶어">' +
      safe(request) +
      '</textarea><p class="faint" id="needs"></p><div id="intent" class="options">' +
      tagButtons("plan") +
      '</div><label id="priority-box"></label>' +
      '<h3>남은 시간 <em id="mins">' +
      minutes +
      '분</em></h3><input id="time" type="range" aria-label="남은 시간" min="30" max="240" step="1" value="' +
      minutes +
      '"><div class="spread faint"><span id="min-label">30분</span><span>4시간</span></div>' +
      '<label class="tick"><input type="checkbox" id="end" ' +
      (station ? "checked" : "") +
      ">대전역 도착 후 10분 여유 두기</label>" +
      (must === null
        ? '<label class="tick"><input type="checkbox" id="only" ' +
          (only ? "checked" : "") +
          ">저장한 장소에서만 고르기 (" +
          hearts.size +
          ")</label>"
        : "") +
      '<p>영업 여부와 대기 시간은 반영 전이에요. 예산을 넣으면 가격 근거가 있는 1인 메뉴만 추천해요.</p><div class="plan-actions"><button class="soft" id="go-station">대전역 직행</button><button id="generate" class="primary">' +
      ico("Sparkles") +
      " 맞춤 코스 만들기</button></div>",
  );
  showPriority();
  if ($("drop-filter"))
    $("drop-filter").onclick = () => {
      preparePlan("");
      planner();
    };
  refreshPlanControls(parseNeeds(request));
  $("wish").oninput = (e) => {
    const before = parseNeeds(request);
    const prev = before.tags;
    const manualTags = planTags.filter((t) => !prev.includes(t));
    request = e.target.value;
    if (inherited?.query && inherited.query !== request.trim()) {
      inherited = listFilter("");
      if (inherited)
        $("drop-filter").firstChild.textContent =
          inherited.label +
          " · 검색 결과 " +
          inherited.ids.size +
          "곳에서 선택 ";
      else $("drop-filter").remove();
    }
    const c = parseNeeds(request);
    planTags = [...new Set([...manualTags, ...c.tags])].filter(
      (t) => !c.avoid.includes(t),
    );
    showPriority();
    if (before.origin !== c.origin || before.toStation !== c.toStation) {
      start = c.origin ?? planStart;
      station = c.toStation || (c.origin != null ? start === 0 : planStation);
      header();
    }
    if (c.duration != null && c.duration !== before.duration)
      minutes = Math.min(c.duration, maxMinutes);
    refreshPlanControls(c);
    $("intent").innerHTML = tagButtons("plan");
  };
  $("time").oninput = (e) => {
    minutes = +e.target.value;
    $("mins").textContent = minutes + "분";
    syncRequestTime();
    $("wish").value = request;
  };
  $("end").onchange = (e) => (planStation = station = e.target.checked);
  if ($("only")) $("only").onchange = (e) => (only = e.target.checked);
  $("generate").onclick = () => {
    excluded.clear();
    result();
  };
  $("go-station").onclick = directTrip;
  if (window.innerWidth > 780) refresh(places);
}
function directTrip() {
  document.body.classList.remove("planning");
  view = "direct";
  const travel = walk(start, 1),
    left = minutes - travel;
  show(
    back("조건 바꾸기", "planner()") +
      "<h2>대전역으로 바로 가기</h2><p>" +
      (start === 1
        ? "이미 출발지가 대전역이에요."
        : places[start].name +
          "에서 약 " +
          routes[start][1][0] +
          "m · 도보 " +
          travel +
          "분") +
      "</p><h3>" +
      (left < 0
        ? "예상 이동 시간이 " + -left + "분 더 길어요."
        : "도착 후 예상 여유 " + left + "분") +
      "</h3><p>" +
      (left < 10
        ? "역 도착 후 여유가 10분 미만이에요."
        : "열차를 타기 전에 여유가 있어요.") +
      "</p>" +
      transitButton(places[start], places[1]) +
      mapLink(places[1]) +
      '<button class="soft full" onclick="showList()">지도로 돌아가기</button>',
  );
  refresh(start === 1 ? [places[1]] : [places[start], places[1]], true);
}
function requestedStops(names = parseNeeds(request).names) {
  return [...new Set([...names, ...(must === null ? [] : [must])])];
}
let courseState = null;
function result(resume = false) {
  if (resume && courseState) {
    start = courseState.start;
    station = courseState.station;
    header();
  }
  document.body.classList.remove("planning");
  view = "result";
  if (!resume) {
    syncRequestTime();
    const help = facilityKind(request);
    if (help) {
      view = "facilities";
      show(back("조건 바꾸기", "planner()") + facilityHTML(help));
      refresh([places[0], places[1]]);
      return;
    }
    const c = { ...parseNeeds(request), tags: planTags };
    if (c.origin != null) {
      start = c.origin;
      header();
    }
    if (c.direct) return directTrip();
    const required = requestedStops(c.names);
    excluded = new Set(
      stops
        .filter(
          (p) =>
            (inherited && !inherited.ids.has(p.id)) ||
            !eligible(p, c, start) ||
            (!required.includes(p.id) && !courseMatch(p, planTags)),
        )
        .map((p) => p.id),
    );
    lastPlan = optimize(
      minutes,
      planTags,
      station,
      only,
      excluded,
      required,
      priority,
      c.budget,
    );
    if (
      !lastPlan &&
      station &&
      minutes <= walk(start, 1) + 20 &&
      !required.length &&
      c.budget == null &&
      !c.others.length &&
      !activities(planTags).length &&
      !only
    )
      return directTrip();
    courseState = { start, station };
    beginDiscovery(lastPlan);
  }
  const top = back("조건 바꾸기", "planner()");
  if (!lastPlan) {
    const requested = requestedStops();
    const single = requested.length === 1 ? places[requested[0]] : null;
    const fastest =
      requested.length <= 1 &&
      (activities(planTags).length || single || inherited || only)
        ? fastestVisit(
            stops.filter(
              (p) =>
                !excluded.has(p.id) &&
                (!single || p === single) &&
                (!only || hearts.has(p.id)) &&
                (!priority || matches(p, priority)),
            ),
            start,
            station,
          )
        : null;
    const longer =
      !fastest &&
      minutes < maxMinutes &&
      (requested.length || activities(planTags).length || only || inherited)
        ? optimize(
            maxMinutes,
            planTags,
            station,
            only,
            excluded,
            requested,
            priority,
            parseNeeds(request).budget,
          )
        : null;
    const needed = fastest
      ? fastest.total <= maxMinutes
        ? fastest.total
        : 0
      : longer
        ? longer.elapsed + (station ? 10 : 0)
        : 0;
    show(
      top +
        "<h2>조건에 맞는 코스가 없어요</h2><p>" +
        safe(
          describeNeeds({
            ...parseNeeds(request),
            tags: planTags,
            duration: minutes,
          }),
        ) +
        "</p><p>" +
        (fastest
          ? safe(fastest.place.name) +
            " 기준 총 " +
            fastest.total +
            "분 · " +
            (fastest.total - minutes) +
            "분 부족<br>" +
            safe(timeDetail(fastest.place, start, station))
          : "남은 시간을 늘리거나 태그와 저장 조건을 바꿔 보세요." +
            (station ? " 대전역까지 걷는 시간과 여유 10분도 포함돼요." : "")) +
        "</p>" +
        (needed
          ? '<button class="soft full" id="extend-time" onclick="minutes=' +
            needed +
            ';result()">' +
            needed +
            "분으로 늘려 코스 보기</button>"
          : "") +
        (single && !excluded.has(single.id)
          ? '<div class="transit-origin">' +
            safe(places[start].name) +
            " → " +
            safe(single.name) +
            "</div>" +
            transitButton(places[start], single)
          : "") +
        '<button class="primary full" onclick="planner()">다시 설정하기</button><button class="soft full" onclick="directTrip()">대전역으로 바로 가기</button>',
    );
    refresh(places);
    return;
  }
  const { path, elapsed, walking } = showingSwap
    ? discovery.alternative
    : lastPlan;
  const points = [places[start], ...path, ...(station ? [places[1]] : [])];
  let sum = 0;
  const rows = points
    .map((p, i) => {
      const step = i ? walk(points[i - 1].id, p.id) : 0;
      sum += step;
      const t = sum;
      sum += p.dwell;
      const match = planTags.filter((t) => matches(p, t));
      return (
        (i ? courseLeg(points[i - 1], p, step) : "") +
        '<div class="step"' +
        (p.id > 1 ? ' data-stop="' + p.id + '"' : "") +
        "><span>" +
        (p.id > 1 ? i : ico(p.icon, 17)) +
        '</span><div class="grow"><strong>' +
        p.name +
        "</strong>" +
        (p.id > 1 ? '<div class="stop-intro">' + safe(p.desc) + "</div>" : "") +
        '<div class="faint">' +
        (i ? t + "분 후 도착" : "출발") +
        (p.dwell ? " · " + p.dwell + "분 머물기" : "") +
        "</div>" +
        (priceText(p) ? '<div class="price">' + priceText(p) + "</div>" : "") +
        (badgeText(p) ? '<span class="seal">' + badgeText(p) + "</span>" : "") +
        catchLink(p) +
        (match.length ? "<em>" + match.join(" · ") + "</em>" : "") +
        "</div>" +
        (p.id > 1
          ? '<button aria-label="' +
            p.name +
            ' 상세" onclick="detail(' +
            p.id +
            ')">' +
            ico("ChevronRight") +
            "</button>"
          : "") +
        "</div>"
      );
    })
    .join("");
  const cap = parseNeeds(request).budget;
  const missing = activities(planTags).filter(
    (t) => !path.some((p) => matches(p, t)),
  );
  const longer =
    missing.length && minutes < 240
      ? optimize(
          240,
          planTags,
          station,
          only,
          excluded,
          requestedStops(),
          priority,
          cap,
        )
      : null;
  const more =
    longer &&
    activities(planTags).every((t) => longer.path.some((p) => matches(p, t)))
      ? Math.ceil((longer.elapsed + (station ? 10 : 0)) / 5) * 5
      : 0;
  show(
    top +
      "<h2>총 " +
      (elapsed + (station ? 10 : 0)) +
      "분 · " +
      path.length +
      "곳 둘러보기</h2><p>도보 " +
      walking +
      "분 · 체류 " +
      (elapsed - walking) +
      "분" +
      (station ? " · 역 도착 여유 10분" : "") +
      (minutes > elapsed + (station ? 10 : 0)
        ? "<br>일정 외 남는 시간 " +
          (minutes - elapsed - (station ? 10 : 0)) +
          "분"
        : "") +
      '</p><p class="route-info">일정은 도보 기준이에요. 구간별 대중교통 시간과 환승은 카카오맵에서 볼 수 있어요.</p>' +
      (cap != null
        ? "<p>1인 예시 메뉴 합계 " +
          money(path.reduce((n, p) => n + menus[p.name][1], 0)) +
          " · 예산 " +
          money(cap) +
          "</p>"
        : "") +
      (more
        ? '<button class="soft full" onclick="minutes=' +
          more +
          ';result()">' +
          more +
          "분으로 늘려 모두 담기</button>"
        : "") +
      (missing.length
        ? "<p>이번 코스에서 빠진 태그 · " + missing.join(", ") + "</p>"
        : "") +
      '<div class="timeline">' +
      rows +
      '</div><p>휴무와 현장 대기는 일정에 반영되지 않아요.</p><button class="primary full" onclick="planner()">' +
      ico("SlidersHorizontal") +
      ' 조건 바꿔 다시 짜기</button><button class="soft full" onclick="showList()">지도로 돌아가기</button>' +
      discoveryCard(),
  );
  refresh(points, true);
  watchCourse();
}
function art(p) {
  if (approved[p.id]?.photo)
    return (
      '<span class="art photo"><img src="photos/' +
      p.id +
      ".jpg?v=" +
      approved[p.id].photo +
      '" alt="' +
      safe(p.name) +
      ' 대표 사진"></span>'
    );
  const shape = {
    Bowling:
      '<circle cx="42" cy="57" r="28" fill="#8674de"/><circle cx="39" cy="43" r="3"/><circle cx="49" cy="45" r="3"/><circle cx="41" cy="54" r="3"/><path d="M64 81Q57 69 66 52Q74 38 67 27C60 7 91 7 82 27Q75 39 83 52Q92 67 84 81Z" fill="#fffaf0"/><path d="M69 34H80M69 41H80" stroke="#ed693d" stroke-width="5"/>',
    Dice5:
      '<g transform="rotate(-10 50 50)"><rect x="25" y="16" width="54" height="54" rx="12" fill="#ff8157"/><rect x="16" y="26" width="54" height="54" rx="12" fill="#fff2c9"/><g fill="#4b392f"><circle cx="30" cy="40" r="3"/><circle cx="56" cy="40" r="3"/><circle cx="43" cy="53" r="3"/><circle cx="30" cy="66" r="3"/><circle cx="56" cy="66" r="3"/></g></g>',
    KeyRound:
      '<path d="M31 47V34C31 7 69 7 69 34V47" fill="none" stroke-width="8"/><rect x="17" y="39" width="66" height="42" rx="12" fill="#ffbd50"/><circle cx="50" cy="56" r="5" fill="#62447b"/><path d="M50 57V69" stroke-width="5"/>',
    Gamepad2:
      '<path d="M11 62Q13 23 32 27H68Q87 23 89 62Q91 91 66 66H34Q9 91 11 62Z" fill="#fff8e0"/><path d="M24 48H42M33 39V57" stroke-width="6"/><circle cx="65" cy="51" r="5" fill="#ff9c62"/><circle cx="74" cy="40" r="5" fill="#8ac9ca"/>',
    BookOpen:
      '<path d="M14 27Q32 20 50 32Q68 20 86 27V77Q69 70 50 81Q31 70 14 77Z" fill="#fff6d8"/><path d="M50 32V80M23 40L40 42M23 51L40 53M61 42L77 40M61 53L77 51" fill="none"/>',
    Palette:
      '<path d="M56 58Q84 79 46 81C5 81 3 22 46 18C90 14 100 56 75 54Q54 48 56 58Z" fill="#fff5d1"/><circle cx="30" cy="56" r="7" fill="#60b499"/><circle cx="39" cy="36" r="7" fill="#ff9950"/><circle cx="63" cy="34" r="7" fill="#ed6f75"/>',
    Coffee:
      '<path fill="#fff5df" d="M24 39H75V61Q73 84 49 83T24 61Z"/><path fill="none" d="M75 46Q100 46 87 64L74 68M37 27Q31 21 38 15M52 27Q46 21 53 15"/><ellipse fill="#995337" cx="49" cy="39" rx="25" ry="7"/><path fill="#ff7955" d="M49 71Q30 56 43 55L49 59Q66 47 59 62Z"/>',
    Camera:
      '<rect x="14" y="32" width="72" height="46" rx="9" fill="#ffb44d"/><path d="M27 32L33 22H56L62 32" fill="#fff"/><circle cx="49" cy="55" r="17" fill="#fff"/><circle cx="49" cy="55" r="10" fill="#6165a7"/><path d="M70 41h6M77 11v14M70 18h14"/>',
    ShoppingBag:
      '<path d="M20 38H73L79 81H14Z" fill="#ffbd50"/><path d="M33 45V29C33 9 61 9 61 29V45" fill="none"/><path d="M51 52H84L88 85H47Z" fill="#ff896a"/><path d="M59 58V46Q67 31 76 46V58" fill="none"/><path d="M27 62q5 9 10 0M25 55v2m15-2v2" fill="none"/>',
    Landmark:
      '<path fill="#fff8e8" d="M18 80V37H82V80Z"/><path fill="#f58154" d="M11 37L50 14L89 37Z"/><path d="M11 81H89M29 49V69M71 49V69"/><path d="M42 80V59Q50 41 58 59V80Z" fill="#869fd3"/>',
    CakeSlice:
      '<path d="M14 53L61 28L88 53V80H14Z" fill="#ffd692"/><path d="M14 53H88M15 68H87" stroke="#f07757"/><path fill="#fff8e5" d="M14 53L61 28L88 53Q75 66 66 53Q57 66 47 53Q38 66 30 53Q20 66 14 53Z"/><circle cx="55" cy="31" r="11" fill="#f45547"/><path d="M54 20l6-8"/>',
    Store:
      '<path fill="#fff9de" d="M19 34H81V80H19Z"/><path fill="#f98165" d="M23 20H77L90 41Q80 54 70 41Q60 54 50 41Q40 54 30 41Q20 54 10 41Z"/><path d="M32 40L39 21M65 21L70 40M50 21V40M32 80V58H47V80" fill="#ffc455"/>',
    Soup: '<path fill="#fff7d9" d="M13 47Q16 81 50 81T87 47Z"/><ellipse cx="50" cy="47" rx="37" ry="12" fill="#ffb74b"/><path d="M30 46Q34 16 50 46Q58 20 71 46" fill="#fff1de"/><path d="M54 42L80 12M63 44L87 21M28 29q-6-5 0-12" fill="none"/>',
    Utensils:
      '<path d="M57 51L80 12M68 51L90 20" fill="none"/><path d="M16 51H85L74 80H28Z" fill="#fe7552"/><ellipse cx="50" cy="49" rx="35" ry="11" fill="#f34f32"/><rect x="24" y="34" width="36" height="11" rx="5" fill="#ffd189" transform="rotate(16 24 34)"/><rect x="50" y="46" width="27" height="11" rx="5" fill="#ffb340" transform="rotate(-16 50 46)"/><path d="M44 69q6 7 12 0" fill="none"/>',
  };
  return (
    '<span class="art"><svg aria-hidden="true" viewBox="0 0 100 100"><ellipse cx="50" cy="84" rx="34" ry="5" fill="#39302a" opacity=".12"/><g stroke="#413127" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" transform="rotate(-6 50 50)">' +
    shape[p.icon] +
    "</g></svg></span>"
  );
}
showList();
