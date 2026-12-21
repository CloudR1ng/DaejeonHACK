const places = rawPlaces.map(
  (
    [name, lat, lng, cat, icon, address, desc, t, dwell, src, meta = {}],
    id,
  ) => ({
    id,
    meta,
    name,
    xy: [lat, lng],
    cat,
    icon,
    address,
    desc,
    tags: t.split(" "),
    dwell,
    src,
  }),
);
const stops = places.slice(2);
const walk = (i, j) =>
  i !== j && routes[i][j][0] === 0 ? 3 : Math.ceil(routes[i][j][0] / 67);
const loadLocal = (k, fallback) => {
  try {
    return JSON.parse(localStorage.getItem("bread-v1-" + k)) ?? fallback;
  } catch {
    return fallback;
  }
};
const storedHearts = loadLocal("hearts", []);
const storedReviews = loadLocal("reviews", {});
const validStop = (id) => Number.isInteger(id) && id >= 2 && id < places.length;
let hearts = new Set(
    Array.isArray(storedHearts) ? storedHearts.filter(validStop) : [],
  ),
  reviews = {},
  picks = [],
  start = 0;
// Older or malformed entries must not break the map or discard other valid reviews.
for (const p of stops) {
  const r = storedReviews?.[p.id];
  if (!r || !Number.isInteger(r.stars) || r.stars < 1 || r.stars > 5) continue;
  reviews[p.id] = {
    stars: r.stars,
    note: typeof r.note === "string" ? r.note.slice(0, 240) : "",
    photo:
      typeof r.photo === "string" &&
      r.photo.startsWith("data:image/jpeg;base64,")
        ? r.photo
        : "",
  };
}
// Nearest-centroid intent model over Korean character n-grams with inverse document frequency.
const examples = {
  간식: "간식 출출해 간단히 주전부리 먹거리 가볍게 먹을 분식 디저트 군것질 떡볶이 튀김 달달한",
  식사: "밥 식사 배고파 점심 저녁 든든한 한끼 밥집 맛집 국밥 한식 밥먹자 만두 만둣국",
  전통시장: "시장 전통시장 재래시장 장터 로컬 먹거리 중앙시장 노포",
  실내: "실내 안에서 비와 비가와 비오는 눈오는 추워 더워 시원한 따뜻한 실내에서",
  카페: "카페 커피 카페투어 차한잔 커피마시기 아메리카노 디저트 음료",
  휴식: "쉬고 쉬자 조용한 쉬기 휴식 휴게소 앉아서 쉬어 피곤해",
  사진: "사진 사진찍기 포토존 인생샷 셀카 풍경 감성 예쁜곳 인스타 인증샷",
  산책: "산책 걷기 걷고 걷자 바깥 야외 거리 골목 둘러보기 구경 풍경",
  쇼핑: "쇼핑 굿즈 기념품 선물 소품 구경 사기 살만한",
  보드게임: "보드게임 보드게임카페 보드 카드게임 루미큐브 부루마블 할리갈리",
  볼링: "볼링 볼링장 락볼링장 스트라이크 볼링치기",
  방탈출: "방탈출 추리게임 미스터리 퍼즐 탈출",
  체험: "체험 이색 데이트 놀거리 놀고 놀기 활동 그림 오락실",
  전시: "전시 박물관 미술관 예술 역사 문화 관람 건축 전시회",
};
const grams = (s) =>
  s
    .toLowerCase()
    .split(/[^가-힣a-z0-9]+/)
    .flatMap((w) =>
      [...w].flatMap((_, i) =>
        [1, 2, 3]
          .filter((n) => i + n <= w.length)
          .map((n) => w.slice(i, i + n)),
      ),
    );
const corpus = Object.entries(examples).map(([tag, s]) => [
  tag,
  new Set(grams(s)),
]);
const df = new Map();
for (const [, tokens] of corpus)
  for (const t of tokens) df.set(t, (df.get(t) || 0) + 1);
