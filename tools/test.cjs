const fs = require("node:fs");
const vm = require("node:vm");
const root = require("node:path").join(__dirname, "../docs");
const assert = require("node:assert/strict");
const logic = [
  "network.js",
  "recommend.js",
  "conditions.js",
  "facilities.js",
  "directions.js",
  "discover.js",
]
  .map((f) => fs.readFileSync(root + "/" + f, "utf8"))
  .join("\n");
const app = vm.runInNewContext(
  logic +
    ";({facilityKind,visitTiming,fastestVisit,kakaoTransitURL,tagChoices,tagGroups,activities,profileHits,parseNeeds,eligible,matches,courseMatch,discover,places, infer, optimize, routes, score, walk, hearts, setStart:i=>start=i})",
);
const { places, infer, optimize, routes, score, walk, hearts } = app;
assert.equal(
  JSON.stringify(places.map((p) => p.name)),
  JSON.stringify(
    JSON.parse(fs.readFileSync(root + "/places.json")).map((x) => x[0]),
  ),
);
assert.deepEqual(
  [...infer("시장 간식 먹고 사진도 찍고 싶어")].sort(),
  ["간식", "사진", "전통시장"].sort(),
);
assert(infer("친구와 커피 마시자").includes("카페"));
assert(infer("배고파").includes("식사"));
for (const [query, tag, min] of [
  ["보드게임 카페", "보드게임", 4],
  ["볼링장", "볼링", 5],
  ["방탈출", "방탈출", 4],
]) {
  assert(infer(query).includes(tag));
  assert(places.filter((p) => p.tags.includes(tag)).length >= min);
  assert(
    optimize(150, [tag], true, false, new Set()).path.some((p) =>
      p.tags.includes(tag),
    ),
  );
}
const additions = places.filter((p) => p.meta.store);
assert.equal(
  new Set(additions.map((p) => p.meta.store)).size,
  additions.length,
);
for (const p of additions) {
  assert.equal(new URL(p.src[1]).protocol, "https:");
  assert(
    p.xy[0] > 36.318 &&
      p.xy[0] < 36.341 &&
      p.xy[1] > 127.414 &&
      p.xy[1] < 127.445,
  );
}
for (const p of places) {
  for (const q of places) {
    const [meters, line] = routes[p.id][q.id];
    assert.equal(meters, routes[q.id][p.id][0]);
    assert.deepEqual(line[0], p.xy);
    assert.deepEqual(line.at(-1), q.xy);
    if (p !== q && meters === 0) {
      assert.deepEqual(p.xy, q.xy);
      assert.equal(p.address.split(" · ")[0], q.address.split(" · ")[0]);
      assert.equal(walk(p.id, q.id), 3);
    }
  }
  assert(score(p, p.tags).total <= 100);
  assert(score(p, p.tags).fit <= 50);
}
for (const start of [0, 1]) {
  app.setStart(start);
  for (const limit of [30, 45, 60, 95, 150, 240]) {
    for (const station of [false, true]) {
      for (const tags of [[], ["사진", "간식"], ["식사"], ["실내"]]) {
        const trip = optimize(limit, tags, station, false, new Set());
        if (!trip) continue;
        let previous = start,
          elapsed = 0;
        for (const p of trip.path) {
          elapsed += walk(previous, p.id) + p.dwell;
          previous = p.id;
        }
        if (station) elapsed += walk(previous, 1);
        assert.equal(trip.elapsed, elapsed);
        assert(elapsed + (station ? 10 : 0) <= limit);
        assert.equal(trip.path.length, new Set(trip.path).size);
      }
    }
  }
}
assert.equal(optimize(120, [], false, true, new Set()), null);
hearts.add(3);
assert.equal(optimize(120, [], false, true, new Set()).path[0].id, 3);
assert(
  optimize(200, [], true, false, new Set(), 5).path.some((p) => p.id === 5),
);
console.log(
  "OK: map data, Korean intents, score ranges, 96 time scenarios, saved and required stops",
);

app.setStart(0);
const find = (text) => {
  const c = app.parseNeeds(text);
  return places.slice(2).filter((p) => app.eligible(p, c, c.origin ?? 0, true));
};
assert.equal(find("칼국수").length, 4);
assert.equal(
  app.facilityKind("성심당에서 산 빵을 냉장 보관할 수 있는 곳 알려줘"),
  "bread",
);
assert.equal(app.facilityKind("짐 맡길 곳"), "bags");
assert.equal(app.facilityKind("가까운 화장실"), "toilet");
assert.equal(app.facilityKind("쉴 만한 곳"), "rest");
assert.equal(app.facilityKind("냉동 보관"), "unknown");
assert.equal(app.facilityKind("쉬고 싶은 카페"), "");
assert.equal(find("캐치테이블").length, 2);
assert.equal(find("1만원 이하 칼국수 1시간 대전역까지").length, 0);
const firstNoodles = app.fastestVisit(find("1만원 이하 칼국수"), 0, true);
assert.equal(firstNoodles.place.name, "김화식당");
assert.equal(firstNoodles.total, 74);
assert.equal(score(firstNoodles.place, ["칼국수"]).fit, 50);
for (const origin of [0, 1])
  for (const station of [false, true])
    for (const p of places.slice(2)) {
      const { total } = app.visitTiming(p, origin, station);
      const excluded = new Set(places.filter((q) => q !== p).map((q) => q.id));
      const plan = (mins) =>
        optimize(mins, [], station, false, excluded, [p.id], "", null, origin);
      assert.equal(plan(total - 1), null);
      assert.equal(plan(total).path[0], p);
    }
