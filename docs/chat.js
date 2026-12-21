(() => {
  const chat = $("chat"),
    log = $("conversation"),
    input = $("ask"),
    send = $("chat-input").querySelector("button");
  let previous = "",
    shown = new Set();
  const bubble = (msg, me = false) => {
    const div = document.createElement("div");
    div.className = "bubble-text" + (me ? " me" : "");
    div.textContent = msg;
    log.append(div);
    return div;
  };
  function chips(choices) {
    const row = document.createElement("div");
    row.className = "chat-chips";
    for (const [label, action] of choices) {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = action || (() => reply(label));
      row.append(b);
    }
    log.append(row);
  }
  function resetChat() {
    log.replaceChildren();
    previous = "";
    shown.clear();
    input.value = "";
    send.disabled = true;
    bubble(
      "성심당 다음엔 어디로 갈까요? 원하는 활동이나 예산, 걷고 싶은 시간을 알려 주세요. 이 기기에서 등록된 장소를 찾아드려요.",
    );
    chips([
      ["친구랑 보드게임"],
      ["대전역 근처 카페"],
      ["1만원 이하 식당"],
      ["카페 말고 산책"],
    ]);
  }
  function reply(msg) {
    bubble(msg, true);
    input.value = "";
    send.disabled = true;
    const next = /다른|또 추천|더 보여/.test(msg);
    const extend =
      previous &&
      (next ||
        (/^(도보|걸어서|그중|거기서|좀 더|그럼|\d)/.test(msg) &&
          !parseNeeds(msg).tags.length));
    const text = (extend ? previous + " " + msg : msg).slice(-200);
    if (!next) shown.clear();
    if (!next || !previous) previous = text;
    const c = parseNeeds(text),
      origin = c.origin ?? start;
    const openPlan = (id = null) => {
      chat.close();
      preparePlan(text, id);
      if (c.direct) directTrip();
      else planner();
    };
    const pool = stops.filter(
      (p) =>
        !shown.has(p.id) &&
        eligible(p, c, origin) &&
        (!c.names.length || c.names.includes(p.id)) &&
        (!c.duration ||
          walk(origin, p.id) +
            p.dwell +
            (c.toStation ? walk(p.id, 1) + 10 : 0) <=
            c.duration) &&
        courseMatch(p, c.tags),
    );
    pool.sort(
      (a, b) =>
        score(b, c.tags).fit - score(a, c.tags).fit ||
        walk(origin, a.id) - walk(origin, b.id) ||
        score(b, c.tags).personal - score(a, c.tags).personal,
    );
    const ranked = [];
    for (const t of c.tags) {
      if (ranked.some((p) => matches(p, t))) continue;
      const p = pool.find((p) => matches(p, t));
      if (p) ranked.push(p);
    }
    const results = [...new Set([...ranked, ...pool])].slice(0, 3);
    const first = bubble(
      c.direct
        ? "대전역까지 도보 약 " + walk(origin, 1) + "분이에요."
        : !results.length
          ? next
            ? "이 조건에서는 다른 후보가 없어요."
            : "조건에 맞는 장소를 찾지 못했어요. " +
              describeNeeds(c) +
              (c.budget != null ? " 가격 자료가 있는 메뉴만 찾아요." : "")
          : places[origin].name +
            " 출발 · " +
            (describeNeeds(c) || "가까운 장소") +
            "\n" +
            (c.tags.length > 1
              ? "활동별 후보예요. 코스에서 꼭 넣을 활동을 고를 수 있어요."
              : "이런 곳은 어때요?"),
    );
    const recorded = new Set();
    if (!c.direct)
      for (const p of results) {
        shown.add(p.id);
        const el = document.createElement("div");
        el.className = "chat-place c" + cats.indexOf(p.cat);
        el.innerHTML =
          '<button class="go">' +
          art(p) +
          "<span><strong>" +
          p.name +
          '</strong><span class="stop-intro">' +
          safe(p.desc) +
          "</span><small>" +
          p.tags[0] +
          " · 도보 " +
          walk(origin, p.id) +
          "분<br>" +
          (priceText(p) || "체류 " + p.dwell + "분") +
          '</small></span></button><button class="add">코스에 담기</button>';
        el.firstChild.onclick = () => {
          chat.close();
          if (start !== origin) {
            start = origin;
            station = start === 0;
          }
          detail(p.id);
        };
        el.lastChild.onclick = () => openPlan(p.id);
        log.append(el);
        watchRecommendation(el, p, recorded);
      }
    chips([
      [c.direct ? "직행 경로 보기" : "조건으로 코스 짜기", () => openPlan()],
      ...(pool.length > 3 && !c.direct
        ? [["다른 곳 보기", () => reply("다른 곳")]]
        : []),
      ["새 대화", resetChat],
    ]);
    first.scrollIntoView({ block: "start" });
  }
  $("chat-launch").onclick = () => {
    $("chat-start").textContent = places[start].name + " 출발 · 기기 내 추천";
    if (!log.childElementCount) resetChat();
    chat.showModal();
    input.focus();
  };
  $("chat-close").innerHTML = ico("X");
  $("chat-close").onclick = () => chat.close();
  $("chat-reset").innerHTML = ico("RotateCcw");
  $("chat-reset").onclick = resetChat;
  send.innerHTML = ico("Send");
  input.oninput = () => (send.disabled = !input.value.trim());
  $("chat-input").onsubmit = (e) => {
    e.preventDefault();
    if (input.value.trim()) reply(input.value.trim());
  };
})();
