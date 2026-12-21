# 빵다음

[대전 중앙로 여행지도 열기](https://cloudr1ng.github.io/DaejeonHACK/)

성심당에서 빵을 산 뒤 기차를 타기까지 어디를 들를 수 있을까? 대전 원도심을 처음 찾는 방문객을 위해 성심당 본점과 대전역 사이의 먹거리, 놀거리, 쉴 곳을 지도에 모았다.

## 직접 써 보기

1. 지도에서 출발지를 고른 뒤 ‘전통시장’이나 ‘사진’ 태그로 장소를 찾아본다.
2. 마음에 드는 장소를 저장하거나 상세 화면에서 필수 방문지로 고른다.
3. AI 코스 짜기에 ‘시장 간식 먹고 사진도 찍고 싶어’를 입력한다. 자동으로 고른 태그를 수정하고 남은 시간을 조절한다.
4. 지도에서 방문 순서와 예상 소요 시간을 비교한다. 대전역 도착 옵션을 켜면 역까지 걸리는 시간 외에 10분을 남긴다.

## 추천 원리

- **취향 추정**. 11가지 주제의 예시 문장에서 한글 1~3자 단위 특징을 만들고 드문 표현에 높은 가중치를 준다. 입력 문장과 각 주제의 유사도에 태그 직접 언급을 반영한다. 이 작은 분류기는 복잡한 부정문이나 새로운 표현을 오해할 수 있어 사용자가 태그를 수정할 수 있다.
- **목록 점수**. 관심 태그 일치도 최대 50점(미선택 25점), 거리 최대 30점(도보 1분마다 2점 차감), 개인 기록 최대 20점(기본 10점, 저장한 장소 20점, 유사한 장소 15점, 본인 평점이 있으면 1~5점 순서로 0~20점)을 합산한다. 사용자별 추천 기준이며 광고 판별이나 전체 이용자 평판을 뜻하지 않는다.
- **동선**. OpenStreetMap 도로망에서 다익스트라 알고리즘으로 지점 간 경로를 미리 계산한다. 최대 네 곳까지 방문 순서를 비교해 새로 충족한 태그, 내 기록, 활동 다양성에 가점을 주고 이동 시간에 감점을 준다. 한 코스에 식음 업종별 한 곳까지 담는다.
- **데이터 범위**. 장소 13개와 출발 거점 2개. 위치는 대략적인 지점이며 이동은 분당 67m, 체류 시간은 기획 단계의 추정치다. 공사, 계단, 출입구, 실제 횡단 가능 여부, 영업일과 대기는 별도 반영하지 않는다. 실제 길안내는 장소별 네이버 지도 링크를 이용한다. 후기와 저장은 이 브라우저의 localStorage에만 남는다.

## 실행 및 배포

저장소에서 `python -m http.server 8000 --directory docs` 실행 후 http://localhost:8000 에 접속한다. GitHub Pages는 main 브랜치의 docs 디렉터리를 배포한다. 별도 API 키가 필요 없다.

장소를 수정하려면 `docs/places.json`의 순서와 필드를 유지하고 `python tools/routes.py`를 실행한다. 앞의 두 행은 성심당 본점과 대전역이다. 지도 갱신 시 [OSM 지도 범위](https://api.openstreetmap.org/api/0.6/map.json?bbox=127.402,36.313,127.452,36.346) JSON을 저장한 뒤 `python tools/streets.py map.json`, `python tools/routes.py` 순서로 실행한다.

## 출처

[대전관광 중앙시장](https://daejeontour.co.kr/find_djt/1), [으능정이](https://daejeontour.co.kr/sights_djt/73), [대전트래블라운지](https://daejeontour.co.kr/content/travel_lounge), [대전시립박물관](https://www.daejeon.go.kr/his/HisContentsHtmlView.do?menuSeq=5804), [하얀책상](https://www.diningcode.com/profile.php?rid=3lRMVOWzfPR4).

지도 및 경로 데이터 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). 도로 및 경로 파생 데이터는 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)으로 제공한다. [Leaflet](docs/vendor/leaflet-LICENSE.txt)과 [Lucide](docs/vendor/lucide-LICENSE.txt) 라이선스는 vendor 폴더에 포함했다.
