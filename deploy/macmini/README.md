# 맥미니(Self-hosted) 배포 가이드

## 1) 목적

- Koyeb를 종료하고 맥미니에서 백엔드(Spring Boot + DB)를 직접 운영
- 외부 도메인으로 API/WebSocket 엔드포인트 통합 관리
- GitHub Actions는 이미지 빌드/배포만 담당하고, 운영 대상은 맥미니로 분리

## 2) 디렉토리

- `deploy/macmini/docker-compose.yml`
- `deploy/macmini/.env`
- `deploy/macmini/.env.example` (샘플)
- `deploy/macmini/init-env.sh`
- `deploy/macmini/Caddyfile`
- `deploy/macmini/preflight.sh`
- `deploy/macmini/web-deploy.sh`
- `deploy/macmini/mobile-configure.sh`
- `deploy/macmini/deploy.sh` / `stop.sh` / `logs.sh` / `health-check.sh`
- `deploy/macmini/Caddyfile.example`

## 3) 준비

1. 맥미니에 Docker와 Docker Compose 설치
2. 공개 URL를 준비
   - DDNS/공인 IP/도메인 등
3. `deploy/macmini/.env.example`을 복사해서 `.env` 작성

```bash
cd /Volumes/WorkDrive/Develop/09_chat/deploy/macmini
./init-env.sh chat.your-domain.com
./preflight.sh
```

로컬 smoke test만 먼저 할 때:

```bash
./init-env.sh localhost
./preflight.sh
./web-deploy.sh
./mobile-configure.sh
./deploy.sh
```

이 경우 Caddy는 `http://localhost:8081`로 열린다. 실제 외부 도메인을 붙일 때는 `.env`의 DB 비밀번호를 유지한 상태로 `PUBLIC_DOMAIN`, `CORS_ALLOWED_ORIGINS`, `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WS_URL`만 실제 도메인 기준으로 변경한다.

## 4) .env 핵심 값

- `JWT_SECRET`: 최소 256비트 이상
- `POSTGRES_PASSWORD`: 운영용 DB 비밀번호
- `DATABASE_SSL`, `DATABASE_SSLMODE`: 맥미니 로컬 PostgreSQL은 `false` / `disable`
- `CORS_ALLOWED_ORIGINS`: 외부 API 허용 도메인
- `EXPO_PUBLIC_API_URL`: 웹/앱 API URL (도메인)
- `EXPO_PUBLIC_WS_URL`: 웹소켓 URL
- `BEAM_IMAGE`: GHCR 또는 로컬 이미지 태그
- `BEAM_USE_LOCAL_BUILD`: `1`로 설정 시 로컬 이미지를 강제로 빌드 (`./deploy.sh`에서 사용)
- `PUBLIC_DOMAIN`: Caddy가 인증서를 발급받고 외부 요청을 받을 도메인

## 5) 실행

### 앱 실행(권장)

```bash
./preflight.sh
./web-deploy.sh
./mobile-configure.sh
./deploy.sh
```

### 수동 실행

```bash
docker compose up -d --build
```

### 정지

```bash
./stop.sh
```

### 로그 확인

```bash
./logs.sh
```

## 6) 헬스 체크

```bash
./health-check.sh
```

## 7) 외부 주소 적용 체크리스트

- `application-prod.properties`
  - `CORS_ALLOWED_ORIGINS`가 실제 공개 도메인과 일치
- 모바일
  - `mobile/src/api/axios.ts` (`EXPO_PUBLIC_API_URL` 사용)
  - `mobile/src/hooks/useWebSocket.ts` (`EXPO_PUBLIC_WS_URL` 사용)
  - bare React Native 빌드 전 `./mobile-configure.sh`로 `mobile/src/config/endpoints.ts` 생성
- 웹
  - `frontend/src/api/axios.ts`는 `VITE_API_URL`을 사용
  - 빌드 시 `VITE_API_URL`, `VITE_WS_URL` 주입 필요
  - `./web-deploy.sh`로 템플릿 일괄 빌드

### WS/HTTP 엔드포인트 기준

- API: `https://<your-domain>/api`
- WebSocket: `wss://<your-domain>/ws`
- Health: `https://<your-domain>/actuator/health`
- Local smoke API: `http://localhost:8081/api`
- Local smoke WebSocket: `ws://localhost:8081/ws`
- Local smoke Health: `http://localhost:8081/actuator/health`

## 8) 웹/모바일 배포 실행 예시

### 웹(프론트)

```bash
# deploy/macmini/.env의 EXPO_PUBLIC_ 값으로 빌드
./web-deploy.sh

# 필요 시 dist 위치 확인
ls ../../frontend/dist
```

### 모바일(React Native)

```bash
./mobile-configure.sh
cd ../../mobile
npm run start
```

실제 패키징/배포(앱스토어 업로드)는 별도 스토어 배포 가이드를 통해 실행.

## 9) 리버스 프록시 참고 (웹/WS 노출)

- HTTPS+WSS가 필요하면 reverse proxy를 사용해 `beam-server`를 내부 포트로 연결
- 기본 compose에 Caddy가 포함되어 `deploy/macmini/Caddyfile`을 사용
- `deploy/macmini/Caddyfile.example`은 수동 구성 참고용
- 최소 경로
  - `https://your-domain/api/*` → `http://beam-server:8080/api/*`
  - `https://your-domain/ws` → `ws://beam-server:8080/ws`
  - `https://your-domain/actuator/health` → `http://beam-server:8080/actuator/health`
- 모바일은 `EXPO_PUBLIC_WS_URL`에 `wss://your-domain/ws` 지정

## 10) Koyeb 연결 해제 체크리스트

1. Koyeb 앱 서비스 삭제/중지
2. Github Secrets의 `KOYEB_API_TOKEN` 제거
3. `.github/workflows/ci-cd.yml`에서 Koyeb deploy 스텝 제거 확인
4. `application-prod.properties`의 Koyeb 기본값(기존 DB/도메인) 제거 확인
5. DNS/도메인 CNAME 또는 A 레코드가 맥미니 공인 주소로 향하게 유지 관리
