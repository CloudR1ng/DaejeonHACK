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
      ["빵 냉장 보관"],
      ["짐 보관"],
      ["화장실"],
      ["휴식 공간"],
    ]);
  }
  function reply(msg) {
    bubble(msg, true);
    input.value = "";
    send.disabled = true;
    const help = facilityKind(msg);
    if (help) {
      previous = "";
      shown.clear();
      log.insertAdjacentHTML("beforeend", facilityHTML(help));
      const info = log.lastElementChild;
      chips([
        ["빵 냉장 보관"],
        ["짐 보관"],
        ["화장실"],
        ["휴식 공간"],
        ["새 대화", resetChat],
      ]);
      info.scrollIntoView({ block: "start" });
      return;
    }
    const incoming = parseNeeds(msg);
    const next =
      /다른|또 추천|더 보여/.test(msg) &&
      !incoming.tags.length &&
      !incoming.names.length;
    const extend =
      previous &&
      (next ||
        (/^(도보|걸어서|그중|거기서|좀 더|그럼|\d)/.test(msg) &&
          !incoming.tags.length &&
          !incoming.names.length &&
          !incoming.toStation &&
          incoming.origin == null &&
          !incoming.others.length));
    const text = (
      next && previous ? previous : extend ? previous + " " + msg : msg
    ).slice(-200);
    if (!next) shown.clear();
    if (!next || !previous) previous = text;
    const c = parseNeeds(text),
      origin = c.origin ?? start;
    const end = c.toStation || (c.origin != null ? origin === 0 : station);
    const limit = Math.min(c.duration ?? minutes, maxMinutes);
    const direct =
      c.direct ||
      (c.toStation &&
        !c.tags.length &&
        !c.names.length &&
        c.budget == null &&
        !c.others.length &&
        limit <= walk(origin, 1) + 20);
    const visitTime = (p) => visitTiming(p, origin, end).total;
    const openPlan = (id = null, extended = null) => {
      chat.close();
      preparePlan(text, id);
      start = origin;
      station = end;
      minutes = extended ?? limit;
      syncRequestTime();
      header();
      if (direct) directTrip();
      else if (extended) result();
      else planner();
    };
    const candidates = stops.filter(
      (p) =>
        !shown.has(p.id) &&
        eligible(p, c, origin) &&
        (c.names.includes(p.id) ||
          ((!c.names.length || c.sequence) && courseMatch(p, c.tags))),
    );
    // Named stops are mandatory together. Check their combined time and budget before offering a route.
    if (
      !direct &&
      !next &&
      c.names.length &&
      (c.names.length > 1 || c.sequence)
    ) {
      const excluded = new Set(
        stops
          .filter((p) => !c.names.includes(p.id) || !eligible(p, c, origin))
          .map((p) => p.id),
      );
      const tryNamed = (mins) =>
        optimize(
          mins,
          c.tags,
          end,
          false,
          excluded,
          c.names,
          "",
          c.budget,
          origin,
        );
      const path = tryNamed(limit);
      const longer = path || tryNamed(maxMinutes);
      const need = longer && longer.elapsed + (end ? 10 : 0);
      const first = bubble(
        longer
          ? longer.path.map((p) => p.name).join(" → ") +
              "\n도보 " +
              longer.walking +
              "분 + 체류 " +
              (longer.elapsed - longer.walking) +
              "분" +
              (end ? " + 대전역 도착 여유 10분" : "") +
              " · 총 " +
              need +
              "분" +
              (path ? "" : " (" + (need - limit) + "분 부족)")
          : "지정한 장소를 모두 포함하기 어려워요. 시간, 예산과 방문 조건을 바꿔 보세요.",
      );
      chips([
        ...(path
          ? [["조건으로 코스 짜기", () => openPlan()]]
          : longer
            ? [[need + "분으로 늘려 코스 보기", () => openPlan(null, need)]]
            : []),
        ["조건 바꾸기", () => openPlan()],
        ["새 대화", resetChat],
      ]);
      first.scrollIntoView({ block: "start" });
      return;
    }
    const pool = candidates.filter((p) => visitTime(p) <= limit);
    if (
      !direct &&
      !next &&
      !pool.length &&
      candidates.length &&
      c.names.length < 2
    ) {
      const { place: p, total: need } = fastestVisit(candidates, origin, end);
      const first = bubble(
        limit +
          "분 안에 다녀올 수 있는 곳이 없어요. 가장 짧은 " +
          p.name +
          " 코스도 " +
          need +
          "분이 필요해요.\n" +
          timeDetail(p, origin, end) +
          "\n" +
          (priceText(p) ? priceText(p) + " · " : "") +
          (need - limit) +
          "분 부족",
      );
      chips([
        ...(need <= maxMinutes
          ? [[need + "분으로 늘려 코스 보기", () => openPlan(p.id, need)]]
          : []),
        ["조건 바꾸기", () => openPlan()],
        ["새 대화", resetChat],
      ]);
      first.scrollIntoView({ block: "start" });
      return;
    }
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
      direct
        ? origin === 1
          ? "이미 출발지가 대전역이에요."
          : "대전역까지 도보 약 " +
            walk(origin, 1) +
            "분이에요." +
            (walk(origin, 1) > limit
              ? " 남은 " +
                limit +
                "분보다 " +
                (walk(origin, 1) - limit) +
                "분 더 걸려요."
              : " 도착 후 " + (limit - walk(origin, 1)) + "분 남아요.")
        : !results.length
          ? next
            ? "이 조건에서는 다른 후보가 없어요."
            : "조건에 맞는 장소를 찾지 못했어요. " +
              describeNeeds(c) +
              (c.budget != null ? " 가격 자료가 있는 메뉴만 찾아요." : "")
          : places[origin].name +
            " 출발 · " +
            (describeNeeds({ ...c, duration: limit }) || "가까운 장소") +
            "\n" +
            (c.tags.length > 1
              ? "활동별 후보예요. 코스에서 꼭 넣을 활동을 고를 수 있어요."
              : "이런 곳은 어때요?"),
    );
    const recorded = new Set();
    if (!direct)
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
          (priceText(p) ? priceText(p) + " · " : "") +
          "총 " +
          visitTime(p) +
          "분<br>" +
          timeDetail(p, origin, end) +
          '</small></span></button><button class="add">코스에 담기</button>';
        el.firstChild.onclick = () => {
          chat.close();
          if (start !== origin) {
            start = origin;
            station = start === 0;
          }
          detail(p.id, true, c.tags);
        };
        el.lastChild.onclick = () => openPlan(p.id);
        if (catchLink(p)) el.insertAdjacentHTML("beforeend", catchLink(p));
        log.append(el);
        watchRecommendation(el, p, recorded);
      }
    chips([
      [
        direct
          ? "직행 경로 보기"
          : results.length
            ? "조건으로 코스 짜기"
            : "조건 바꾸기",
        () => openPlan(),
      ],
      ...(pool.length > 3 && !direct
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
