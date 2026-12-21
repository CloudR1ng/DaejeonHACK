// Published facility information, separate from the course and live availability.
function facilityKind(text) {
  const q = compact(text);
  if (/화장실|변기|볼일보|toilet|restroom/.test(q)) return "toilet";
  if (
    /냉동|수유실|기저귀|주차장|주차할|충전기|휴대폰충전|샤워실|분실물/.test(q)
  )
    return "unknown";
  if (
    /냉장|보관|맡기|맡길|맡겨|맡을|맡아|물품함|사물함|라커|락커|짐두고|짐둘곳/.test(
      q,
    )
  ) {
    if (/빵|케이[크킥]|케익|냉장|튀소|부추전/.test(q)) return "bread";
    if (/짐|가방|캐리어|물품|배낭|라커|락커|사물함/.test(q)) return "bags";
    return "unknown";
  }
  if (
    /휴식공간|휴게실|쉼터|쉬어갈|쉴만한곳|쉴곳|쉴수있는|앉아서쉴|쉬고싶/.test(
      q,
    ) &&
    !/카페|커피|산책|디저트/.test(q)
  )
    return "rest";
  return "";
}
function facilityHTML(kind) {
  const centre = [
    "빵모았당 은행점",
    "중구 대종로480번길 24 지하 1층",
    (kind === "bread" ? "냉장" : "짐") +
      " 보관 3시간 3,000원 · 08:30~20:00 (무인함 24시간)",
    "https://bbangmoa.com/",
  ];
  const lounge = [
    "대전트래블라운지",
    "동구 중앙로 187-1",
    (kind === "bags"
      ? "당일 20:40까지 무료 · 보증금 3,000원 또는 신분증 필요. 음식물·병·귀중품은 맡길 수 없어요. "
      : "대전역에서 걸어서 약 5분 거리에 있는 관광 안내소에서 쉬어 갈 수 있어요. ") +
      "09:00~21:00 · 설·추석 연휴 휴무",
    "https://daejeontour.co.kr/content/travel_lounge",
  ];
  const city = "https://djjunggu.go.kr/kr/sub06_05_07_08.do";
  const [title, rows] = {
    bread: [
      "빵 냉장 보관",
      [
        centre,
        [
          "대전 냉장 보관함",
          "중구 중앙로 지하 145 · 중앙로지하상가 D가20호",
          "냉장 3시간 기준 중형 4,000원 · 대형 5,000원",
          "https://find.dknt.co.kr/l/468",
        ],
      ],
    ],
    bags: ["짐 보관", [lounge, centre]],
    toilet: [
      "공중화장실",
      [
        ["은행동상점가 고객지원센터", "중구 중교로 83", "", city],
        ["대전천변 공중화장실", "중구 대전천서로 439", "", city],
      ],
    ],
    rest: ["휴식 공간", [lounge]],
    unknown: ["편의시설 정보 미확인", []],
  }[kind];
  return (
    '<section class="facilities"><h3>' +
    title +
    "</h3>" +
    rows
      .map(
        ([name, address, desc, url]) =>
          '<div class="facility"><strong>' +
          name +
          "</strong><small>" +
          address +
          "</small>" +
          (desc ? "<div>" + desc + "</div>" : "") +
          link(url, "이용 안내 ↗") +
          link(
            "https://map.kakao.com/link/search/" +
              encodeURIComponent(
                "대전 " + address.split(" · ")[0].replace(" 지하 1층", ""),
              ),
            "카카오맵 ↗",
          ) +
          "</div>",
      )
      .join("") +
    "<small>" +
    (rows.length
      ? kind === "toilet"
        ? "중구청 시설 목록 기준 · 현재 개방 여부는 미확인입니다."
        : "공개 안내 기준 · 현재 운영 여부와 빈자리는 미확인입니다."
      : "이 요청에 맞는 시설 정보가 없어요. 빵 냉장 보관, 짐 보관, 화장실, 휴식 공간을 안내할 수 있어요.") +
    "</small></section>"
  );
}