console.log(
  "OK: chat and planner agree for every stop, origin and station setting at the time limit and one minute below",
);
assert(find("보드게임 하고 방탈출하고 사진도 찍고 싶어").length >= 9);
assert.equal(find("전통업소").length, 2);
assert.equal(find("외지인 인기").length, 2);
assert.equal(find("친구랑 보드게임 하고 싶다").length, 4);
assert(find("대전역 근처 카페").length > 0);
assert(
  find("카페 말고 산책하고 싶어").every(
    (p) => p.tags.includes("산책") && !app.matches(p, "카페"),
  ),
);
assert(find("1만원 이하 식당 추천해줘").length > 0);
assert.equal(find("500원 이하 식당").length, 0);
assert.equal(app.parseNeeds("만 원 이하 식당").budget, 10000);
assert.equal(app.parseNeeds("1만5천원").budget, 15000);
assert.equal(app.parseNeeds("8천원 미만").budget, 7999);
assert.equal(app.parseNeeds("대전역에서 출발").tags.length, 0);
assert.equal(find("카페 말고 보드게임").length, 4);
assert(find("카페랑 식당").length > find("카페").length);
assert.equal(find("30분 방탈출").length, 0);
assert(!app.courseMatch(places[26], ["실내", "카페"]));
for (const p of places.slice(2)) assert(find(p.name).includes(p));
assert(app.parseNeeds("30분 대전역으로 바로 이동").direct);
const wishes = app.parseNeeds("보드게임 하고 방탈출하고 사진도 찍고 싶어").tags;
assert.equal(wishes.join(), "보드게임,방탈출,사진");
const all = optimize(240, wishes, true, false, new Set());
assert(wishes.every((t) => all.path.some((p) => app.matches(p, t))));
const locked = optimize(100, wishes, true, false, new Set(), [], "보드게임");
assert(locked.path.some((p) => p.tags.includes("보드게임")));
const tags = ["칼국수"],
  skip = new Set(
    places.filter((p) => !p.tags.includes(tags[0])).map((p) => p.id),
  );
const noodle = optimize(100, tags, true, false, skip);
const swap = app.discover(noodle, {
  limit: 100,
  tags,
  toStation: true,
  skip,
  required: [],
});
assert(swap.p.tags.includes("칼국수") && swap.alternative.elapsed <= 90);
console.log(
  "OK: compound searches, exclusions, price, direct trip, priority and discovery",
);

assert.equal(new Set(app.tagChoices).size, app.tagChoices.length);
assert.equal(app.tagGroups.length, 6);
for (const p of places.slice(2)) {
  assert.match(p.desc, /^[^.?!]+\.$/);
  assert.equal(
    p.desc,
    JSON.parse(fs.readFileSync(root + "/places.json", "utf8"))[p.id][6],
  );
}
const pref = ["칼국수", "20대", "가족"];
assert.equal(app.activities(pref).join(), "칼국수");
assert(score(places[51], pref).fit > score(places[15], pref).fit);
assert(score(places[15], ["친구"]).fit > score(places[51], ["친구"]).fit);
assert(app.courseMatch(places[51], pref) && !app.courseMatch(places[15], pref));
const constrained = optimize(100, pref, true, false, new Set());
assert(
  constrained.path.length > 0 &&
    constrained.path.every((p) => p.tags.includes("칼국수")),
);
console.log("OK: descriptions, grouped tags and optional preferences");

// Kakao's traffic endpoint takes two WGS84 locations in travel order.
for (const from of places) {
  for (const to of places) {
    const url = app.kakaoTransitURL(from, to);
    if (routes[from.id][to.id][0] === 0) {
      assert.equal(url, "");
      continue;
    }
    const expected = [from, to]
      .map((p) => [p.name, ...p.xy].join(","))
      .join("/");
    assert.equal(
      decodeURIComponent(url),
      "https://map.kakao.com/link/by/traffic/" + expected,
    );
  }
}
assert(
  app
    .kakaoTransitURL({ name: "가게 / 1층 #2", xy: [36, 127] }, places[1])
    .includes("%2F%201%EC%B8%B5%20%232"),
);
console.log("OK: public transit links and same-building moves");
