# Mac mini 로컬 배포 및 외부주소 작업 기록

작성일: 2026-05-31

## 최종 상태

- 로컬 Beam 서버는 Mac mini Docker/Colima 환경에서 실행 중이다.
- Koyeb에서 보이던 것과 동일하게 Spring Boot 백엔드가 `/` HTML, API, WebSocket을 직접 처리한다.
- Caddy는 별도 `frontend/dist`를 서빙하지 않고 모든 요청을 `beam-server:8080`으로 프록시한다.
- 포트폴리오용 외부 임시 주소는 Cloudflare Quick Tunnel로 생성했다.

현재 외부 주소:

```text
https://stylish-educated-gmbh-axis.trycloudflare.com
```

현재 로컬 주소:

```text
http://localhost:8081
```

주의: `trycloudflare.com` 주소는 임시 quick tunnel 주소라 `cloudflared` 프로세스가 살아있는 동안만 유지된다.

## 실행 중인 구조

```text
External browser
  -> https://stylish-educated-gmbh-axis.trycloudflare.com
  -> cloudflared quick tunnel
  -> http://localhost:8081
  -> beam-caddy
  -> beam-server:8080
  -> Spring Boot BEAM app
  -> beam-postgres
```

Docker 컨테이너 기준:

```text
beam-caddy     : host 8081 -> container 80
beam-server    : host 8080 -> container 8080
beam-postgres  : PostgreSQL, healthy
```

## 검증 결과

외부 주소 루트:

```text
GET https://stylish-educated-gmbh-axis.trycloudflare.com/
-> 200
-> text/html;charset=UTF-8
-> 47189 bytes
-> <!DOCTYPE html><html lang="ko">...
```

외부 API health:

```text
GET https://stylish-educated-gmbh-axis.trycloudflare.com/api/v1/health
-> 200
-> {"status":"UP","service":"BEAM Messenger",...}
```

CORS preflight:

```text
OPTIONS https://stylish-educated-gmbh-axis.trycloudflare.com/api/v1/health
Origin: https://stylish-educated-gmbh-axis.trycloudflare.com
-> 200
-> access-control-allow-origin: https://stylish-educated-gmbh-axis.trycloudflare.com
```

## 주요 변경 사항

### Koyeb 제거/분리

- GitHub Actions에서 Koyeb 재배포 스텝을 제거했다.
- production 설정에서 Koyeb DB/도메인 기본값을 제거했다.
- `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `CORS_ALLOWED_ORIGINS`를 환경변수 기반으로 정리했다.

### Mac mini 로컬 배포 구성

추가한 배포 디렉토리:

```text
deploy/macmini/
```

주요 파일:

```text
deploy/macmini/docker-compose.yml
deploy/macmini/Caddyfile
deploy/macmini/.env.example
deploy/macmini/init-env.sh
deploy/macmini/preflight.sh
deploy/macmini/deploy.sh
deploy/macmini/web-deploy.sh
deploy/macmini/mobile-configure.sh
deploy/macmini/health-check.sh
deploy/macmini/logs.sh
deploy/macmini/stop.sh
```

현재 핵심 설정:

```text
CORS_ALLOWED_ORIGINS=http://localhost:8081,https://stylish-educated-gmbh-axis.trycloudflare.com
EXPO_PUBLIC_API_URL=https://stylish-educated-gmbh-axis.trycloudflare.com
EXPO_PUBLIC_WS_URL=wss://stylish-educated-gmbh-axis.trycloudflare.com/ws
SERVER_SERVLET_SESSION_COOKIE_SECURE=false
MANAGEMENT_HEALTH_MAIL_ENABLED=false
```

### Koyeb와 동일 화면으로 맞춘 부분

처음에는 `beam-caddy`가 `/`를 `frontend/dist`로 서빙해서 Koyeb와 화면이 달랐다.

수정 후:

```text
http://localhost:8081/*
  -> beam-caddy
  -> beam-server:8080
```

이제 `/`도 Spring Boot가 직접 반환하므로 Koyeb와 같은 BEAM HTML이 나온다.

### 모바일 endpoint 반영

현재 production endpoint:

```text
PROD_API_BASE_URL=https://stylish-educated-gmbh-axis.trycloudflare.com
PROD_WS_URL=wss://stylish-educated-gmbh-axis.trycloudflare.com/ws
```

파일:

```text
mobile/src/config/endpoints.ts
```

## 재실행 명령

로컬 서버 상태 확인:

```bash
cd /Volumes/WorkDrive/Develop/09_chat/deploy/macmini
docker ps -a --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
/usr/bin/curl -sS http://localhost:8081/api/v1/health
```

로컬 서버 재기동:

```bash
cd /Volumes/WorkDrive/Develop/09_chat/deploy/macmini
docker compose up -d beam-postgres beam-server caddy
```

새 quick tunnel 생성:

```bash
cd /Volumes/WorkDrive/Develop/09_chat
cloudflared tunnel --url http://localhost:8081 --no-autoupdate
```

새 외부 주소를 `.env`와 모바일 endpoint에 반영:

```bash
cd /Volumes/WorkDrive/Develop/09_chat/deploy/macmini

EXT=https://새주소.trycloudflare.com

perl -0pi -e "s#^CORS_ALLOWED_ORIGINS=.*#CORS_ALLOWED_ORIGINS=http://localhost:8081,${EXT}#m; s#^EXPO_PUBLIC_API_URL=.*#EXPO_PUBLIC_API_URL=${EXT}#m; s#^EXPO_PUBLIC_WS_URL=.*#EXPO_PUBLIC_WS_URL=${EXT/https:/wss:}/ws#m" .env

./mobile-configure.sh
docker compose up -d --force-recreate --no-deps beam-server
```

외부 주소 검증:

```bash
EXT=https://새주소.trycloudflare.com

/usr/bin/curl -k -sS -o /tmp/beam_ext.html -w 'root:%{http_code} %{content_type} %{size_download}\n' "$EXT/"
/usr/bin/head -c 160 /tmp/beam_ext.html
/usr/bin/curl -k -sS "$EXT/api/v1/health"
```

## 다음 선택지

포트폴리오 임시 공유만 필요하면 현재 quick tunnel 방식으로 충분하다.

장기 운영이 필요하면 다음 방식이 더 적합하다:

```text
Cloudflare Named Tunnel + 고정 도메인
```

예상 구조:

```text
https://chat.<도메인>
  -> Cloudflare Named Tunnel
  -> http://localhost:8081
  -> beam-caddy
  -> beam-server
```
