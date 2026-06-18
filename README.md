# 밥또리

밥또리는 집게로 재료를 뽑고 오늘 점심 예산과 메뉴 성향을 정하는 모바일 우선 웹 앱입니다.  
현재 MVP는 목업 식당 데이터와 `localStorage`만 사용합니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 열면 됩니다.

## 폴더 구조

- `src/app`: Next.js App Router 페이지입니다. 홈, 게임, 결과, 기록 화면이 있습니다.
- `src/components`: 재사용 UI, 재료 placeholder, 게임/결과/기록 화면 컴포넌트입니다.
- `src/lib/game`: 집게 이동, 드롭, 잡기 판정 등 순수 게임 로직입니다.
- `src/lib/copy.ts`: 앱에서 사용자에게 보이는 주요 문구를 모아둔 파일입니다.
- `src/lib/recommendation.ts`: 예산 tier, 점심 성향, 추천 3개 계산 로직입니다.
- `src/lib/places`: 목업 식당 데이터와 실제 장소 API 응답을 `RestaurantOption` 형태로 맞추는 저장소 계층입니다.
- `src/lib/location.ts`: 브라우저 위치 권한 요청을 감싼 작은 유틸입니다.
- `src/lib/storage.ts`: `localStorage` 기반 기록 저장소입니다.
- `src/app/api/places`: 나중에 카카오맵 장소 검색을 붙일 Route Handler입니다. 현재는 키가 없으면 목업 추천으로 돌아가게 되어 있습니다.
- `src/data/mockRestaurants.ts`: 1km 이내처럼 보이도록 만든 목업 식당/메뉴 데이터입니다.
- `public/assets/place-thumbnails`: 추천 가게 카드에 쓰는 임시 썸네일 이미지입니다. 카카오 Local API는 후기 사진을 직접 내려주지 않으므로, 실제 사진을 붙일 때는 별도 사진 제공원이나 사용자가 올린 이미지를 `thumbnailUrls`에 연결하면 됩니다.
- 결과 카드의 작은 지도는 실제 지도 타일을 캡처한 이미지가 아니라, 현재 위치와 가게 좌표를 바탕으로 만든 미니맵형 위치 표시입니다.
- `public/assets/ingredients`: 최종 픽셀아트 에셋을 넣을 자리입니다.
- `docs/game-logic.md`: 집게 판정 로직을 실제 코드 기준으로 정리한 문서입니다.
- `docs/place-api.md`: 카카오맵 같은 실제 장소 API를 붙일 때 볼 연결 준비 문서입니다.

## 집게 판정 요약

집게 판정은 `src/lib/game/clawMachine.ts`에서 처리합니다.

- 한 판은 `ATTEMPTS_LIMIT` 기준으로 5번 시도합니다.
- `getCatchDistance`가 집게 중심과 재료 중심 사이의 거리를 계산합니다.
- `CATCH_WINDOW`로 모든 재료에 같은 판정 범위를 씁니다.
- `resolveCatchAttempt`가 `BASE_CATCH_CHANCE`, `alignmentQuality`, 작은 랜덤 흔들림으로 잡기 확률을 계산합니다.
- 게임 화면의 넓은 재료 프레임은 안내용이고, 실제 판정은 프레임 가운데 기준입니다.
- 재료별 크기나 무게에 따른 난이도 차이는 현재 쓰지 않습니다.
- 랜덤 재료는 독립 재료로 카운트되고, 결과 힌트에 `행운`, `가성비` 태그를 섞습니다.
- 재료는 한 줄 레일 위를 왼쪽에서 오른쪽으로 움직이고, 오른쪽 끝을 지나면 왼쪽 대기줄로 돌아갑니다.
- 처음 잡아도 `BASE_SLIP_CHANCE` 판정에 걸리면 미끄러져 실패합니다.
- 바구니까지 들어온 재료만 최종으로 `caughtCounts`에 기록됩니다.

자세한 계산식은 [docs/game-logic.md](docs/game-logic.md)에 정리했습니다.

## 다음에 붙이기 좋은 것들

### 실제 지도/장소 검색 API

현재 구조에서는 `src/lib/places/placeRepository.ts`가 추천 후보를 가져오고, `src/lib/places/kakao.ts`가 카카오 장소 검색 응답을 `RestaurantOption`으로 정규화합니다. 실제 연결을 시작할 때는 `.env.local`에 `KAKAO_REST_API_KEY`를 넣고, 카카오 개발자 콘솔에서 배포 도메인을 허용하면 됩니다.

`src/app/api/places/route.ts`는 서버에서 카카오 Local API를 호출하도록 준비되어 있습니다. 키가 없거나 결과가 부족하면 기존 목업 식당 데이터로 자연스럽게 fallback합니다. 그래서 실제 API를 붙여도 결과 화면과 기록 저장 구조는 크게 바꾸지 않아도 됩니다.

### 사용자 계정

로그인 후 사용자 ID를 기록에 포함하면 됩니다. App Router에서는 인증 세션 확인을 서버 컴포넌트나 Route Handler에서 처리하고, 클라이언트 화면에는 필요한 사용자 상태만 내려주는 구조가 좋습니다.

### 클라우드 데이터베이스

`src/lib/storage.ts`의 함수들을 DB-backed repository로 교체하면 됩니다. 예를 들어 `loadLunchRecords`, `saveResultAsRecord`, `updateActualMeal`을 API Route나 Server Action으로 옮기고, `LunchRecord` 타입을 그대로 DB 스키마에 매핑하면 현재 UI 변경을 최소화할 수 있습니다.

## MVP 메모

- 추천은 항상 3개만 보여줍니다.
- 한 날짜에는 하나의 추천 기록을 저장합니다. 같은 날 다시 뽑으면 추천 결과는 새로 바뀌고, 이미 적은 실제 식사는 유지합니다.
- 재료 그래픽은 CSS placeholder입니다. `src/lib/ingredientAssets.ts`의 stable key를 유지하면 나중에 PNG/WebP sprite로 교체하기 쉽습니다.
