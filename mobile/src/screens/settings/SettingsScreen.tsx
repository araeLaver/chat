import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
} from 'react-native';
import {useAuthStore} from '../../stores/authStore';
import {devicesApi, authApi} from '../../api';
import {Avatar} from '../../components/common/Avatar';

export function SettingsScreen() {
  const {user, logout, themeMode, toggleTheme} = useAuthStore();
  const [pushEnabled, setPushEnabled] = useState(true);
  const [messagePreview, setMessagePreview] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const prefs = await devicesApi.getNotificationPreferences();
      setPushEnabled(prefs.pushEnabled);
      setMessagePreview(prefs.messagePreview);
      setSoundEnabled(prefs.soundEnabled);
    } catch (error) {
      console.error('Failed to load preferences:', error);
    }
  };

  const updatePreference = async (
    key: string,
    value: boolean,
    setter: (value: boolean) => void,
  ) => {
    setter(value);
    try {
      await devicesApi.updateNotificationPreferences({[key]: value});
    } catch (error) {
      setter(!value); // Revert on error
      console.error('Failed to update preference:', error);
    }
  };

  const handleLogout = () => {
    Alert.alert('로그아웃', '정말 로그아웃 하시겠습니까?', [
      {text: '취소', style: 'cancel'},
      {
        text: '로그아웃',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      '회원 탈퇴',
      '정말로 탈퇴하시겠습니까? 모든 개인식별 정보 및 세션이 즉시 삭제되며 복구할 수 없습니다.',
      [
        {text: '취소', style: 'cancel'},
        {
          text: '탈퇴하기',
          style: 'destructive',
          onPress: async () => {
            try {
              await authApi.deleteAccount();
              Alert.alert('탈퇴 완료', '회원 탈퇴가 완료되었습니다.');
              logout();
            } catch (error) {
              Alert.alert('오류', '탈퇴 처리 중 문제가 발생했습니다. 다시 시도해 주세요.');
            }
          },
        },
      ],
    );
  };

  const showTerms = () => {
    Alert.alert(
      '서비스 이용약관',
      'BEAM 메신저는 안전한 커뮤니케이션을 지향하며, 불법 유해 콘텐츠 게시 및 비방 행위를 엄격히 금지합니다. 위반 시 계정이 정지될 수 있습니다.',
      [{text: '확인'}],
    );
  };

  const showPrivacy = () => {
    Alert.alert(
      '개인정보처리방침',
      '수집 항목: 아이디, 암호화된 비밀번호, 이메일, 단말기 토큰(푸시용)\n보유 기간: 회원 탈퇴 시 즉시 파기 및 익명화 처리됩니다.',
      [{text: '확인'}],
    );
  };

  const renderSection = (title: string, children: React.ReactNode) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );

  const renderSwitchRow = (
    label: string,
    value: boolean,
    onValueChange: (value: boolean) => void,
  ) => (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{false: '#D0DCE5', true: '#24A1DE'}}
        thumbColor={value ? '#FFFFFF' : '#f4f3f4'}
      />
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Profile Section */}
      <View style={styles.profileSection}>
        <Avatar name={user?.username || 'User'} size={80} />
        <Text style={styles.profileName}>
          {user?.displayName || user?.username}
        </Text>
        {user?.email && <Text style={styles.profileEmail}>{user.email}</Text>}
      </View>

      {/* Notification Settings */}
      {renderSection(
        '알림 설정',
        <>
          {renderSwitchRow('푸시 알림', pushEnabled, value =>
            updatePreference('pushEnabled', value, setPushEnabled),
          )}
          {renderSwitchRow('메시지 미리보기', messagePreview, value =>
            updatePreference('messagePreview', value, setMessagePreview),
          )}
          {renderSwitchRow('알림 소리', soundEnabled, value =>
            updatePreference('soundEnabled', value, setSoundEnabled),
          )}
        </>,
      )}

      {/* Display Settings */}
      {renderSection(
        '화면 설정',
        <>
          {renderSwitchRow('다크 모드', themeMode === 'dark', toggleTheme)}
        </>,
      )}

      {/* Policy & Terms */}
      {renderSection(
        '약관 및 정책',
        <>
          <TouchableOpacity style={styles.row} onPress={showTerms}>
            <Text style={styles.rowLabel}>서비스 이용약관</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={showPrivacy}>
            <Text style={styles.rowLabel}>개인정보처리방침</Text>
          </TouchableOpacity>
        </>,
      )}

      {/* Account Actions */}
      {renderSection(
        '계정',
        <>
          <TouchableOpacity style={styles.row} onPress={handleLogout}>
            <Text style={styles.logoutText}>로그아웃</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={handleDeleteAccount}>
            <Text style={styles.deleteAccountText}>회원 탈퇴</Text>
          </TouchableOpacity>
        </>,
      )}

      {/* App Info */}
      <View style={styles.appInfo}>
        <Text style={styles.appVersion}>BEAM v1.0.0</Text>
        <Text style={styles.appCopyright}>Secure Global Messenger</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F4F8',
  },
  profileSection: {
    backgroundColor: '#24A1DE',
    paddingVertical: 32,
    alignItems: 'center',
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 12,
  },
  profileEmail: {
    fontSize: 14,
    color: '#E3F2FD',
    marginTop: 4,
  },
  section: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 12,
    color: '#999',
    paddingHorizontal: 16,
    paddingVertical: 8,
    textTransform: 'uppercase',
  },
  sectionContent: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  rowLabel: {
    fontSize: 16,
    color: '#333',
  },
  logoutText: {
    fontSize: 16,
    color: '#FF3B30',
  },
  deleteAccountText: {
    fontSize: 16,
    color: '#999',
  },
  appInfo: {
    padding: 32,
    alignItems: 'center',
  },
  appVersion: {
    fontSize: 14,
    color: '#999',
  },
  appCopyright: {
    fontSize: 12,
    color: '#ccc',
    marginTop: 4,
  },
});
