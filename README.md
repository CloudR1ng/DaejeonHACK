# 빵다음

[대전 중앙로 여행지도 열기](https://cloudr1ng.github.io/DaejeonHACK/)

성심당에서 빵을 산 뒤 기차를 타기까지 어디를 들를 수 있을까? 대전 원도심을 처음 찾는 방문객을 위해 성심당 본점과 대전역 사이의 먹거리, 놀거리, 쉴 곳을 지도에 모았다.

## 직접 써 보기

1. 지도에서 출발지를 고른 뒤 ‘전통시장’이나 ‘사진’ 태그로 장소를 찾아본다.
2. 마음에 드는 장소를 저장하거나 상세 화면에서 필수 방문지로 고른다.
3. AI 코스 짜기에 ‘시장 간식 먹고 사진도 찍고 싶어’를 입력한다. 자동으로 고른 태그를 수정하고 남은 시간을 조절한다.
4. 지도에서 방문 순서와 예상 소요 시간을 비교한다. 대전역 도착 옵션을 켜면 역까지 걸리는 시간 외에 10분을 남긴다.

5. 코스에서 도보 시간 옆의 ‘카카오맵 대중교통’을 누르면 직전 장소부터 다음 장소까지의 길찾기가 열린다. 장소 상세에서는 선택한 출발지에서 해당 장소로 바로 가는 경로를 볼 수 있다. 같은 좌표의 층간 이동에는 링크를 생략한다. [카카오맵 길찾기 링크](https://apis.map.kakao.com/web/guide/)로 구간별 장소명과 좌표를 전달하며 일정 계산에는 기존 도보 시간을 사용한다.

## 채팅과 편의시설 안내

- 성심당 본점에서 출발해 대전역 도착 여유를 두면 ‘1만원 이하 칼국수 1시간’의 최단 일정은 김화식당을 거치는 74분이다. 도보 13분, 식사 40분, 대전역까지 도보 11분에 여유 10분을 더했다. 시간 변경은 사용자가 선택한다.
- 빵 냉장 보관은 [빵모았당 은행점](https://bbangmoa.com/)과 [중앙로지하상가 냉장 보관함](https://find.dknt.co.kr/l/468), 짐 보관과 휴식은 [대전트래블라운지](https://daejeontour.co.kr/content/travel_lounge), 화장실은 [중구청 시설 목록](https://djjunggu.go.kr/kr/sub06_05_07_08.do)을 참고했다. 트래블라운지에는 음식물을 맡길 수 없다. 실시간 빈자리와 개방 여부는 미확인으로 표시한다.
- 캐치테이블로 연결되는 매장은 [낙수림](https://app.catchtable.co.kr/ct/shop/naksulim)과 [카라멜](https://app.catchtable.co.kr/ct/shop/karamel_jg)이다. 예약이나 대기는 매장 페이지에서 별도로 진행한다.

## 추천 원리

- **취향 추정**. 14가지 주제의 예시 문장에서 한글 1~3자 단위 특징을 만들고 드문 표현에 높은 가중치를 준다. 입력 문장과 각 주제의 유사도에 태그 직접 언급을 반영한다. 이 작은 분류기는 복잡한 부정문이나 새로운 표현을 오해할 수 있어 사용자가 태그를 수정할 수 있다.
- **태그 선택**. 먹거리, 놀거리, 카페·휴식, 연령대, 동행, 조건·인증에서 세부 항목을 고른다. 연령대와 동행은 각각 한 가지씩 고를 수 있다. 해당 항목에 표시한 추천 활동은 기획 단계에서 정한 예시다. 고른 경우 취향 배점 중 40점은 직접 선택한 활동, 10점은 연령대와 동행에 따른 활동 일치도에 쓴다. 코스에서는 선택한 활동과 소요 시간을 우선하고 연령대·동행은 보조 점수로 쓴다.
- **목록 점수**. 관심 태그 일치도 최대 50점(미선택 25점), 거리 최대 30점(도보 1분마다 2점 차감), 개인 기록 최대 20점(기본 10점, 저장한 장소 20점, 유사한 장소 15점, 본인 평점이 있으면 1~5점 순서로 0~20점)을 합산한다. 사용자별 추천 기준이며 광고 판별이나 전체 이용자 평판과 별개다.
- **동선**. OpenStreetMap 도로망에서 다익스트라 알고리즘으로 지점 간 경로를 미리 계산한다. 최대 네 곳까지 방문 순서를 비교해 새로 충족한 태그, 내 기록, 활동 다양성에 가점을 주고 이동 시간에 감점을 준다. 새로 충족할 활동이나 필수 방문지가 있을 때 같은 업종을 다시 넣는다.
- **데이터 범위**. 출발 거점 2개와 방문지 66곳을 담았다. 하얀책상 대흥점은 카페와 놀거리 두 분류에서 찾을 수 있다. 도보는 분당 67m, 같은 좌표의 다른 층으로 이동할 때는 3분으로 계산한다. 체류 시간은 예상치다. 현장 공사나 횡단 가능 여부, 영업일과 대기는 실제와 다를 수 있다. 후기와 저장은 이 브라우저에만 남는다.

## 제안과 사진 운영

- 상세 화면에서 정보 수정 제안하기를 누르면 주소·층, 한 줄 소개, 체류 시간을 고치거나 대표 사진을 제출할 수 있다. 주소 변경은 문구만 갱신한다. 건물 이전 시 별도 좌표와 경로 갱신이 필요하다.
- 후기에 저장한 사진은 이 브라우저에 남는다. 사진만 따로 제안하려면 ‘내 사진을 대표 이미지로 제안하기’를 누른다. 별점과 후기 글은 기기에 남는다. 제안용 사진을 저장한 뒤 GitHub에 로그인해서 이슈 본문 맨 아래에 한 장을 첨부하고 Create issue를 누른다. **이슈와 첨부는 승인 전에도 공개된다.** 본인이 촬영한 사진으로 얼굴과 차량 번호 등 개인정보가 없는 것만 올린다.
- [대표 사진 후보와 정보 제안](https://github.com/CloudR1ng/DaejeonHACK/actions/workflows/shortlist.yml)이 매주 월요일 오전 9시 17분(한국 시각)에 실행되도록 설정했다. Run workflow로 직접 실행할 수도 있다. Summary에서 장소별 후보와 코드를 볼 수 있다. 공개된 제안 중 동의한 사진에 대해 [CLIP](https://huggingface.co/Xenova/clip-vit-base-patch32)으로 업종·활동 설명과의 유사도에서 셀카·광고·흐림·스크린샷 중 가장 유사한 값 하나를 뺀다. 장소별 가장 높은 후보를 우선 제시한다. 특정 매장인지, 개인정보나 권리 문제가 있는지는 관리자가 판단한다.
- 저장소 소유자가 이슈와 사진을 읽고 [빵다음 배포 및 제안 승인](https://github.com/CloudR1ng/DaejeonHACK/actions/workflows/pages.yml)에서 Run workflow → main → 승인 코드를 입력한다. 코드는 이슈 번호와 본문·이미지 해시로 구성된다. 내용이 바뀌면 새 코드가 필요하다. 빈 칸으로 실행하면 기존 자료만 배포한다. 반려 시 이슈를 닫는다. 승인된 사진은 JPEG로 저장하고 목록·지도 미리보기·상세에 반영한다. 깃 이력과 GitHub 공개 이슈에는 이전 버전이 남을 수 있다.
- `node tools/test.cjs`로 추천을, Pillow 설치 후 `python -B tools/test_moderate.py`로 제안 검증을 테스트할 수 있다.

## 추천 자료와 한계

- [대전관광](https://daejeontour.co.kr/month_djt/20) 등에서 찾은 8개 업소의 대표 메뉴 1인 가격만 예산 계산에 쓴다. 출처별 게시 시기가 다르며 자료 조회일은 2026년 12월 21일이다. [동구 착한가격업소](https://www.donggu.go.kr/dg/kor/contents/130), [시 인증 전통업소](https://www.daejeon.go.kr/fod/fodTraditionList.do?menuSeq=165), [중구 모범음식점](https://www.djjunggu.go.kr/prog/foodData/tour/sub04_02_02/FD02/list.do), [위생등급 지정 기간](https://www.cleaneats.kr/place/7292)은 각각 구분한다.
- [대전연구원 표 3-36](https://www.dji.re.kr/download.es?bid=0001&f_path=board&filename=17961981644671.pdf&filenameOrg=%EA%B8%B0%EB%B3%B8+2026-04+%EC%9C%A4%EC%84%A4%EB%AF%BC+%EB%8C%80%EC%A0%84%EC%8B%9C+%EC%97%AC%ED%96%89+%ED%98%84%EC%83%81%EC%97%90+%EB%94%B0%EB%A5%B8+%EC%A0%95%EC%B1%85+%EB%B0%A9%ED%96%A5+%EC%84%A4%EC%A0%95%EC%97%90+%EA%B4%80%ED%95%9C+%EA%B8%B0%EC%B4%88+%EC%97%B0%EA%B5%AC.pdf&type=board#page=104)의 연도별 내비게이션 검색 순위를 출처가 있는 장소에 표시한다. 전체 방문객 수나 별점으로 해석하기 어렵다. ‘이런 곳도 있어요’는 이 브라우저에서 코스와 채팅에 실제 노출된 횟수를 기준으로 한다.
- 동행인과 연령대는 선택 항목으로 받고 활동 선호를 우선하는 방향이 좋다. 시간대 추천은 영업시간·입장 마감 근거가 확보된 뒤 적용하는 편이 안전하다. 축제는 [한국관광공사 행사 정보](https://www.data.go.kr/data/15101578/openapi.do)와 주최 측 프로그램을 대조하고 종료일이 지나면 숨기는 방식이 적합하다.
- 외부 리뷰·SNS 언급량은 광고, 행사와 업장 규모에 영향을 받는다. 방문 가치와 광고 여부를 단일 수치로 단정하기 어렵다. 후기 수, 대상 기간, 혜택 표시 여부를 분리해 보여주고 사진은 이용자가 제공하고 활용에 동의한 자료부터 사용한다.

## 지도 읽기

가까운 두 가게는 각각 표시한다. 지도에서 점과 아이콘을 선으로 이은 경우 점이 등록 위치다. 세 곳 이상 모인 곳은 숫자를 누르면 지도가 확대된다. 같은 건물의 매장은 주소와 층을 함께 살펴볼 수 있다.

추가한 53곳은 [소상공인시장진흥공단 상가정보 대전 2025년 6월 자료](https://huggingface.co/datasets/ginipick/market/tree/main)의 업소별 위경도를 사용했다. 각 매장 정보 링크와 상가업소번호는 `docs/places.json`에 기록했다. [수연분식](https://findby.co.kr/details/34628-301104292130-st-652b0b138c641f9e388a78b4)과 [에이스분식](https://findby.co.kr/details/34628-301104292130-st-652b0c278c641f9e388b345a)에는 대전관광에 나온 도로명주소의 건물 좌표를 적용했다. 건물 좌표와 실제 출입문 위치에는 차이가 있을 수 있다.

## 실행 및 배포

저장소에서 `python -m http.server 8000 --directory docs` 실행 후 http://localhost:8000 에 접속한다. GitHub Pages는 main 브랜치의 docs 디렉터리를 배포한다. 별도 API 키가 필요 없다.

장소를 수정하려면 `docs/places.json`의 순서와 필드를 유지하고 `python tools/routes.py`를 실행한다. 앞의 두 행은 성심당 본점과 대전역이다. 지도 갱신 시 [OSM 지도 범위](https://api.openstreetmap.org/api/0.6/map.json?bbox=127.402,36.313,127.452,36.346) JSON을 저장한 뒤 `python tools/streets.py map.json`, `python tools/routes.py` 순서로 실행한다.

## 배포 전 점검

- 추천·지도·길찾기는 `node tools/test.cjs`, 제안 처리는 `python -B tools/test_moderate.py`로 테스트한다.
- Chrome과 Playwright가 설치된 개발 환경에서 `node tools/browser-test.cjs`를 실행하면 PC와 모바일 크기 두 가지로 주요 화면을 테스트한다. 마지막 인자로 배포 주소를 넣으면 같은 테스트를 공개 사이트에서 실행한다. 격리된 브라우저에서 테스트하며 GitHub 이슈 제출 직전까지 진행한다.

## 출처

[대전관광 중앙시장](https://daejeontour.co.kr/find_djt/1), [으능정이](https://daejeontour.co.kr/sights_djt/73), [대전트래블라운지](https://daejeontour.co.kr/content/travel_lounge), [대전시립박물관](https://www.daejeon.go.kr/his/HisContentsHtmlView.do?menuSeq=5804), [하얀책상](https://www.diningcode.com/profile.php?rid=3lRMVOWzfPR4).

지도 및 경로 데이터 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). 도로 및 경로 파생 데이터는 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)으로 제공한다. [Leaflet](docs/vendor/leaflet-LICENSE.txt)과 [Lucide](docs/vendor/lucide-LICENSE.txt) 라이선스는 vendor 폴더에 포함했다.
