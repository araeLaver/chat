package com.beam;

import com.beam.exception.AuthenticationException;
import com.beam.exception.ErrorCode;
import com.beam.exception.UserException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.beam.dto.AnonymousRegisterRequest;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private EmailService emailService;

    @Autowired
    private AuthRateLimiter authRateLimiter;

    @Autowired(required = false)
    private DeviceTokenRepository deviceTokenRepository;

    @Value("${app.user.username-prefix:user_}")
    private String usernamePrefix;

    @Transactional
    public AuthResponse register(AuthRequest request) {
        if (userRepository.findByUsername(request.getUsername()).isPresent()) {
            throw UserException.usernameExists(request.getUsername());
        }

        if (request.getEmail() == null || request.getEmail().isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }

        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw UserException.emailExists(request.getEmail());
        }

        String phoneNumber = request.getPhoneNumber();
        if (phoneNumber == null || phoneNumber.isBlank()) {
            phoneNumber = usernamePrefix + System.currentTimeMillis();
        }

        String verificationCode = VerificationCodeGenerator.generate();

        UserEntity user = UserEntity.builder()
                .username(request.getUsername())
                .password(passwordEncoder.encode(request.getPassword()))
                .email(request.getEmail())
                .phoneNumber(phoneNumber)
                .displayName(request.getDisplayName() != null ? request.getDisplayName() : request.getUsername())
                .isActive(false)
                .isPhoneVerified(false)
                .build();

        user.setVerificationCode(verificationCode);
        user.setVerificationCodeExpiresAt(LocalDateTime.now().plusMinutes(5));
        user = userRepository.save(user);

        emailService.sendVerificationEmail(request.getEmail(), verificationCode);

        return AuthResponse.builder()
                .username(user.getUsername())
                .userId(user.getId())
                .displayName(user.getDisplayName())
                .email(user.getEmail())
                .message("Verification code sent to email")
                .emailVerified(false)
                .build();
    }

    /**
     * 익명 회원가입 - 이메일/전화번호 없이 가입
     */
    @Transactional
    public AuthResponse registerAnonymous(AnonymousRegisterRequest request) {
        if (userRepository.findByUsername(request.getUsername()).isPresent()) {
            throw UserException.usernameExists(request.getUsername());
        }

        // 고유한 placeholder 생성 (unique constraint 회피)
        String placeholder = "anon_" + UUID.randomUUID().toString().substring(0, 8);

        UserEntity user = UserEntity.builder()
                .username(request.getUsername())
                .password(passwordEncoder.encode(request.getPassword()))
                .phoneNumber(placeholder)
                .email(null)
                .displayName(request.getDisplayName() != null ? request.getDisplayName() : request.getUsername())
                .preferredLanguage(request.getPreferredLanguage() != null ? request.getPreferredLanguage() : "ko")
                .isActive(true)  // 이메일 인증 불필요
                .isPhoneVerified(false)
                .isAnonymous(true)
                .build();

        user = userRepository.save(user);

        String token = jwtUtil.generateToken(user.getUsername(), user.getId());

        logger.info("익명 회원가입 성공 - 사용자: {}", user.getUsername());

        return AuthResponse.builder()
                .token(token)
                .username(user.getUsername())
                .userId(user.getId())
                .displayName(user.getDisplayName())
                .message("Anonymous registration successful")
                .build();
    }

    @Transactional
    public AuthResponse login(AuthRequest request, String ipAddress) {
        // Rate Limiting 체크
        authRateLimiter.checkLoginAttempt(ipAddress);

        UserEntity user = userRepository.findByUsername(request.getUsername()).orElse(null);

        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            authRateLimiter.recordLoginFailure(ipAddress);
            logger.warn("로그인 실패 - IP: {}, 사용자: {}", ipAddress, request.getUsername());
            throw AuthenticationException.invalidCredentials();
        }

        if (Boolean.TRUE.equals(user.getIsDeleted())) {
            authRateLimiter.recordLoginFailure(ipAddress);
            logger.warn("탈퇴한 사용자 로그인 시도 - IP: {}, 사용자: {}", ipAddress, request.getUsername());
            throw new AuthenticationException(ErrorCode.AUTH_ACCOUNT_DISABLED, "탈퇴 처리된 계정입니다.");
        }

        if (!user.getIsActive()) {
            throw AuthenticationException.accountDisabled();
        }

        // 로그인 성공 - 실패 기록 초기화
        authRateLimiter.recordLoginSuccess(ipAddress);

        user.setLastSeen(LocalDateTime.now());
        user.setIsOnline(true);
        userRepository.save(user);

        String token = jwtUtil.generateToken(user.getUsername(), user.getId());

        logger.info("로그인 성공 - 사용자: {}, IP: {}", user.getUsername(), ipAddress);

        return AuthResponse.builder()
                .token(token)
                .username(user.getUsername())
                .userId(user.getId())
                .displayName(user.getDisplayName())
                .phoneNumber(user.getPhoneNumber())
                .message("Login successful")
                .build();
    }

    /**
     * 기존 login 메서드 호환성 유지
     * @deprecated Use login(AuthRequest, String) instead
     */
    @Deprecated
    @Transactional
    public AuthResponse login(AuthRequest request) {
        return login(request, "unknown");
    }

    @Transactional
    public void logout(Long userId) {
        Optional<UserEntity> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            UserEntity user = userOpt.get();
            user.setIsOnline(false);
            user.setLastSeen(LocalDateTime.now());
            userRepository.save(user);
        }
    }

    @Transactional
    public String sendVerificationCode(String phoneNumber) {
        UserEntity user = userRepository.findByPhoneNumber(phoneNumber)
                .orElseThrow(() -> UserException.notFoundByEmail(phoneNumber));

        String code = VerificationCodeGenerator.generate();

        user.setVerificationCode(code);
        user.setVerificationCodeExpiresAt(LocalDateTime.now().plusMinutes(5));
        userRepository.save(user);

        logger.info("Verification code sent to phone: {}", maskPhoneNumber(phoneNumber));

        return "Verification code sent";
    }

    @Transactional
    public boolean verifyPhoneNumber(String phoneNumber, String code) {
        UserEntity user = userRepository.findByPhoneNumber(phoneNumber)
                .orElseThrow(() -> UserException.notFoundByEmail(phoneNumber));

        if (user.getVerificationCode() == null ||
            !user.getVerificationCode().equals(code)) {
            return false;
        }

        if (user.getVerificationCodeExpiresAt().isBefore(LocalDateTime.now())) {
            return false;
        }

        user.setIsPhoneVerified(true);
        user.setVerificationCode(null);
        user.setVerificationCodeExpiresAt(null);
        userRepository.save(user);

        return true;
    }

    @Transactional
    public AuthResponse verifyEmail(String email, String code) {
        // Rate Limiting 체크
        authRateLimiter.checkVerifyCodeAttempt(email);

        UserEntity user = userRepository.findByEmail(email)
                .orElseThrow(() -> UserException.notFoundByEmail(email));

        if (user.getVerificationCode() == null ||
            !user.getVerificationCode().equals(code)) {
            authRateLimiter.recordVerifyCodeFailure(email);
            throw AuthenticationException.verificationFailed();
        }

        if (user.getVerificationCodeExpiresAt().isBefore(LocalDateTime.now())) {
            throw AuthenticationException.verificationExpired();
        }

        // 성공 - Rate Limit 초기화
        authRateLimiter.recordVerifyCodeSuccess(email);

        user.setIsActive(true);
        user.setVerificationCode(null);
        user.setVerificationCodeExpiresAt(null);
        userRepository.save(user);

        String token = jwtUtil.generateToken(user.getUsername(), user.getId());

        return AuthResponse.builder()
                .token(token)
                .username(user.getUsername())
                .userId(user.getId())
                .displayName(user.getDisplayName())
                .email(user.getEmail())
                .emailVerified(true)
                .message("Email verified successfully")
                .build();
    }

    @Transactional
    public void resendVerificationEmail(String email) {
        UserEntity user = userRepository.findByEmail(email)
                .orElseThrow(() -> UserException.notFoundByEmail(email));

        if (user.getIsActive()) {
            throw new IllegalArgumentException("Email already verified");
        }

        String verificationCode = VerificationCodeGenerator.generate();
        user.setVerificationCode(verificationCode);
        user.setVerificationCodeExpiresAt(LocalDateTime.now().plusMinutes(5));
        userRepository.save(user);

        emailService.sendVerificationEmail(email, verificationCode);
    }

    /**
     * 회원 탈퇴 (계정 삭제) - Apple 5.1.1(v) 및 Google Play 규정 준수
     * 개인정보 파기 및 익명화 처리, 활성 세션/토큰 무효화
     */
    @Transactional
    public void deleteAccount(Long userId) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> UserException.notFound(userId));

        if (Boolean.TRUE.equals(user.getIsDeleted())) {
            throw new IllegalArgumentException("이미 탈퇴 처리된 계정입니다.");
        }

        logger.info("회원 탈퇴 처리 시작 - ID: {}, Username: {}", userId, user.getUsername());

        // 1. 디바이스 토큰 비활성화/삭제
        if (deviceTokenRepository != null) {
            try {
                deviceTokenRepository.deactivateAllByUserId(userId);
            } catch (Exception e) {
                logger.warn("디바이스 토큰 정리 중 오류 (무시됨): {}", e.getMessage());
            }
        }

        // 2. 계정 상태 변경 및 개인정보 익명화 처리
        user.setIsDeleted(true);
        user.setDeletedAt(LocalDateTime.now());
        user.setIsActive(false);
        user.setIsOnline(false);
        user.setDisplayName("탈퇴한 사용자");
        user.setStatusMessage("");
        user.setProfileImage(null);

        // 유니크 제약조건 충돌 방지 및 개인정보 파기
        long timestamp = System.currentTimeMillis();
        user.setEmail("deleted_" + userId + "_" + timestamp + "@beam.local");
        user.setPhoneNumber("del_" + userId + "_" + timestamp);

        userRepository.save(user);

        logger.info("회원 탈퇴 완료 - User ID: {}", userId);
    }

    /**
     * 전화번호 마스킹 (로깅용)
     * 예: 010-1234-5678 -> 010-****-5678
     */
    private String maskPhoneNumber(String phoneNumber) {
        if (phoneNumber == null || phoneNumber.length() < 4) {
            return "***";
        }
        int length = phoneNumber.length();
        if (length <= 7) {
            return phoneNumber.substring(0, 3) + "****";
        }
        return phoneNumber.substring(0, 3) + "-****-" + phoneNumber.substring(length - 4);
    }
}