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
  const {user, logout} = useAuthStore();
  const [pushEnabled, setPushEnabled] = useState(true);

  useEffect(() => {
    devicesApi
      .getNotificationPreferences()
      .then(prefs => setPushEnabled(prefs.pushEnabled))
      .catch(() => {});
  }, []);

  const handleTogglePush = async (value: boolean) => {
    setPushEnabled(value);
    try {
      await devicesApi.updateNotificationPreferences({pushEnabled: value});
    } catch {
      setPushEnabled(!value);
    }
  };

  const handleLogout = () => {
    Alert.alert('로그아웃', '정말 로그아웃 하시겠습니까?', [
      {text: '취소', style: 'cancel'},
      {text: '로그아웃', style: 'destructive', onPress: logout},
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      '회원 탈퇴',
      '정말로 탈퇴하시겠습니까? 모든 계정 정보와 세션이 즉시 삭제되며 복구할 수 없습니다.',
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
            } catch {
              Alert.alert('오류', '탈퇴 처리 중 문제가 발생했습니다. 다시 시도해 주세요.');
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.profileSection}>
        <Avatar name={user?.displayName || user?.username || 'User'} size={76} />
        <Text style={styles.profileName}>
          {user?.displayName || user?.username || '사용자'}
        </Text>
        {user?.username && (
          <Text style={styles.profileHandle}>@{user.username}</Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>기본 설정</Text>
        <View style={styles.sectionContent}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>알림 받기</Text>
            <Switch
              value={pushEnabled}
              onValueChange={handleTogglePush}
              trackColor={{false: '#CBD5E1', true: '#24A1DE'}}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>약관 및 정책</Text>
        <View style={styles.sectionContent}>
          <TouchableOpacity
            style={styles.row}
            onPress={() =>
              Alert.alert(
                '서비스 이용약관',
                'BEAM 메신저는 안전한 커뮤니케이션을 지향하며, 불법·유해 콘텐츠 게시 및 비방 행위를 금지합니다.',
              )
            }>
            <Text style={styles.rowLabel}>서비스 이용약관</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.row}
            onPress={() =>
              Alert.alert(
                '개인정보처리방침',
                '수집 항목: 아이디, 암호화된 비밀번호, 선택 연락처 정보\n회원 탈퇴 시 즉시 파기됩니다.',
              )
            }>
            <Text style={styles.rowLabel}>개인정보처리방침</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>계정</Text>
        <View style={styles.sectionContent}>
          <TouchableOpacity style={styles.row} onPress={handleLogout}>
            <Text style={styles.logoutText}>로그아웃</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={handleDeleteAccount}>
            <Text style={styles.deleteAccountText}>회원 탈퇴</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.appInfo}>
        <Text style={styles.appVersion}>BEAM v1.0.11</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  profileSection: {
    backgroundColor: '#24A1DE',
    paddingVertical: 28,
    alignItems: 'center',
  },
  profileName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 12,
  },
  profileHandle: {
    fontSize: 14,
    color: '#E0F2FE',
    marginTop: 4,
  },
  section: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sectionContent: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowLabel: {
    fontSize: 16,
    color: '#0F172A',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
  },
  deleteAccountText: {
    fontSize: 15,
    color: '#64748B',
  },
  appInfo: {
    padding: 28,
    alignItems: 'center',
  },
  appVersion: {
    fontSize: 13,
    color: '#94A3B8',
  },
});
