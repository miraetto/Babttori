# 밥또리 집게 판정 로직

이 문서는 현재 코드에 들어 있는 실제 판정 기준만 정리한다.  
구현 위치는 [src/lib/game/clawMachine.ts](../src/lib/game/clawMachine.ts)다.

## 판정이 일어나는 흐름

1. 사용자가 `집게 내리기`를 누르면 `startDrop`이 실행된다.
2. `tickClaw`가 집게를 아래로 움직이다가 `CLAW_DROP_Y`에 도달하면 `resolveDrop`을 호출한다.
3. `resolveDrop`은 아직 뽑히지 않은 재료 중 집게 중심에 가장 가까운 재료를 찾는다.
4. 가장 가까운 재료가 `getCatchWindow` 안에 들어오면 `resolveCatchAttempt`로 잡기 판정을 한다.
5. 처음 잡기에 성공해도, 들어 올리는 중 `slipChance` 판정에 걸리면 미끄러져 실패한다.
6. 처음 잡기와 미끄러짐 판정을 모두 통과한 재료만 `caughtCounts`에 더해진다.

## 현재 상수

- `ATTEMPTS_LIMIT`: 한 판의 시도 횟수다. 현재 값은 `5`.
- `CLAW_HITBOX_WIDTH`: 집게 기본 판정 폭이다.
- `CATCH_WINDOW`: 실제 잡기 판정 범위다. 현재 값은 `9.5`이고, 모든 재료에 같은 값을 쓴다.
- `BASE_CATCH_CHANCE`: 기본 잡기 확률이다. 현재 값은 `0.3`이다.
- `ALIGNMENT_STRICTNESS`: 집게가 재료 가운데에 가까울 때 성공률을 얼마나 올릴지 정한다. 현재 값은 `0.42`다.
- `BASE_SLIP_CHANCE`: 모든 재료에 기본으로 적용되는 미끄러짐 확률이다.
- `NEAR_MISS_DISTANCE`: 실패했지만 가까웠다고 볼 거리 기준이다.
- `CONVEYOR_Y`: 재료가 지나가는 레일의 세로 위치다. 현재는 `CLAW_DROP_Y`와 같다.
- `CONVEYOR_START_X`: 시작할 때 첫 재료가 놓이는 가로 위치다.
- `CONVEYOR_ITEM_SPACING`: 레일 위 재료 사이의 간격이다.
- `CONVEYOR_STEP`: 조준 중 한 틱마다 재료가 오른쪽으로 움직이는 거리다.
- `CONVEYOR_RIGHT_WRAP_X`: 재료가 오른쪽 끝을 지나 왼쪽 대기줄로 돌아가는 기준 위치다.

## 재료 배치

`createInitialGameState`는 시작할 때마다 `createInitialItems`로 재료 순서와 위치를 새로 만든다.

재료는 한 줄 레일 위에 놓인다. `shuffleArray`로 재료 순서를 섞은 뒤 `CONVEYOR_START_X + index * CONVEYOR_ITEM_SPACING` 위치에 배치한다. 세로 위치는 모두 `CONVEYOR_Y`를 사용한다.

Next.js 첫 렌더와 브라우저 하이드레이션이 어긋나지 않도록 `createInitialGameState`의 기본 RNG는 고정 seed를 쓴다. 실제 게임 화면의 `ClawMachineGame`은 브라우저에서만 렌더되고, 시작할 때 `Math.random` 기준으로 재료를 한 번만 섞는다.

조준 중에는 `advanceConveyor`가 호출되어 잡히지 않은 재료의 `x`를 `CONVEYOR_STEP`만큼 오른쪽으로 옮긴다.

```ts
item.x + CONVEYOR_STEP
```

재료가 `CONVEYOR_RIGHT_WRAP_X`를 지나면 `wrapConveyorItems`가 현재 가장 왼쪽에 있는 재료보다 더 왼쪽으로 다시 보낸다. 그래서 화면 안에서는 재료가 왼쪽에서 오른쪽으로 계속 흐르는 것처럼 보인다.

## 재료별 난이도

