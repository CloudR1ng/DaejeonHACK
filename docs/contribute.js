const repoURL = "https://github.com/CloudR1ng/DaejeonHACK";
for (const p of stops) {
  const patch = approved[p.id];
  if (patch)
    for (const key of ["address", "desc", "dwell"])
      if (patch[key]) p[key] = patch[key];
}
function pictureInput(title) {
  return (
    '<label class="picker">' +
    title +
    ' · 선택<input type="file" id="picture" accept="image/jpeg,image/png,image/webp"></label><div id="pic-message" role="status"></div><div id="pic-preview" hidden><img class="review-pic" alt="첨부 미리보기"><button type="button" class="soft" id="remove-pic">사진 빼기</button></div>'
  );
}
function bindPicture(initial = "") {
  const field = $("picture"),
    box = $("pic-preview"),
    message = $("pic-message"),
    submit = field.form.querySelector("button.primary");
  let photo = initial;
  function showPic() {
    box.hidden = !photo;
    if (photo) box.firstElementChild.src = photo;
    else box.firstElementChild.removeAttribute("src");
  }
  showPic();
  $("remove-pic").onclick = () => {
    field.value = "";
    photo = "";
    message.textContent = "";
    showPic();
  };
  field.onchange = async () => {
    const file = field.files[0];
    if (!file) return;
    submit.disabled = field.disabled = true;
    message.textContent = "사진 준비 중…";
    try {
      if (
        file.size > 12 * 1024 * 1024 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        throw Error();
      const bmp = await createImageBitmap(file);
      const canvas = document.createElement("canvas"),
        ratio = Math.min(1, 1100 / Math.max(bmp.width, bmp.height));
      canvas.width = Math.max(1, Math.round(bmp.width * ratio));
      canvas.height = Math.max(1, Math.round(bmp.height * ratio));
      if (Math.min(canvas.width, canvas.height) < 160) {
        bmp.close();
        field.value = "";
        message.textContent =
          "사진이 너무 작아요. 가로와 세로가 각각 160px 이상인 사진을 골라 주세요.";
        return;
      }
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      bmp.close();
      photo = canvas.toDataURL("image/jpeg", 0.81);
      message.textContent = "사진 파일의 위치 정보는 뺐어요.";
      showPic();
    } catch {
      field.value = "";
      showPic();
      message.textContent = "12MB 이하 JPG, PNG, WebP 사진을 다시 골라 주세요.";
    } finally {
      submit.disabled = field.disabled = false;
    }
  };
  return () => photo;
}
function suggest(id, fromReview = false) {
  const p = places[id];
  modal(
    "정보 수정 제안하기",
    '<form id="proposal"><strong>' +
      p.name +
      "</strong><p>달라진 내용만 고치거나 사진 한 장을 제안해 주세요. 관리자가 승인하면 사이트에 반영돼요.</p>" +
      '<label>주소와 층<input type="text" required id="new-address" maxlength="95" value="' +
      safe(p.address) +
      '"></label>' +
      '<label>한 줄 소개<input type="text" required id="new-desc" maxlength="110" value="' +
      safe(p.desc) +
      '"></label>' +
      '<label>예상 체류 시간(분)<input type="number" id="new-dwell" min="5" max="240" value="' +
      p.dwell +
      '" required></label>' +
      pictureInput(fromReview ? "내 후기 사진" : "대표 사진") +
      "<p>GitHub 로그인이 필요해요. 제출한 글과 사진은 승인 전부터 GitHub에 공개돼요. 내 별점과 후기 글은 전송하지 않아요. 얼굴, 차량 번호, 연락처는 빼 주세요.</p>" +
      '<label class="tick"><input id="consent" type="checkbox" required>공개 제출에 동의해요. 사진은 제가 직접 찍었고 AI 선별과 빵다음 대표 사진 사용을 허용해요.</label>' +
      '<div role="alert" id="issue-error"></div><button class="primary full">제안 내용 준비하기</button></form>',
  );
  const picture = bindPicture(fromReview ? reviews[id]?.photo : "");
  $("proposal").onsubmit = (e) => {
    e.preventDefault();
    const changes = {};
    for (const key of ["address", "desc", "dwell"]) {
      const val =
        key === "dwell" ? +$("new-dwell").value : $("new-" + key).value.trim();
      if (!val || /[<>&"\\`]/.test(val)) {
        $("issue-error").textContent =
          "주소와 소개에 일반 텍스트를 입력해 주세요.";
        return;
      }
      if (p[key] !== val) changes[key] = val;
    }
    const image = picture();
    if (!Object.keys(changes).length && !image) {
      $("issue-error").textContent = "변경 내용이나 사진을 추가해 주세요.";
      return;
    }
    const data = { id, place: p.name, changes, photo: !!image, consent: true };
    const body = [
      "빵다음 장소 제안 v1",
      "공개 제출에 동의합니다." +
        (image
          ? " 직접 찍은 사진의 AI 선별과 빵다음 대표 이미지 사용을 허용합니다."
          : ""),
      "",
      "```json",
      JSON.stringify(data, null, 2),
      "```",
      "",
      image ? "아래에 사진 한 장을 첨부해 주세요." : "",
      "",
    ].join("\n");
    const href =
      repoURL +
      "/issues/new?title=" +
      encodeURIComponent("[장소 제안] " + p.name) +
      "&body=" +
      encodeURIComponent(body);
    $("proposal").innerHTML =
      "<strong>" +
      p.name +
      "</strong>" +
      (image
        ? '<p>1. 아래 사진을 저장하세요. 다음 화면의 본문 맨 아래에 이 파일을 첨부해 주세요.</p><img class="review-pic" src="' +
          image +
          '" alt="제안 사진"><a class="soft full" download="bread-' +
          id +
          '.jpg" href="' +
          image +
          '">제안용 사진 저장</a>'
        : "") +
      "<p>" +
      (image ? "2. " : "") +
      "GitHub에서 제안 내용을 읽고 " +
      (image ? "사진을 첨부한 뒤 " : "") +
      '<b>Create issue</b>를 눌러야 접수돼요. 사진 후보는 매주 AI가 분류하고 관리자가 최종 선정해요.</p><a class="primary full" target="_blank" rel="noopener noreferrer" id="open-issue" href="' +
      href +
      '">GitHub에서 공개 제출하기 ↗</a>';
  };
}
