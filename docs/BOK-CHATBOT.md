# 복찌 챗봇 API 연결 가이드

## 무엇부터 하면 될까?

**이사 시연**은 [시연 주소](https://bokbokmoa.vercel.app/?demo=move)에서 시작해요. 로그인과 외부 AI 호출이 없어요. 2026년 12월 18일을 기준으로, 시연 시작 버튼을 누른 뒤 평일 검색을 허용하거나 거절해 보세요. 새 대화를 누르면 다른 선택도 확인할 수 있어요.

**실시간 앱**에서는 오늘 탭의 복찌에게 직접 질문해요. 화살표로 보내는 일반 문자는 앱의 규칙으로 처리해요. 날짜 추천은 항상 계산기에서 받아요.

## 자유 대화

서버 계정으로 로그인한 뒤 질문을 쓰고 AI 답장을 눌러요. 확인을 누른 요청만 전송해요. 질문과 해당 방에서 읽은 이전 두 쌍까지 OpenRouter와 모델 제공사가 처리해요. 프로필과 이메일, 일정은 별도 항목으로 보내지 않아요. 메시지 본문에 개인 정보를 쓰지 마세요.

OpenRouter의 무료 모델만 요청해요. 입력, 출력, 요청당 최고 가격을 0으로 제한하고 데이터 수집을 허용하지 않는 경로를 요청해요. 모델이 달라지면 답변도 달라질 수 있어요. 조건에 맞는 모델이 없거나 응답이 늦으면 기본 답장으로 돌아와요. 유료 모델로 재시도하지 않아요.

## 사용량

이 앱의 서버는 최근 24시간 동안 계정별 3회, 전체 10회까지 요청을 허용해요. 같은 요청 ID의 중복 실행은 막아요. 모델 응답이 실패해도 서버가 접수한 시도는 횟수에 포함돼요. OpenRouter 계정 자체의 제한은 별도예요.

## 다른 환경에서 설치하기

1. Supabase의 SQL Editor에서 [계정 SQL](../supabase/bokbok.sql)과 [요청 제한 SQL](../supabase/bok-chat.sql)을 차례로 실행해요.
2. Supabase Edge Functions의 Secrets에 OPENROUTER_API_KEY를 등록해요. 공개 저장소나 VITE_ 변수에 이 값을 넣으면 안 돼요.
3. 프로젝트 루트에서 아래 명령으로 로그인 검사를 켠 채 배포해요.

```sh
npx supabase functions deploy bok-chat --project-ref "프로젝트_참조_ID"
```

4. .env.example을 .env.local로 복사해 VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY에 프로젝트 주소와 브라우저 공개 키를 넣어요. Vercel에도 같은 두 변수만 넣고 다시 배포해요.
5. 이메일 인증을 쓴다면 Supabase Authentication의 URL Configuration에서 앱 주소와 허용할 리디렉션을 확인해요. [공식 안내](https://supabase.com/docs/guides/auth/redirect-urls)

## 확인 방법

npm test와 npm run build로 앱을 확인해요. Deno가 있으면 아래 서버 테스트도 실행해요. 실제 키와 네트워크 권한은 필요 없어요.

```sh
deno test --no-lock supabase/functions/bok-chat/handler_test.ts
```

실사용 검증은 같은 계정으로 두 기기에 로그인한 뒤 대화와 읽음 상태를 확인해요. AI 답장으로 보낸 결과에 AI 답장 표시가 붙었는지 확인하세요. 기본 답장 표시는 모델이 생성한 답을 받지 못했다는 뜻이에요.

[무료 모델 라우터](https://openrouter.ai/openrouter/free) · [요청 가격 제한](https://openrouter.ai/docs/guides/routing/provider-selection) · [Supabase 서버 키 관리](https://supabase.com/docs/guides/functions/secrets)