const weight = (t) => t.length * Math.log(1 + corpus.length / df.get(t));
function infer(s) {
  const input = new Set(
    grams(s.replace(/싶어|싶은|싶다|친구랑|하고|먹고/g, " ")),
  );
  const ranks = corpus
    .map(([tag, tokens]) => {
      let dot = 0,
        norm = 0;
      for (const t of tokens) {
        const w = weight(t) ** 2;
        norm += w;
        if (input.has(t)) dot += w;
      }
      return [tag, dot / Math.sqrt(norm) + (s.includes(tag) ? 3 : 0)];
    })
    .sort((a, b) => b[1] - a[1]);
  return ranks
    .filter((v) => v[1] >= Math.max(0.65, Math.min(2, ranks[0][1] * 0.18)))
    .slice(0, 4)
    .map((v) => v[0]);
}
function score(p, tags = picks) {
  const interests = activities(tags);
  const matched = interests.filter((t) => matches(p, t));
  const audience = profiles(tags);
  const relevant = profileHits(p, tags);
  const base = interests.length
    ? Math.min(1, matched.length / Math.min(interests.length, 2))
    : 0.5;
  const fit = audience.length
    ? Math.round(base * 40 + (10 * relevant.length) / audience.length)
    : Math.round(50 * base);
  const history = stops.filter(
    (q) => hearts.has(q.id) || reviews[q.id]?.stars >= 4,
  );
  const affinity = history.some((q) => q.tags.some((t) => p.tags.includes(t)));
  const personal = reviews[p.id]
    ? 5 * (reviews[p.id].stars - 1)
    : hearts.has(p.id)
      ? 20
      : affinity
        ? 15
        : 10;
  const near = Math.max(0, 30 - 2 * walk(start, p.id));
  return {
    fit,
    near,
    personal,
    total: Math.min(50, fit) + near + personal,
    matched,
    relevant,
  };
}
// Enumerate short, diverse itineraries. Reserve 10 minutes before a station departure.
function optimize(
  minutes,
  tags,
  station,
  only,
  exclude,
  must = null,
  priority = "",
  budget = null,
  origin = start,
) {
  const context = profiles(tags);
  tags = activities(tags);
  const required = must === null ? [] : [must].flat();
  const pool = stops
    .filter((p) => (!only || hearts.has(p.id)) && !exclude.has(p.id))
    .map((p) => ({
      p,
      ...score(p, tags),
      bonus: profileHits(p, context).length * 8,
    }))
    .filter(
      ({ p, matched }) =>
        !tags.length || matched.length || required.includes(p.id),
    );
  const path = [];
  const covered = new Set();
  const available = minutes - (station ? 10 : 0);
  let best = null;
  function search(last, elapsed, walking, value, spent = 0) {
    const finish = station ? walk(last, 1) : 0;
    if (elapsed + finish > available) return;
    const utility = value - 1.3 * (walking + finish);
    if (
      path.length &&
      (!priority || covered.has(priority)) &&
      required.every((i) => path.includes(places[i])) &&
      (!best || best.utility < utility)
    )
      best = {
        path: path.slice(),
        utility,
        elapsed: elapsed + finish,
        walking: walking + finish,
      };
    if (path.length >= 4) return;
    for (const { p, matched, personal, bonus } of pool) {
      if (elapsed + p.dwell > available || path.includes(p)) continue;
      const cost = budget == null ? 0 : (menus[p.name]?.[1] ?? Infinity);
      if (budget != null && spent + cost > budget) continue;
      const extra = matched.filter((t) => !covered.has(t));
      if (tags.length && !extra.length && !required.includes(p.id)) continue;
      const repeat = path.some((q) => q.cat === p.cat);
      if (
        repeat &&
        !required.includes(p.id) &&
        !extra.length &&
        (p.cat !== "놀거리" || path.some((q) => q.tags[0] === p.tags[0]))
      )
        continue;
      const next = walk(last, p.id);
      const gain =
        30 +
        extra.length * 300 +
        (extra.includes(tags[0]) ? 25 : 0) +
        personal +
        bonus +
        (repeat ? -12 : 10);
      path.push(p);
      for (const t of extra) covered.add(t);
      search(
        p.id,
        elapsed + next + p.dwell,
        walking + next,
        value + gain,
        spent + cost,
      );
      for (const t of extra) covered.delete(t);
      path.pop();
    }
  }
  search(origin, 0, 0, 0);
  return best;
}
