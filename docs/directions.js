// Kakao's traffic links accept one origin and one destination per request.
// https://apis.map.kakao.com/web/guide/
function kakaoTransitURL(from, to) {
  if (from.xy[0] === to.xy[0] && from.xy[1] === to.xy[1]) return "";
  const endpoint = (p) => [encodeURIComponent(p.name), ...p.xy].join(",");
  return (
    "https://map.kakao.com/link/by/traffic/" +
    endpoint(from) +
    "/" +
    endpoint(to)
  );
}
function transitButton(from, to, compact = false) {
  const href = kakaoTransitURL(from, to);
  if (!href) return "";
  const label = safe(from.name + " → " + to.name);
  return `<a class="kakao-transit${compact ? " compact" : ""}" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${label} 카카오맵 대중교통 길찾기 (새 창)" title="${label}">
  ${ico("TrainFront", 16)}<span>카카오맵 대중교통${compact ? "" : " 길찾기"}</span><span aria-hidden="true">↗</span></a>`;
}
function courseLeg(from, to, minutes) {
  const link = transitButton(from, to, true);
  return (
    '<div class="leg"><span class="leg-time">' +
    ico("Footprints", 15) +
    (link ? "도보 " : "층간 이동 ") +
    minutes +
    "분</span>" +
    link +
    "</div>"
  );
}
