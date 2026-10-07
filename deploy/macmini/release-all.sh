#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

echo "========================================================"
echo " 🚀 BEAM (Telegram-Alternative) 통합 앱·웹 릴리즈 스크립트"
echo "========================================================"

# 1. Backend JAR Package
echo ""
echo "[1/4] 백엔드 프로덕션 JAR 패키징 중 (Spring Boot)..."
cd "$ROOT_DIR"
mvn clean package -DskipTests

# 2. Web PWA Production Build
echo ""
echo "[2/4] 웹(PWA) 프론트엔드 프로덕션 빌드 중 (frontend/dist)..."
cd "$SCRIPT_DIR"
./web-deploy.sh

# 3. Docker Stack Rebuild & Deploy
echo ""
echo "[3/4] Docker 컨테이너 이미지 빌드 및 스택 기동 중..."
cd "$SCRIPT_DIR"
BEAM_USE_LOCAL_BUILD=1 ./deploy.sh

# 4. Mobile App Release Info
echo ""
echo "[4/4] 모바일 스토어 번들 빌드 안내 (iOS / Android):"
echo "  • Android Play Store (.aab): cd $ROOT_DIR/mobile/android && ./gradlew bundleRelease"
echo "  • iOS App Store (.ipa)     : cd $ROOT_DIR/mobile/ios && pod install && open BEAM.xcworkspace"
echo ""
echo "✅ BEAM 웹(PWA) 및 백엔드 서버 정식 배포가 완료되었습니다!"
