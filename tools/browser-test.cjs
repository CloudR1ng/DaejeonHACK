// Requires Playwright and Chrome. Uses isolated sessions and never submits a public issue.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");
const totalStops = require("../docs/places.json").length - 2;
const target =
  process.argv[2] || pathToFileURL(join(__dirname, "../docs/index.html")).href;
async function check(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 780,
    hasTouch: width < 780,
  });
  const errors = [];
  page.setDefaultTimeout(4200);
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  const click = (s) => page.locator(s).first().click();
  const query = (q) => page.fill("#query", q);
  const read = (s) => page.locator(s).first().innerText();
  const count = (s) => page.locator(s).count();
  const home = () => click("#home");
  const run = async (text) => {
    await home();
    await click("#plan");
    await page.fill("#wish", text);
    await click("#generate");
  };
  let stage = "loading";
  try {
    await page.goto(target, { waitUntil: "load", timeout: 30000 });
    assert.equal(await count("#list article"), totalStops);
    stage = "markers";
    const represented = await page.evaluate(() =>
      [...document.querySelectorAll(".spot")].reduce(
        (n, e) =>
          n +
          Number(e.getAttribute("aria-label").match(/^(\d+)곳 확대/)?.[1] || 1),
        0,
      ),
    );
    assert.equal(represented, totalStops + 2);
    await click("#zin");
    await click("#zout");
    await click("#recenter");
    await click("#about");
    await click("#modal [aria-label=닫기]");
    await click(".spot .many .bubble");
    await click("#recenter");
    await query("김화식당");
    assert.equal(await count("#list article"), 1);
    const pin = page.locator('.spot[aria-label="김화식당"] .bubble');
    if (width > 780) {
      await pin.hover();
      assert.match(await read("#preview"), /김화식당/);
    }
    await pin.click();
    assert.equal(await read("#subview h2"), "김화식당");
    assert.match(await read(".facts"), /7,000원/);
    assert.equal(await count(".detail .sources a"), 2);
    stage = "storage";
    await click(".detail .heart");
    await click('button:has-text("후기 쓰기")');
    await page.selectOption("#stars", "5");
    await page.fill("#note", "내 비공개 기록");
    const buf = await page.screenshot({
      clip: { x: 0, y: 0, width: 220, height: 220 },
    });
    await page.setInputFiles("#picture", {
      name: "sample.png",
      mimeType: "image/png",
      buffer: buf,
    });
    await page.waitForSelector("#pic-preview img:visible");
    await click("#rating .primary");
    await page.reload({ waitUntil: "load", timeout: 30000 });
    await click("#saved");
    assert.equal(await count("#list article"), 1);
    await click("#list .row");
    assert.match(await read(".note"), /★★★★★ 내 비공개 기록/);
    stage = "public draft";
    await click('button:has-text("내 사진을 대표")');
    await click("#proposal .primary");
    assert.equal(await count("#open-issue"), 0);
    await page.fill("#new-dwell", "45");
    await click("#consent");
    await click("#proposal .primary");
    const url = new URL(await page.locator("#open-issue").getAttribute("href"));
    assert.equal(
      url.origin + url.pathname,
      "https://github.com/CloudR1ng/DaejeonHACK/issues/new",
    );
    assert(!url.searchParams.get("body").includes("비공개"));
    assert.match(url.searchParams.get("body"), /"photo": true/);
    await click("#modal [aria-label=닫기]");
    await click('button:has-text("정보 수정 제안")');
    await click("#consent");
    await click("#proposal .primary");
    assert.match(await read("#issue-error"), /추가/);
    await page.fill("#new-desc", "소개 변경");
    await click("#proposal .primary");
    assert.match(
      new URL(
        await page.locator("#open-issue").getAttribute("href"),
      ).searchParams.get("body"),
      /"photo": false/,
    );
    await click("#modal [aria-label=닫기]");
    await click('button:text-is("수정")');
    await click("#remove-pic");
    await page.fill("#note", "수정한 기록");
    await click("#rating .primary");
    assert.equal(await count(".review-pic:visible"), 0);
    assert.match(await read(".note"), /수정한 기록/);
    await click('button:text-is("수정")');
    await click('#rating .soft:text-is("삭제")');
    assert.equal(await count(".note"), 0);
    stage = "saved route";
    await click(".back");
    await click("#plan");
    assert(await page.isChecked("#only"));
    await click("#generate");
    assert.equal(await count("[data-stop]"), 1);
    assert.match(await read("[data-stop]"), /김화식당/);
    await click("[data-stop] button");
    await click(".back");
    assert.equal(await count("[data-stop]"), 1);
    await home();
    await click("#saved");
    await click("#list .heart");
    assert.equal(await count("#list article"), 0);
    stage = "categories";
    await home();
    await click('#cats button:text-is("먹거리")');
    await click('#quick button:text-is("칼국수")');
    assert.equal(await count("#list article"), 4);
    await click("#plan");
    await click("#generate");
    assert.match(await read("[data-stop]"), /칼국수/);
    const initial = await read("[data-stop] strong");
    await click("#swap");
    assert.notEqual(await read("[data-stop] strong"), initial);
    await click(".discovery .soft");
    assert.equal(await read("[data-stop] strong"), initial);
    stage = "search";
    await home();
    await query("대전역 근처 카페");
    assert.equal(await count("#list article"), 2);
    await click("#origin");
    await click('#modal button:has-text("성심당")');
    assert.match(await read("#origin"), /성심당/);
    await query("만원 이하 식당");
    assert.equal(await count("#list article"), 7);
    await query("칼국수");
    await click("#plan");
    await page.fill("#wish", "친구랑 보드게임");
    await click("#generate");
    assert.match(await read("[data-stop]"), /보드게임/);
    await home();
    await query("방탈출 30분");
    await click("#plan");
    await page.locator("#time").press("End");
    await click("#generate");
    assert.match(await read("[data-stop]"), /방탈출/);
    await home();
    await click("#plan");
    await page.fill("#wish", "대전역 근처 카페 23분");
    assert.equal(await page.inputValue("#time"), "23");
    assert.equal(await read("#plan-start"), "대전역");
    assert.equal(await page.isChecked("#end"), false);
    await page.fill("#wish", "5시간 카페");
    assert.equal(await page.inputValue("#time"), "240");
    stage = "tag picker";
    await home();
    await click("#tags");
    for (const [group, option] of [
      ["먹거리", "칼국수"],
      ["연령대", "20대"],
      ["동행", "가족"],
    ]) {
      await click('#modal .group-tab:has-text("' + group + '")');
      await click('#modal .subtag:text-is("' + option + '")');
    }
    await click("#modal .primary");
    await click("#plan");
    assert.equal(await count("#intent .chosen-tags button"), 2);
    await home();
    await click("#plan");
    await click('#intent .subtag:text-is("사진")');
    await click('#intent .group-tab:has-text("카페")');
    await click('#intent .subtag:text-is("카페")');
    assert.equal(await count("#priority option"), 3);
    await page.selectOption("#priority", "카페");
    await click("#generate");
    assert.match(await read(".timeline"), /카페/);
    stage = "routing";
    await run("카페 말고 산책하고 싶어");
    assert.doesNotMatch(await read(".timeline"), /카페/);
    await run("보드게임 하고 방탈출하고 사진도 찍고 싶어");
    await click('button:has-text("늘려 모두 담기")');
    for (const name of ["보드게임", "방탈출", "사진"])
      assert((await read(".timeline")).includes(name));
    assert.equal(await count(".leg .kakao-transit"), 3 + 1);
    await run("30분 대전역으로 바로 이동");
    assert.match(await read("#subview h2"), /대전역으로 바로/);
    await run("30분 방탈출");
    await click("#extend-time");
    assert.match(await read("[data-stop]"), /방탈출/);
    stage = "chat";
    await home();
    await click("#chat-launch");
    await click('.chat-chips button:has-text("보드게임")');
    await click(".chat-place .add");
    await click("#generate");
    assert.match(await read("[data-stop]"), /보드게임/);
    await click("#chat-launch");
    await click("#chat-reset");
    await page.fill("#ask", "카페");
    await click("#chat-input button");
    await click('button:text-is("다른 곳 보기")');
    const cards = await page.locator(".chat-place strong").allTextContents();
    assert.equal(new Set(cards).size, 6);
    await click("#chat-close");
    assert.deepEqual(errors, []);
    stage = "time and station";
    await home();
    await click("#plan");
    await page.fill("#wish", "10분 남았고 대전역으로 가야 돼");
    assert.equal(await page.inputValue("#time"), "10");
    assert.equal(await read("#mins"), "10분");
    assert.equal(await read("#min-label"), "10분");
    await click("#generate");
    assert.match(await read("#subview"), /9분 더/);
    await home();
    const ask = async (text, reset = true) => {
      if (reset) await click("#chat-reset");
      await page.fill("#ask", text);
      await click("#chat-input button");
    };
    await click("#chat-launch");
    const shortage = "1만원 이하 칼국수 1시간";
    await click("#chat-close");
    await query(shortage);
    assert.equal(await count("#list article"), 0);
    assert.match(await read("#list"), /김화식당.*74분/s);
    await click("#list .soft");
    await click("#generate");
    assert.match(await read("#subview"), /김화식당.*74분.*14분 부족/s);
    await click("#extend-time");
    assert.equal(await read("[data-stop] strong"), "김화식당");
    await home();
    await click("#chat-launch");
    await ask(shortage);
    assert.equal(await count(".chat-place"), 0);
    assert.match(
      await read("#conversation"),
      /김화식당.*74분.*13분.*40분.*11분.*10분.*14분 부족/s,
    );
    await click('.chat-chips button:has-text("74분으로")');
    assert.match(await read("#subview h2"), /총 74분/);
    assert.match(
      await read("#subview"),
      /도보 24분.*체류 40분.*역 도착 여유 10분/,
    );
    assert.equal(await read("[data-stop] strong"), "김화식당");
    await click("[data-stop] button");
    assert.match(await read(".scores"), /50 \/ 50.*일치 태그 · 칼국수/s);
    await click(".detail .heart");
    assert.match(await read(".scores"), /50 \/ 50/);
    await click(".detail .heart");
    await click(".back");
    await click(".back");
    assert.equal(await page.inputValue("#time"), "74");
    assert.match(await page.inputValue("#wish"), /74분/);
    await home();
    await click("#chat-launch");
    await ask(shortage);
    await ask("그럼 74분", false);
    assert.equal(await count(".chat-place"), 1);
    assert.match(await read(".chat-place"), /김화식당.*총 74분/s);
    await click(".chat-place .go");
    assert.match(await read(".scores"), /50 \/ 50/);
    await home();
    await click("#chat-launch");
    await ask("10분 남았고 대전역으로 가야 돼", false);
    assert.match(await read("#conversation"), /9분 더/);
    await click('button:text-is("직행 경로 보기")');
    assert.match(await read("#subview"), /9분 더/);
    stage = "facilities";
    await home();
    const bread = "성심당에서 산 빵을 냉장 보관할 수 있는 곳 알려줘";
    await click("#chat-launch");
    for (const [q, re] of [
      [bread, /빵모았당.*냉장.*3,000원/s],
      ["짐 보관", /음식물/],
      ["화장실", /중교로 83/],
      ["휴식 공간", /트래블라운지/],
      ["냉동 보관", /정보 미확인/],
    ]) {
      await ask(q);
      assert.match(await read("#conversation .facilities"), re);
      assert.equal(await count(".chat-place"), 0);
      assert.match(await read("#conversation .facilities"), /미확인/);
    }
    await click("#chat-close");
    await query(bread);
    assert.equal(await count("#list .facility"), 2);
    await click("#plan");
    assert.equal(await count("#subview .facility"), 2);
    await run("짐 보관");
    assert.match(await read("#subview"), /트래블라운지/);
    stage = "catchtable";
    await home();
    await click("#chat-launch");
    await ask("캐치테이블");
    assert.equal(
      await count(
        '.chat-place a[href^="https://app.catchtable.co.kr/ct/shop/"]',
      ),
      2,
    );
    await click(".chat-place .add");
    await click("#generate");
    assert.equal(
      await count('.step a[href^="https://app.catchtable.co.kr/ct/shop/"]'),
      1,
    );
    assert.deepEqual(errors, []);
    stage = "recovery";
    await page.evaluate(() => {
      localStorage.setItem("bread-v1-hearts", "{}");
      localStorage.setItem(
        "bread-v1-reviews",
        JSON.stringify({ 26: { stars: -1 }, 48: { stars: 5, note: "ok" } }),
      );
    });
    await page.reload({ waitUntil: "load", timeout: 30000 });
    assert.equal(await count("#list article"), totalStops);
    await query("키코");
    await click("#list .row");
    assert.match(await read(".note"), /★★★★★ ok/);
    await click('button:text-is("수정")');
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("QuotaExceededError");
      };
    });
    await click("#rating .primary");
    assert.match(await read("#pic-message"), /저장 공간/);
    assert.deepEqual(errors, []);
    console.log(width + "x" + height + " passed");
  } catch (e) {
    throw new Error(
      width + " at " + stage + ": " + e.message + " " + errors.join(", "),
      { cause: e },
    );
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const results = await Promise.allSettled(
      [
        [1366, 768],
        [390, 844],
        [320, 568],
      ].map(([w, h]) => check(browser, w, h)),
    );
    for (const r of results)
      if (r.status === "rejected") {
        console.error(r.reason.message.slice(0, 700));
        process.exitCode = 1;
      }
  } finally {
    await browser.close();
  }
})();
