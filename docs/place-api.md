# 장소 API 연결 준비

밥또리는 아직 실제 지도 API를 고정 연결하지 않는다. 대신 실제 장소 검색을 붙일 때 바꿔 끼우기 쉽도록 아래 구조만 먼저 준비해두었다.

## 현재 구조

- `src/lib/places/mockPlaceRepository.ts`: 기존 목업 식당 데이터를 `RestaurantOption` 형태로 반환한다.
- `src/lib/places/placeRepository.ts`: 게임 결과에 맞는 장소 후보를 가져오는 클라이언트용 진입점이다.
- `src/lib/places/kakao.ts`: 카카오 Local API 응답을 앱에서 쓰는 `RestaurantOption` 형태로 바꾼다.
- `src/app/api/places/route.ts`: 서버에서 카카오 Local API를 호출할 Route Handler다.
- `src/lib/location.ts`: 브라우저 위치 권한 요청을 처리한다.

## 현재 동작

1. 게임 화면에 들어오면 브라우저 위치 권한을 요청한다.
2. 게임이 끝나면 뽑은 재료로 예산 tier와 추천 태그를 계산한다.
3. 위치가 있으면 `/api/places`에 현재 위치, 예산 tier, 추천 태그를 보낸다.
4. `KAKAO_REST_API_KEY`가 있으면 서버에서 카카오 Local API를 호출한다.
5. 키가 없거나 결과가 3개 미만이면 기존 목업 식당 추천으로 돌아간다.

현재 게임 화면은 진입 시 위치 권한을 자동으로 요청한다. 사용자가 `위치 추천 끄기`를 누르면 `localStorage`에 선택을 저장하고, 이후에는 기본 추천만 사용한다.

## 실제 카카오맵을 붙일 때

1. 카카오 개발자 콘솔에서 앱을 만들고 REST API 키를 발급한다.
2. 제품 설정에서 카카오맵/로컬 API 사용을 켠다.
3. 배포 도메인을 카카오 개발자 콘솔의 플랫폼/도메인 설정에 추가한다.
4. 로컬에서는 `.env.local`에 아래 값을 넣는다.

```bash
KAKAO_REST_API_KEY=발급받은_REST_API_키
```

5. 배포 환경에서는 같은 이름의 환경 변수를 Vercel 같은 호스팅 서비스에 등록한다.
6. 실제 호출량이 생기면 카카오 개발자 콘솔에서 쿼터와 실패 로그를 확인한다.

## 자주 나오는 실패

- `missing-kakao-key`: `.env.local` 또는 배포 환경 변수에 `KAKAO_REST_API_KEY`가 없다.
- `kakao-not-authorized`: REST 키는 읽혔지만 카카오 Developers 앱에서 카카오맵/로컬 API 사용이 꺼져 있거나 권한 설정이 맞지 않는다.
- `insufficient-kakao-result`: 실제 장소 검색 결과가 3개 미만이라 목업 추천으로 돌아갔다.

## 유지할 기준

- UI 컴포넌트는 카카오 응답을 직접 알지 않게 둔다.
- 추천 로직은 계속 `RestaurantOption[]`만 받게 둔다.
- 실패하거나 키가 없거나 실제 후보가 3개 미만일 때는 목업 추천으로 자연스럽게 fallback한다.
- API 키는 클라이언트 코드와 Git에 절대 넣지 않는다.
