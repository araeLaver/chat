package com.beam;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceAccountDeletionTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private DeviceTokenRepository deviceTokenRepository;

    @InjectMocks
    private AuthService authService;

    private UserEntity user;

    @BeforeEach
    void setUp() {
        user = UserEntity.builder()
                .id(1L)
                .username("testuser")
                .password("encoded_pass")
                .phoneNumber("010-1234-5678")
                .email("test@example.com")
                .displayName("홍길동")
                .statusMessage("상태메시지")
                .profileImage("https://img.com/pic.png")
                .isActive(true)
                .build();
    }

    @Test
    @DisplayName("회원 탈퇴 성공 - 개인정보 익명화 및 토큰 정리 검증")
    void deleteAccount_Success() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userRepository.save(any(UserEntity.class))).thenAnswer(invocation -> invocation.getArgument(0));

        authService.deleteAccount(1L);

        // 검증: 탈퇴 플래그 및 삭제 시간 설정
        assertThat(user.getIsDeleted()).isTrue();
        assertThat(user.getDeletedAt()).isNotNull();
        assertThat(user.getIsActive()).isFalse();
        assertThat(user.getIsOnline()).isFalse();

        // 검증: 개인식별 정보 익명화/마스킹
        assertThat(user.getDisplayName()).isEqualTo("탈퇴한 사용자");
        assertThat(user.getStatusMessage()).isEmpty();
        assertThat(user.getProfileImage()).isNull();
        assertThat(user.getEmail()).startsWith("deleted_1_");
        assertThat(user.getPhoneNumber()).startsWith("del_1_");

        // 검증: 디바이스 토큰 정리
        verify(deviceTokenRepository, times(1)).deactivateAllByUserId(1L);
        verify(userRepository, times(1)).save(user);
    }

    @Test
    @DisplayName("이미 탈퇴한 계정 재탈퇴 시도시 예외 발생")
    void deleteAccount_AlreadyDeleted_ThrowsException() {
        user.setIsDeleted(true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> authService.deleteAccount(1L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("이미 탈퇴 처리된 계정입니다");

        verify(userRepository, never()).save(any());
    }
}
