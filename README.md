# IELTS Words

IELTS 단어장 웹. 노트북에서 엑셀로 단어를 올리고, 폰에서 공부하고, 맞힌 단어는 Done으로, 틀린 단어는 호주 새들이 다음 날 다시 데려와요.

## 1단계에 들어간 것
- 숫자 4자리 비밀번호 화면
- 홈: 다음 세트 / 이어하기 / All caught up / 첫 실행(단어 없음), 홈 새 2마리는 들어올 때마다 랜덤
- 학습 카드: 앞면(단어 단계의 새가 지나감), 정답(컨페티 + 새 퇴장), 오답(지금 새 ↔ 다음 단계 새), 쿠카바라 HA HA, 종료 바텀시트, 세트 완료
- 마이: 엑셀/CSV 업로드(성공·중복·형식 오류 토스트), 템플릿 다운로드, 업로드 기록, 세트 단어 수
- 2단계 예정: 기록 탭(Done 아카이브, 레벨 그래프, In review 새별 개수, Study again)

## 로직
- 세트 = 복습 단어(최대 10개, 다음 날부터) + 새 단어, 기본 20장
- 한 번 맞히면 바로 Done, 틀리거나 Repeat를 누르면 Pass +1 → 다음 날 복습
- Pass 0 알 · 1–2 빈치킨 · 3–4 코카투 · 5–6 갈매기 · 7–8 맥파이 · 9+ 쿠카바라
- 날짜 기준은 시드니 자정
- 학습 방향 2개: Word practice(영→한, 단어 보고 뜻 입력) / Meaning practice(한→영, 뜻 보고 단어 입력). 세트·Pass·Done 기록은 방향별로 따로
- 한→영 채점: 철자가 틀리면 오답, 대소문자는 무시. 그 카드의 단어만 정답이고, 뜻이 같은 다른 단어를 입력하면 안내만 띄우고 다시 입력(Pass 그대로)
- 한→영 힌트: 글자 수만큼 점(구는 단어 사이를 띄움)

## 엑셀 형식
첫 줄에 머리글: `Word | Meaning | Example | Level | Part of speech | Example (Korean)`
- Word, Meaning만 필수. 뜻이 여러 개면 쉼표로 구분
- 한글 머리글(단어, 뜻, 예문, 레벨, 품사, 예문 해석)도 인식
- 이미 있는 단어는 건너뜀

## 배포 (Vercel + Upstash)
1. Vercel에서 이 저장소를 Import
2. Project → Storage → **Upstash for Redis** 추가 (무료) → 환경변수 `KV_REST_API_URL`, `KV_REST_API_TOKEN`이 자동으로 들어감
3. Settings → Environment Variables에 추가
   - `APP_PIN`: 비밀번호 숫자 4자리
   - `AUTH_SECRET`: 아무 긴 문자열
4. Redeploy

비밀번호를 바꾸려면 `APP_PIN`을 고치고 Redeploy 하면 돼요.

## 새 그림 바꾸기
`lib/birds.ts`의 각 새 `inner`가 SVG 그림이에요. 직접 그린 PNG로 바꾸려면 `public/birds/`에 넣고 `inner`를 `<image href="/birds/ibis.png" width="150" height="120"/>`처럼 바꾸면 돼요.

## 로컬 실행
```
npm install
APP_PIN=1234 npm run dev
```
Redis 환경변수가 없으면 `.data/db.json`에 저장돼요.
