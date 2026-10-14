import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Clipboard,
  Linking,
} from 'react-native';
import {
  parseSmartPills,
  openTossSend,
  type BankAccountInfo,
  type ScheduleInfo,
  type LocationInfo,
} from '../../utils/smartParser';

interface ContextPillsProps {
  content: string;
}

export const ContextPills: React.FC<ContextPillsProps> = ({ content }) => {
  const pills = useMemo(() => parseSmartPills(content), [content]);

  if (pills.accounts.length === 0 && pills.schedules.length === 0 && pills.locations.length === 0) {
    return null;
  }

  const handleCopyAccount = (acc: BankAccountInfo) => {
    Clipboard.setString(`${acc.bankName} ${acc.accountNumber}`);
    Alert.alert('복사 완료', `${acc.bankName} ${acc.accountNumber} 복사되었습니다.`);
  };

  const handleSchedulePress = (sch: ScheduleInfo) => {
    if (sch.googleCalendarUrl) {
      Linking.openURL(sch.googleCalendarUrl);
    }
  };

  const handleLocationPress = (loc: LocationInfo) => {
    Alert.alert('지도 앱 선택', `${loc.name} 위치를 확인할 지도를 선택하세요.`, [
      {
        text: '네이버 지도',
        onPress: async () => {
          try {
            const can = await Linking.canOpenURL(loc.naverMapUrl);
            if (can) {
              Linking.openURL(loc.naverMapUrl);
            } else {
              Linking.openURL(`https://map.naver.com/v5/search/${encodeURIComponent(loc.name)}`);
            }
          } catch {
            Linking.openURL(`https://map.naver.com/v5/search/${encodeURIComponent(loc.name)}`);
          }
        },
      },
      {
        text: '카카오맵',
        onPress: async () => {
          try {
            const can = await Linking.canOpenURL(loc.kakaoMapUrl);
            if (can) {
              Linking.openURL(loc.kakaoMapUrl);
            } else {
              Linking.openURL(`https://map.kakao.com/link/search/${encodeURIComponent(loc.name)}`);
            }
          } catch {
            Linking.openURL(`https://map.kakao.com/link/search/${encodeURIComponent(loc.name)}`);
          }
        },
      },
      {
        text: 'Google 지도',
        onPress: () => Linking.openURL(loc.googleMapUrl),
      },
      { text: '취소', style: 'cancel' },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* 1. 계좌 & 토스 송금 */}
      {pills.accounts.map((acc, idx) => (
        <React.Fragment key={`acc-${idx}`}>
          <TouchableOpacity
            style={[styles.pill, styles.tossPill]}
            onPress={() => openTossSend(acc)}
            activeOpacity={0.7}
          >
            <Text style={styles.tossPillText}>
              {acc.amount ? `💸 토스 송금 (${acc.formattedAmount})` : '💸 토스 송금'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.pill, styles.neutralPill]}
            onPress={() => handleCopyAccount(acc)}
            activeOpacity={0.7}
          >
            <Text style={styles.neutralPillText}>📋 {acc.bankName} 복사</Text>
          </TouchableOpacity>
        </React.Fragment>
      ))}

      {/* 2. 일정 */}
      {pills.schedules.map((sch, idx) => (
        <TouchableOpacity
          key={`sch-${idx}`}
          style={[styles.pill, styles.schedulePill]}
          onPress={() => handleSchedulePress(sch)}
          activeOpacity={0.7}
        >
          <Text style={styles.schedulePillText}>📅 캘린더 등록 ({sch.rawText})</Text>
        </TouchableOpacity>
      ))}

      {/* 3. 장소 */}
      {pills.locations.map((loc, idx) => (
        <TouchableOpacity
          key={`loc-${idx}`}
          style={[styles.pill, styles.locationPill]}
          onPress={() => handleLocationPress(loc)}
          activeOpacity={0.7}
        >
          <Text style={styles.locationPillText}>🗺️ 지도 ({loc.name})</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tossPill: {
    backgroundColor: 'rgba(0, 100, 255, 0.2)',
    borderColor: 'rgba(0, 100, 255, 0.5)',
  },
  tossPillText: {
    color: '#0064FF',
    fontSize: 11,
    fontWeight: '700',
  },
  neutralPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  neutralPillText: {
    color: '#E0E0E0',
    fontSize: 11,
    fontWeight: '500',
  },
  schedulePill: {
    backgroundColor: 'rgba(235, 87, 87, 0.2)',
    borderColor: 'rgba(235, 87, 87, 0.5)',
  },
  schedulePillText: {
    color: '#EB5757',
    fontSize: 11,
    fontWeight: '700',
  },
  locationPill: {
    backgroundColor: 'rgba(46, 204, 113, 0.2)',
    borderColor: 'rgba(46, 204, 113, 0.5)',
  },
  locationPillText: {
    color: '#2ECC71',
    fontSize: 11,
    fontWeight: '700',
  },
});
