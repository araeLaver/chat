/**
 * smartParser.ts (Mobile)
 * React Native 모바일 환경에서 계좌번호, 금액, 일정, 장소를 자동 감지하여
 * 토스 송금, 지도 앱, 캘린더 연동을 지원하는 유틸리티
 */

import { Linking, Alert, Clipboard } from 'react-native';

export interface BankAccountInfo {
  bankName: string;
  accountNumber: string;
  amount?: number;
  formattedAmount?: string;
  rawText: string;
}

export interface ScheduleInfo {
  title: string;
  dateStr: string;
  timeStr?: string;
  rawText: string;
  googleCalendarUrl?: string;
}

export interface LocationInfo {
  name: string;
  naverMapUrl: string;
  kakaoMapUrl: string;
  googleMapUrl: string;
  rawText: string;
}

export interface SmartPillsData {
  accounts: BankAccountInfo[];
  schedules: ScheduleInfo[];
  locations: LocationInfo[];
}

const KOREAN_BANKS = [
  '국민', 'KB', '신한', '우리', '하나', '농협', 'NH', '기업', 'IBK',
  '카카오뱅크', '카카오', '토스뱅크', '토스', '케이뱅크', '새마을금고', '새마을',
  '우체국', '신협', '수협', 'SC제일', '씨티', '대구', '부산', '경남', '광주', '전북', '제주'
];

function parseAmount(text: string): { amount: number; formattedAmount: string } | undefined {
  const manWonMatch = text.match(/(\d+)\s*만\s*(\d+)?\s*(천)?\s*원?/);
  if (manWonMatch) {
    const man = parseInt(manWonMatch[1], 10) * 10000;
    const rest = manWonMatch[2] ? parseInt(manWonMatch[2], 10) * (manWonMatch[3] ? 1000 : 1) : 0;
    const total = man + rest;
    return { amount: total, formattedAmount: `${total.toLocaleString()}원` };
  }

  const wonMatch = text.match(/([0-9,]+)\s*원/);
  if (wonMatch) {
    const num = parseInt(wonMatch[1].replace(/,/g, ''), 10);
    if (!isNaN(num) && num > 0) {
      return { amount: num, formattedAmount: `${num.toLocaleString()}원` };
    }
  }

  return undefined;
}

export function extractBankAccounts(text: string): BankAccountInfo[] {
  const results: BankAccountInfo[] = [];
  const bankRegex = new RegExp(`(${KOREAN_BANKS.join('|')})(?:은행|뱅크)?`, 'gi');
  const accountRegex = /\b(\d{3,6}[-\s]?\d{2,6}[-\s]?\d{3,8})\b/g;

  let bankMatch: RegExpExecArray | null;
  while ((bankMatch = bankRegex.exec(text)) !== null) {
    const bankName = bankMatch[1];
    const searchSubstr = text.slice(Math.max(0, bankMatch.index - 30), Math.min(text.length, bankMatch.index + 80));

    let accMatch: RegExpExecArray | null;
    accountRegex.lastIndex = 0;
    if ((accMatch = accountRegex.exec(searchSubstr)) !== null) {
      const accountNumber = accMatch[1].replace(/\s+/g, '');
      const digitsOnly = accountNumber.replace(/\D/g, '');
      if (digitsOnly.length >= 9 && !digitsOnly.startsWith('010')) {
        const amountInfo = parseAmount(text);
        const exists = results.some(r => r.accountNumber === accountNumber);
        if (!exists) {
          results.push({
            bankName,
            accountNumber,
            amount: amountInfo?.amount,
            formattedAmount: amountInfo?.formattedAmount,
            rawText: `${bankName} ${accountNumber}${amountInfo?.formattedAmount ? ` (${amountInfo.formattedAmount})` : ''}`,
          });
        }
      }
    }
  }

  return results;
}

export function extractSchedules(text: string): ScheduleInfo[] {
  const results: ScheduleInfo[] = [];
  const scheduleRegex = /(오늘|내일|모레|(?:이번주|다음주)?\s*(?:월|화|수|목|금|토|일)요일|\d{1,2}월\s*\d{1,2}일)\s*(?:오전|오후|저녁|점심|아침)?\s*(\d{1,2}(?::\d{2}|시(?:\s*\d{1,2}분)?))/g;

  let match: RegExpExecArray | null;
  while ((match = scheduleRegex.exec(text)) !== null) {
    const rawText = match[0].trim();
    const dateStr = match[1];
    const timeStr = match[2];

    const title = encodeURIComponent(`약속 (${rawText})`);
    const details = encodeURIComponent(`BEAM 메신저 스마트 일정: "${text.substring(0, 80)}"`);
    const gCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}`;

    results.push({
      title: `약속: ${rawText}`,
      dateStr,
      timeStr,
      rawText,
      googleCalendarUrl: gCalUrl,
    });
  }

  return results;
}

export function extractLocations(text: string): LocationInfo[] {
  const results: LocationInfo[] = [];
  const locRegex = /([가-힣A-Za-z0-9]+역(?:\s*\d+번\s*출구)?|[가-힣]+(?:구|동|로|길)\s*\d+(?:-\d+)?|[가-힣A-Za-z0-9]+(?:스타벅스|맥도날드|CGV|메가박스|올리브영|카페|식당|호텔|빌딩|타워|센터)(?:\s*[가-힣A-Za-z0-9]+점)?)/g;

  let match: RegExpExecArray | null;
  while ((match = locRegex.exec(text)) !== null) {
    const locName = match[0].trim();
    if (locName.length >= 2 && !['오늘역', '내일역'].includes(locName)) {
      const encoded = encodeURIComponent(locName);
      results.push({
        name: locName,
        naverMapUrl: `nmap://search?query=${encoded}`,
        kakaoMapUrl: `kakaomap://search?q=${encoded}`,
        googleMapUrl: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
        rawText: locName,
      });
    }
  }

  return results;
}

export function parseSmartPills(text: string): SmartPillsData {
  if (!text || text.length < 3) {
    return { accounts: [], schedules: [], locations: [] };
  }

  return {
    accounts: extractBankAccounts(text),
    schedules: extractSchedules(text),
    locations: extractLocations(text),
  };
}

/**
 * 모바일 토스 딥링크 송금 실행
 */
export async function openTossSend(acc: BankAccountInfo) {
  const amountParam = acc.amount ? `&amount=${acc.amount}` : '';
  const tossUrl = `supertoss://send?bank=${encodeURIComponent(acc.bankName)}&accountNo=${acc.accountNumber}${amountParam}`;

  try {
    const canOpen = await Linking.canOpenURL(tossUrl);
    if (canOpen) {
      await Linking.openURL(tossUrl);
    } else {
      Clipboard.setString(`${acc.bankName} ${acc.accountNumber}`);
      Alert.alert(
        '토스 송금 안내',
        `${acc.bankName} ${acc.accountNumber} 계좌번호가 복사되었습니다.\n토스 또는 은행 앱을 열어 송금해주세요.`
      );
    }
  } catch {
    Clipboard.setString(`${acc.bankName} ${acc.accountNumber}`);
    Alert.alert('계좌 복사 완료', `${acc.bankName} ${acc.accountNumber} 복사됨`);
  }
}
