// Source-backed per-person menu examples. Missing prices are never treated as free.
const noodleSource = "https://daejeontour.co.kr/month_djt/20";
const menus = {
  낙수림: [
    "토마토 바질 파스타",
    14000,
    "https://app.catchtable.co.kr/ct/shop/naksulim",
  ],
  김화식당: ["칼국수", 7000, noodleSource],
  "신도칼국수 본점": ["칼국수", 8000, noodleSource],
  "미소본가 스마일칼국수": ["손칼국수", 8000, noodleSource],
  키레이: [
    "키레이 라멘",
    8500,
    "https://www.diningcode.com/profile.php?rid=EX2e3pblNGZ2",
  ],
  왕관식당: [
    "콩나물밥",
    6000,
    "https://www.diningcode.com/profile.php?rid=K0msghYKZ7QI",
  ],
  선화동소머리해장국: [
    "한우 소머리곰탕",
    10000,
    "https://www.diningcode.com/profile.php?rid=sr3UWJy2EHob",
  ],
  "은행나무 보리밥": ["보리밥", 6000, "https://daejeontour.co.kr/find_djt/1"],
};
const rankReport =
  "https://www.dji.re.kr/download.es?bid=0001&f_path=board&filename=17961981644671.pdf&filenameOrg=%EA%B8%B0%EB%B3%B8+2026-04+%EC%9C%A4%EC%84%A4%EB%AF%BC+%EB%8C%80%EC%A0%84%EC%8B%9C+%EC%97%AC%ED%96%89+%ED%98%84%EC%83%81%EC%97%90+%EB%94%B0%EB%A5%B8+%EC%A0%95%EC%B1%85+%EB%B0%A9%ED%96%A5+%EC%84%A4%EC%A0%95%EC%97%90+%EA%B4%80%ED%95%9C+%EA%B8%B0%EC%B4%88+%EC%97%B0%EA%B5%AC.pdf&type=board#page=104";
const destinationRanks = {
  "성심당 케익부띠끄": "2025년 외지인 9위 · 전체 10위",
  태화장: "2024년 외지인·전체 10위",
};
const badges = [
  ...(Date.now() < Date.parse("2027-03-20T00:00:00+09:00")
    ? [
        [
          "위생등급 지정 · 2027.03.19까지",
          "https://www.cleaneats.kr/place/7292",
          ["공차 대전은행중앙로점"],
        ],
      ]
    : []),
  [
    "동구 착한가격업소",
    "https://www.donggu.go.kr/dg/kor/contents/130",
    ["김화식당", "신도칼국수 본점"],
  ],
  [
    "대전시 인증 전통업소",
    "https://www.daejeon.go.kr/fod/fodTraditionList.do?menuSeq=165",
    ["광천식당", "진로집"],
  ],
  [
    "중구 모범음식점",
    "https://www.djjunggu.go.kr/prog/foodData/tour/sub04_02_02/FD02/list.do",
    ["희락반점", "오프위고"],
  ],
];
const badgeText = (p) =>
  badges
    .filter((b) => b[2].includes(p.name))
    .map((b) => b[0])
    .join(" · ");