현재 코드에서는 재료별 크기, 무게, 희귀도에 따른 판정 차이를 쓰지 않는다.

밥, 면, 고기, 채소, 국물, 매운맛, 디저트, 카페인, 코인, 랜덤은 모두 같은 `CATCH_WINDOW`, 같은 `BASE_CATCH_CHANCE`, 같은 `BASE_SLIP_CHANCE` 기준으로 판정된다. 차이가 나는 부분은 사용자가 집게 중심을 얼마나 잘 맞췄는지와 랜덤 흔들림뿐이다.

랜덤 재료는 잡히면 `random` 카운트로 기록된다. 결과 계산에서는 `행운`, `가성비` 태그를 만들고, 강한 메뉴 성향이 따로 없을 때 `랜덤 식권` 성향으로 이어질 수 있다.

## 거리와 hitbox

`getCatchDistance`는 집게 중심과 재료 중심 사이의 거리를 계산한다.

```ts
const verticalDistance = Math.abs(item.y - CLAW_DROP_Y) * VERTICAL_DISTANCE_WEIGHT;
return Math.hypot(item.x - clawX, verticalDistance);
```

`getCatchWindow`는 모든 재료에 같은 판정 범위를 반환한다.

```ts
CATCH_WINDOW
```

가장 가까운 재료가 이 범위 안에 없으면 잡기 시도 자체가 실패한다.

## 화면의 타깃 표시

게임 화면에서 테두리가 반짝이는 재료는 `getCurrentTargetItemId`가 고른 현재 1순위 타깃이다.  
이 함수는 `resolveDrop`과 같은 기준으로 `getCatchDistance`, `getCatchWindow`를 사용한다.

현재 레일에서는 모든 재료가 `CONVEYOR_Y` 위를 지나가므로, 집게의 가로 위치에 가장 가까운 재료가 우선으로 표시된다. 단, 표시된 재료도 확률 판정과 미끄러짐 판정을 통과해야 최종으로 뽑힌다.

게임 화면의 재료 프레임은 CSS에서 가로로 넓게 보이도록 만든 시각적 안내다. 실제 판정은 프레임 전체가 아니라 `item.x`, `item.y`로 계산한 재료 중심점 기준이다. 화면에서는 별도의 중심점을 표시하지 않지만, 프레임 가운데를 노릴수록 판정상 유리하다.

## catch quality

`resolveCatchAttempt`에서 `alignmentQuality`를 계산한다.

```ts
const alignmentQuality = clamp(1 - distance / catchWindow, 0, 1);
```

값이 `1`에 가까울수록 집게가 재료 가운데를 잘 맞춘 것이다.  
이 값은 잡기 확률을 올리고, 미끄러짐 확률을 낮춘다.

## 잡기 확률

잡기 확률은 `BASE_CATCH_CHANCE`에서 시작해 아래 요소를 더한다.

- `alignmentQuality * ALIGNMENT_STRICTNESS`: 가운데를 잘 맞출수록 확률이 오른다.
- `variance`: 작은 랜덤 흔들림이다.
- 최종 값은 `MIN_CATCH_CHANCE`와 `MAX_CATCH_CHANCE` 사이로 제한된다.

## 미끄러짐 확률

처음 잡기에 성공한 뒤에도 `slipChance` 판정을 한 번 더 한다.

- `BASE_SLIP_CHANCE`: 기본 미끄러짐 확률이다.
- `alignmentQuality * ALIGNMENT_SLIP_BONUS`: 가운데를 잘 맞추면 미끄러짐이 줄어든다.
- 최종 값은 `MIN_SLIP_CHANCE`와 `MAX_SLIP_CHANCE` 사이로 제한된다.

## 언제 카운트되나

재료는 집게가 닿았다고 바로 카운트되지 않는다.  
`resolveDrop`에서 아래 조건을 모두 만족해야 `caughtCounts`에 들어간다.

- 가장 가까운 재료가 `getCatchWindow` 안에 있다.
- `resolveCatchAttempt`의 `initiallyCaught`가 `true`다.
- `slipped`가 `false`다.

현재 MVP에서는 한 번의 시도에 최대 한 개의 재료만 카운트된다.
