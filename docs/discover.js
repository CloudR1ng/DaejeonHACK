// Count a recommendation once when the visitor actually scrolls it into view.
const historyKey = "impressions";
const exposure = { ...loadLocal(historyKey, {}) };
const seenCount = (p) => Number(exposure[p.meta.store || p.name]) || 0;
const impressionJobs = new WeakMap();
const impressions =
  typeof IntersectionObserver === "undefined"
    ? null
    : new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (
              !e.target.isConnected ||
              e.intersectionRatio < 0.55 ||
              !e.isIntersecting
            )
              continue;
            const job = impressionJobs.get(e.target);
            if (!job) continue;
            const { p, recorded } = job;
            impressions.unobserve(e.target);
            if (recorded.has(p.id)) continue;
            recorded.add(p.id);
            exposure[p.meta.store || p.name] = seenCount(p) + 1;
            save(historyKey, exposure);
          }
        },
        { threshold: 0.55 },
      );
function watchRecommendation(element, p, recorded) {
  if (!element || !impressions) return;
  impressionJobs.set(element, { p, recorded });
  impressions.observe(element);
}
function tripTime(path, toStation) {
  let elapsed = 0,
    walking = 0,
    last = start;
  for (const p of path) {
    walking += walk(last, p.id);
    elapsed += p.dwell;
    last = p.id;
  }
  if (toStation) walking += walk(last, 1);
  return { path, elapsed: elapsed + walking, walking };
}
// A swap must retain the matched interests, any pinned stop and the time buffer.
function discover(
  plan,
  { limit, tags, toStation, savedOnly, skip, required, budget = null },
  count = seenCount,
) {
  const preferences = tags;
  tags = activities(tags);
  const { path } = plan;
  const options = [];
  const remaining = limit - (toStation ? 10 : 0);
  const interests = tags.filter((t) => path.some((p) => matches(p, t)));
  for (const p of stops) {
    if (path.includes(p) || skip.has(p.id) || (savedOnly && !hearts.has(p.id)))
      continue;
    const matched = tags.filter((t) => matches(p, t));
    if (tags.length && !matched.length) continue;
    for (let i = 0; i <= path.length; i++) {
      const old = path[i];
      if (old && ([required].flat().includes(old.id) || p.cat !== old.cat))
        continue;
      if (!old && (path.length >= 4 || path.some((q) => q.cat === p.cat)))
        continue;
      if (
        path.some(
          (q) => q !== old && p.cat === q.cat && p.tags[0] === q.tags[0],
        )
      )
        continue;
      const trial = path.slice();
      trial[i] = p;
      if (
        budget != null &&
        trial.reduce((sum, q) => sum + (menus[q.name]?.[1] ?? Infinity), 0) >
          budget
      )
        continue;
      if (!interests.every((t) => trial.some((q) => matches(q, t)))) continue;
      const alternative = tripTime(trial, toStation);
      if (alternative.elapsed > remaining) continue;
      options.push({
        p,
        old,
        alternative,
        matched,
        views: count(p),
        fit: score(p, preferences).total + (old ? 8 : 0) - alternative.walking,
      });
    }
  }
  options.sort(
    (a, b) =>
      a.views - b.views ||
      b.fit - a.fit ||
      a.alternative.elapsed - b.alternative.elapsed ||
      a.p.id - b.p.id,
  );
  return options[0] || null;
}
let discovery = null,
  showingSwap = false,
  recorded = new Set();
function beginDiscovery(plan) {
  showingSwap = false;
  recorded = new Set();
  discovery =
    plan &&
    discover(plan, {
      limit: minutes,
      tags: planTags,
      toStation: station,
      savedOnly: only,
      skip: excluded,
      budget: parseNeeds(request).budget,
      required: [must, ...parseNeeds(request).names],
    });
}
function discoveryCard() {
  if (!discovery) return "";
  const { p, old, alternative, matched, views } = discovery;
  if (showingSwap)
    return (
      '<div class="discovery"><b>' +
      p.name +
      ' 반영 완료</b><button class="soft full" onclick="swapStop()">' +
      ico("RotateCcw", 16) +
      " 원래 코스로 돌아가기</button></div>"
    );
  const change = old ? old.name + " 자리에서 교체" : "마지막에 들르기";
  const reason =
    views === 0
      ? "이 브라우저에서 처음 추천해요."
      : "이 브라우저에서 이전에 " + views + "번 추천했어요.";
  return (
    '<div class="discovery"><h3>' +
    ico("Compass", 20) +
    " 이런 곳도 있어요</h3>" +
    "<p>" +
    reason +
    '</p><button id="discover-place" class="c' +
    cats.indexOf(p.cat) +
    '" onclick="detail(' +
    p.id +
    ')">' +
    art(p) +
    "<span><strong>" +
    p.name +
    "</strong>" +
    safe(p.desc) +
    "<small>" +
    (matched.length ? matched.join(" · ") : p.tags[0]) +
    " · 체류 " +
    p.dwell +
    "분</small>" +
    priceText(p) +
    "</span>" +
    ico("ChevronRight", 16) +
    "</button>" +
    '<div class="change">' +
    change +
    "<br>예상 총 " +
    alternative.elapsed +
    "분 · 여유 " +
    (minutes - alternative.elapsed) +
    "분</div>" +
    '<button id="swap" class="primary full" onclick="swapStop()">' +
    (old ? "이곳으로 바꾸기" : "코스에 추가하기") +
    ico("ArrowRight", 16) +
    "</button></div>"
  );
}
function swapStop() {
  if (!discovery) return;
  showingSwap = !showingSwap;
  result(true);
  notice(
    showingSwap ? "코스와 이동 시간을 바꿨어요." : "원래 코스로 돌아왔어요.",
  );
}
function watchCourse() {
  const root = $("subview");
  root
    .querySelectorAll("[data-stop]")
    .forEach((el) =>
      watchRecommendation(el, places[+el.dataset.stop], recorded),
    );
  if (discovery)
    watchRecommendation($("discover-place"), discovery.p, recorded);
}