const money = (n) => n.toLocaleString("ko-KR") + "원";
function priceText(p) {
  const m = menus[p.name];
  return m ? m[0] + " " + money(m[1]) : "";
}
function facts(p) {
  const links = badges
    .filter((b) => b[2].includes(p.name))
    .map(([title, url]) => link(url, title + " ↗"));
  if (destinationRanks[p.name])
    links.push(
      link(
        rankReport,
        "대전 음식점 내비 검색 · " + destinationRanks[p.name] + " ↗",
      ),
    );
  const menu = menus[p.name];
  if (menu) links.push(link(menu[2], priceText(p) + " · 메뉴 출처 ↗"));
  if (p.meta.descriptionSource)
    links.push(link(p.meta.descriptionSource, "메뉴·소개 출처 ↗"));
  if (p.id === 9) links.push("<small>음식물은 보관할 수 없어요.</small>");
  const bus = transit[p.name];
  if (bus)
    links.push(
      link(
        "https://www.openstreetmap.org/node/" + bus[2],
        ico("MapPin", 14) + safe(bus[0]) + " 정류장 · 직선 약 " + bus[1] + "m",
      ),
    );
  return (
    '<div class="facts">' +
    links.join("") +
    (menu
      ? "<small>공개 자료의 1인 메뉴 예시예요. 현장 가격은 달라질 수 있어요.</small>"
      : "") +
    "<small>자료 조회 2026.12.21" +
    (p.meta.store ? " · 상가 좌표 2025.06 기준" : "") +
    "</small></div>"
  );
}
const categoryWords = {
  보드게임: /보드게임|보드카페|루미큐브|부루마블|할리갈리/,
  볼링: /볼링|스트라이크/,
  방탈출: /방탈출|추리게임/,
  만화: /만화|웹툰/,
  오락실: /오락실|아케이드/,
  그림: /그림|드로잉/,
  전시: /전시|미술관|박물관/,
  역사: /역사|근현대/,
  사진: /사진|포토존|인생샷/,
  산책: /산책|걷고|걷기|걷자|걸을만/,
  쇼핑: /쇼핑|굿즈|기념품/,
  휴식: /쉬고|휴식|쉬기|쉴곳|쉬자/,
  체험: /체험/,
  카페: /카페|찻집/,
  커피: /커피|아메리카노/,
  디저트: /디저트|케이크|푸딩/,
  전통시장: /시장/,
  중식: /중식|중국집|짜장|짬뽕/,
  일식: /일식|라멘/,
  한식: /한식/,
  양식: /양식|이탈리아/,
  파스타: /파스타|뇨끼/,
  캐치테이블: /캐치테이블|캐치테블/,
  돈까스: /돈까스|돈가스/,
  분식: /분식|떡볶이|튀김/,
  만두: /만두|만둣국/,
  칼국수: /칼국수/,
  치킨: /치킨/,
  간식: /간식|출출/,
  식사: /식사|식당|점심|저녁밥|맛집|한끼|밥집|배고/,
  실내: /실내|비오|비가오|비와|비오는|안에서/,
  야외: /야외|실외|바깥/,
  놀거리: /놀거리|놀고|놀이|놀만/,
  먹거리: /먹거리|먹을만|먹고싶|먹을곳/,
  착한가격: /착한가격/,
  전통업소: /전통업소/,
  모범음식점: /모범음식점/,
  위생등급: /위생등급|위생인증|식품안심/,
  외지인인기: /외지인인기|외지인맛집/,
};
// Optional suggestions, not demographic statistics or rules on admission.
const profileThemes = {
  "10대": ["오락실", "보드게임", "사진", "분식"],
  "20대": ["방탈출", "사진", "볼링", "디저트"],
  "30대": ["전시", "커피", "체험", "식사"],
  "40대": ["전통시장", "전시", "산책", "한식"],
  "50대 이상": ["역사", "휴식", "칼국수", "전통시장"],
  혼자: ["산책", "전시", "커피", "만화"],
  친구: ["보드게임", "방탈출", "오락실", "볼링"],
  연인: ["사진", "디저트", "그림", "산책"],
  가족: ["전시", "전통시장", "체험", "한식"],
};
const tagGroups = [
  [
    "먹거리",
    "Utensils",
    [
      "먹거리",
      "식사",
      "간식",
      "한식",
      "일식",
      "중식",
      "양식",
      "파스타",
      "캐치테이블",
      "칼국수",
      "돈까스",
      "분식",
      "만두",
      "치킨",
      "전통시장",
    ],
  ],
  [
    "놀거리",
    "Dice5",
    [
      "놀거리",
      "보드게임",
      "방탈출",
      "볼링",
      "오락실",
      "체험",
      "그림",
      "사진",
      "만화",
      "산책",
      "전시",
      "역사",
      "쇼핑",
    ],
  ],
  ["카페·휴식", "Coffee", ["카페", "커피", "디저트", "휴식"]],
  ["연령대", "Smile", ["10대", "20대", "30대", "40대", "50대 이상"]],
  ["동행", "Heart", ["혼자", "친구", "연인", "가족"]],
  [
    "조건·인증",
    "SlidersHorizontal",
    [
      "실내",
      "야외",
      "착한가격",
      "전통업소",
      "모범음식점",
      "위생등급",
      "외지인인기",
    ],
  ],
];
const tagChoices = tagGroups.flatMap((g) => g[2]);
const activities = (tags) => tags.filter((t) => !profileThemes[t]);
const profiles = (tags) => tags.filter((t) => profileThemes[t]);
function profileHits(p, tags) {
  return profiles(tags).filter((t) =>
    profileThemes[t].some((interest) => matches(p, interest)),
  );
}

