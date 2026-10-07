# BEAM 메신저 스토어(App Store / Google Play) 정식 출시 가이드

BEAM 메신저를 **Google Play Store(Android)** 및 **Apple App Store(iOS)**에 정식 출시하고 심사를 한 번에 통과하기 위한 종합 실무 체크리스트 및 가이드입니다.

---

## 1. 사전 준비 사항 (Prerequisites)

| 항목 | Google Play | Apple App Store |
|---|---|---|
| **개발자 계정** | Google Play Console ($25 일회성) | Apple Developer Program ($99/연간) |
| **패키지 식별자** | `com.beam.chat` | `com.beam.chat` |
| **필수 법적 URL** | 개인정보처리방침 URL (웹 호스팅) | 개인정보처리방침 URL (웹 호스팅) |
| **심사용 테스트 계정** | 아이디/비밀번호 (테스트용 생성) | 아이디/비밀번호 (테스트용 생성) |
| **연령 등급** | 12세 이상 권장 (UGC/채팅) | 17세 이상 (무제한 웹/채팅 콘텐츠) |

---

## 2. Android 릴리스 빌드 및 Google Play 제출

### (1) 릴리스 서명 키(Keystore) 생성
터미널에서 릴리스 서명 키를 생성합니다:
```bash
cd mobile/android/app
keytool -genkeypair -v -storetype PKCS12 -keystore beam-release-key.keystore -alias beam-alias -keyalg RSA -keysize 2048 -validity 10000
```

### (2) `gradle.properties`에 서명 정보 설정
`mobile/android/gradle.properties`에 추가:
```properties
BEAM_RELEASE_STORE_FILE=beam-release-key.keystore
BEAM_RELEASE_KEY_ALIAS=beam-alias
BEAM_RELEASE_STORE_PASSWORD=your-keystore-password
BEAM_RELEASE_KEY_PASSWORD=your-key-password
```

### (3) Firebase `google-services.json` 다운로드 및 배치
Firebase 콘솔에서 Android 앱(`com.beam.chat`)을 등록하고 다운로드한 `google-services.json`을 `mobile/android/app/google-services.json`에 배치합니다.

### (4) AAB (Android App Bundle) 빌드
```bash
cd mobile
npm run build:android
```
빌드 산출물: `mobile/android/app/build/outputs/bundle/release/app-release.aab`

### (5) Google Play Console 등록 체크리스트
1. **앱 대시보드 생성**: 이름 `BEAM`, 기본 언어 `한국어`
2. **개인정보 보호 설문 (Data Safety)**:
   - 개인 식별 정보: 이름, 전화번호, 이메일 (계정 생성 및 메시징 목적)
   - 기기 식별자: FCM 푸시 알림 발송 목적
   - 제3자 공유: 없음 (Google Translate/FCM은 서비스 처리 위탁)
3. **사용자 생성 콘텐츠 (UGC) 선언**:
   - 메시지 신고 및 차단 기능이 탑재되어 있음을 명시
4. **프로덕션 또는 비공개 테스트 트랙**에 `app-release.aab` 업로드 후 검토 제출

---

## 3. iOS 릴리스 빌드 및 Apple App Store 제출

### (1) Firebase `GoogleService-Info.plist` 배치
Firebase 콘솔에서 iOS 앱(`com.beam.chat`)을 등록하고 다운로드한 `GoogleService-Info.plist`를 `mobile/ios/BEAM/GoogleService-Info.plist`에 추가합니다.

### (2) CocoaPods 의존성 설치
```bash
cd mobile/ios
pod install
```

### (3) Xcode에서 아카이브(Archive) 생성
1. Xcode로 `mobile/ios/BEAM.xcworkspace`를 엽니다.
2. 타깃 `BEAM`의 **Signing & Capabilities**에서 본인의 Apple Developer Team을 선택합니다.
3. 다음 Capabilities가 활성화되어 있는지 확인합니다:
   - **Push Notifications**
   - **Background Modes** -> `Remote notifications` 체크
4. 빌드 타깃을 `Any iOS Device (arm64)`로 변경한 후 **Product > Archive**를 실행합니다.
5. Organizer 창이 열리면 **Distribute App > App Store Connect**를 선택하여 업로드합니다.

### (4) Apple 심사 대응 필수 가이드 (리젝 방지)
- **Guideline 5.1.1(v) - 계정 삭제**:
  - 심사관에게 계정 삭제 위치 명시: "Settings > Account > Delete Account (설정 > 계정 > 회원 탈퇴)"
- **Guideline 1.2 - UGC(사용자 생성 콘텐츠)**:
  - 이용약관(EULA)에 비방 및 유해 콘텐츠 금지 명시 (설정 화면에서 열람 가능)
  - 대화방에서 메시지를 길게 눌러(Long Press) 즉시 **신고(Report)** 가능
  - 상대방 프로필에서 즉시 **차단(Block)** 가능
- **심사용 데모 계정 제공**:
  - App Store Connect "App Review Information" 메모 란에 심사관 전용 테스트 계정(예: `reviewer@beam.chat` / 비밀번호)을 반드시 기재합니다.

---

## 4. 백엔드 및 인프라 프로덕션 배포 체크리스트

1. **환경 변수 검증 (`deploy/macmini/.env`)**:
   - `JWT_SECRET`: 256비트 이상의 강력한 비밀키 설정 (`openssl rand -base64 48`)
   - `PUBLIC_DOMAIN`: 실제 연결할 외부 도메인 (예: `chat.yourdomain.com`)
   - `POSTGRES_PASSWORD`: 안전한 DB 비밀번호
   - `FIREBASE_CREDENTIALS`: FCM 발송용 Firebase 서비스 계정 키 json 경로
2. **웹 프론트엔드 배포**:
   ```bash
   cd deploy/macmini
   ./web-deploy.sh
   ```
3. **전체 스택 상태 점검**:
   ```bash
   cd deploy/macmini
   ./health-check.sh
   ```