function catchLink(p) {
  return Array.isArray(p.src) && p.src[0] === "캐치테이블"
    ? link(p.src[1], "캐치테이블에서 보기 ↗")
    : "";
}
function matches(p, t) {
  if (t === "캐치테이블")
    return Array.isArray(p.src) && p.src[0] === "캐치테이블";
  if (t === "외지인인기") return !!destinationRanks[p.name];
  if (t === "카페")
    return p.tags.includes("카페") || p.tags.includes("만화카페");
  if (t === "놀거리")
    return (
      p.cat === "놀거리" ||
      p.tags.includes("보드게임") ||
      p.tags.includes("그림")
    );
  if (t === "식사") return p.tags.includes(t) || p.tags.includes("만두");
  return p.cat === t || p.tags.includes(t) || badgeText(p).includes(t);
}
const compact = (s) => s.replace(/[\s#,]/g, "").toLowerCase();
const namedPlaces = stops
  .map((p) => [compact(p.name), p.id])
  .sort((a, b) => b[0].length - a[0].length);
function parseNeeds(text) {
  const s = compact(text);
  const wants = [],
    avoid = [],
    blocked = [],
    names = [];
  let clean = s;
  const negative =
    "(?:은|는|이|가|을|를|도|에|로)?(?:가지말|말고|빼고|빼줘|빼|제외|싫|피해|안갈|안가|말아|금지|없는|없이|노노)";
  for (const [name, id] of namedPlaces) {
    if (!clean.includes(name)) continue;
    const at = clean.indexOf(name);
    const neg = clean.slice(at + name.length).match(new RegExp("^" + negative));
    (neg ? blocked : names).push(id);
    clean = clean.replace(name + (neg?.[0] || ""), " ");
  }
  clean = clean
    .replace(/보드게임카페|보드카페/g, "보드게임")
    .replace(/만화카페/g, "만화")
    .replace(/방탈출카페/g, "방탈출")
    .replace(/볼링장/g, "볼링");
  for (const [tag, re] of Object.entries(categoryWords)) {
    const hit = clean.match(re);
    if (!hit) continue;
    const neg = clean
      .slice(hit.index + hit[0].length)
      .match(new RegExp("^" + negative));
    if (neg) {
      avoid.push(tag);
      clean = clean.replace(hit[0] + neg[0], " ");
    } else wants.push(tag);
  }
  const amount = s
    .replace(/(?<![0-9한일이삼])만(?=원|[0-9]+천원)/g, "1만")
    .match(/(\d+(?:\.\d+)?|한|일|이|삼)(만|천)?(\d+천?)?원/);
  const num = (v) => ({ 한: 1, 일: 1, 이: 2, 삼: 3 })[v] || Number(v);
  const budget = amount
    ? Math.round(
        num(amount[1]) * ({ 만: 10000, 천: 1000 }[amount[2]] || 1) +
          (parseInt(amount[3]) || 0) * (amount[3]?.endsWith("천") ? 1000 : 1),
      ) - (s.includes("미만") ? 1 : 0)
    : null;
  const foot = s.match(
    /(?:도보|걸어서|걸어|걷는시간)(?:로|서|최대)?(\d+)분|([0-9]+)분(?:이내|안에|정도)?(?:걸|걷|도보)/,
  );
  const time = Array.from(
    s
      .replace(foot?.[0] || "", " ")
      .matchAll(
        /(?:(\d+|한|두|세|네)시간(반)?)?(\d+)분|(\d+|한|두|세|네)시간(반)?/g,
      ),
  ).at(-1);
  const h = time?.[1] || time?.[4];
  const duration = time
    ? ({ 한: 1, 두: 2, 세: 3, 네: 4 }[h] || Number(h) || 0) * 60 +
      (time[2] || time[5] ? 30 : 0) +
      Number(time[3] || 0)
    : null;
  const origin = /대전역(?:근처|가까|주변|인근|에서|출발|옆)/.test(s)
    ? 1
    : /성심당(?:본점)?(?:근처|주변|에서|인근|출발|옆)/.test(s)
      ? 0
      : null;
  const direct = /대전역/.test(s) && /(바로|곧장|직행|곧바로|다이렉트)/.test(s);
  const toStation =
    direct || /대전역(?:으로|에(?!서)|까지|복귀|도착)|기차|열차|ktx/.test(s);
  const others = [
    "놀이동산",
    "놀이공원",
    "초밥",
    "피자",
    "수영장",
    "노래방",
    "동물원",
    "영화관",
    "술집",
    "고기집",
  ].filter((t) => clean.includes(t));
  const inferred = infer(
    clean.replace(
      /(?:대전역|성심당(?:본점)?)(?:에서|까지|으로|에)?|근처|주변|추천해줘|추천|바로|이동|출발|직행|도보|\d+분/g,
      "",
    ),
  ).filter((t) => !avoid.includes(t));
  wants.sort(
    (a, b) => clean.search(categoryWords[a]) - clean.search(categoryWords[b]),
  );
  const tags = [
    ...new Set(
      wants.length || names.length || direct || avoid.length || blocked.length
        ? wants
        : inferred,
    ),
  ];
  return {
    tags,
    avoid,
    blocked,
    names,
    budget,
    origin,
    near: origin != null && /(근처|가까|주변|인근|옆)/.test(s),
    sequence:
      /(하고|먹고|찍고|그리고|갔다|다음|들렀|들리고|이나|또는)/.test(s) ||
      wants.some((t) =>
        new RegExp(
          "(?:" + categoryWords[t].source + ")(?:랑|과|와|나|이랑)",
        ).test(clean),
      ),
    foot: foot ? +(foot[1] || foot[2]) : null,
    duration,
    direct,
    toStation,
    others,
  };
}
function visitTiming(p, from, end) {
  const out = walk(from, p.id),
    stay = p.dwell,
    back = end ? walk(p.id, 1) : 0,
    extra = end ? 10 : 0;
  return { out, stay, back, extra, total: out + stay + back + extra };
}
function fastestVisit(pool, from, end) {
  let fastest = null;
  for (const place of pool) {
    const { total } = visitTiming(place, from, end);
    if (!fastest || total < fastest.total) fastest = { place, total };
  }
  return fastest;
}
function timeDetail(p, from, end) {
  const { out, stay, back } = visitTiming(p, from, end);
  return (
    places[from].name +
    "에서 도보 " +
    out +
    "분 + " +
    (matches(p, "식사") ? "식사 " : "체류 ") +
    stay +
    "분" +
    (end ? " + 대전역까지 도보 " + back + "분 + 도착 여유 10분" : "")
  );
}
function eligible(p, c, from, strict = false) {
  if (c.near && c.foot == null && walk(from, p.id) > 15) return false;
  if (
    c.others.length ||
    c.blocked.includes(p.id) ||
    c.avoid.some((t) => {
      // An explicit request for a game takes precedence over excluding ordinary cafés.
      if (
        t === "카페" &&
        c.tags.some(
          (k) => ["보드게임", "만화", "그림"].includes(k) && matches(p, k),
        )
      )
        return false;
      return matches(p, t);
    })
  )
    return false;
  if (c.budget != null && (!menus[p.name] || menus[p.name][1] > c.budget))
    return false;
  if (c.foot != null && walk(from, p.id) > c.foot) return false;
  if (
    c.tags.some(
      (t) =>
        [
          "실내",
          "야외",
          "전통업소",
          "모범음식점",
          "착한가격",
          "위생등급",
          "외지인인기",
          "캐치테이블",
        ].includes(t) && !matches(p, t),
    )
  )
    return false;
  if (!strict) return true;
  if (
    c.duration != null &&
    visitTiming(p, from, c.toStation).total > c.duration
  )
    return false;
  if (c.sequence && (c.tags.length > 1 || (c.names.length && c.tags.length)))
    return c.names.includes(p.id) || courseMatch(p, c.tags);
  if (c.names.length && !c.names.includes(p.id)) return false;
  const requested = c.tags.filter(
    (t) => !["실내", "야외", "체험", "놀거리", "먹거리"].includes(t),
  );
  if (requested.length) return requested.every((t) => matches(p, t));
  return c.tags.every((t) => matches(p, t));
}
function describeNeeds(c) {
  return [
    ...(c.near
      ? [places[c.origin].name + " 도보 " + (c.foot ?? 15) + "분 내"]
      : []),
    ...c.tags,
    ...c.names.map((i) => places[i].name),
    ...c.avoid.map((t) => t + " 제외"),
    ...c.blocked.map((i) => places[i].name + " 제외"),
    ...c.others.map((t) => t + " 미등록"),
    c.budget != null ? "1인 " + money(c.budget) + " 이하" : "",
    c.foot != null ? "도보 " + c.foot + "분 이내" : "",
    c.duration != null ? c.duration + "분" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
function structuredSearch(text) {
  const c = parseNeeds(text);
  const use =
    c.origin != null ||
    c.avoid.length ||
    c.budget != null ||
    c.foot != null ||
    c.duration != null ||
    c.names.length ||
    c.blocked.length ||
    c.others.length ||
    c.tags.some((t) => categoryWords[t]?.test(compact(text)));
  return use ? c : null;
}
function courseMatch(p, tags) {
  tags = activities(tags);
  // A place meeting an indoor or certification constraint must still match the activity.
  const interests = tags.filter(
    (t) =>
      ![
        "실내",
        "야외",
        "전통업소",
        "모범음식점",
        "착한가격",
        "위생등급",
        "외지인인기",
        "캐치테이블",
      ].includes(t),
  );
  if (interests.length) tags = interests;
  const specific = tags.filter(
    (t) =>
      ![
        "실내",
        "야외",
        "체험",
        "놀거리",
        "먹거리",
        "식사",
        "카페",
        "간식",
      ].includes(t),
  );
  if (!specific.length) {
    const preferred = tags.filter(
      (t) => !["체험", "먹거리", "놀거리"].includes(t),
    );
    if (preferred.length) tags = preferred;
    return !tags.length || tags.some((t) => matches(p, t));
  }
  if (specific.some((t) => matches(p, t))) return true;
  if (
    tags.includes("식사") &&
    !specific.some((t) =>
      [
        "일식",
        "한식",
        "중식",
        "양식",
        "파스타",
        "돈까스",
        "칼국수",
        "만두",
        "치킨",
        "분식",
      ].includes(t),
    ) &&
    matches(p, "식사")
  )
    return true;
  if (tags.includes("간식") && matches(p, "간식")) return true;
  return (
    tags.includes("카페") &&
    !specific.includes("보드게임") &&
    matches(p, "카페")
  );
}
