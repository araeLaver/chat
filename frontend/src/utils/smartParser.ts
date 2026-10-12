/**
 * smartParser.ts
 * 메시지 본문에서 계좌번호, 금액, 일정, 장소 정보를 자동으로 감지하여
 * 원클릭 스마트 액션을 실행할 수 있는 메타데이터를 추출합니다.
 */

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
  startDate?: Date;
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

/**
 * 텍스트에서 금액 파싱 (예: "3만원", "50,000원", "15000원")
 */
function parseAmount(text: string): { amount: number; formattedAmount: string } | undefined {
  // 1) 3만원, 5만5천원 형태
  const manWonMatch = text.match(/(\d+)\s*만\s*(\d+)?\s*(천)?\s*원?/);
  if (manWonMatch) {
    const man = parseInt(manWonMatch[1], 10) * 10000;
    const rest = manWonMatch[2] ? parseInt(manWonMatch[2], 10) * (manWonMatch[3] ? 1000 : 1) : 0;
    const total = man + rest;
    return { amount: total, formattedAmount: `${total.toLocaleString()}원` };
  }

  // 2) 50,000원 또는 50000원 형태
  const wonMatch = text.match(/([0-9,]+)\s*원/);
  if (wonMatch) {
    const num = parseInt(wonMatch[1].replace(/,/g, ''), 10);
    if (!isNaN(num) && num > 0) {
      return { amount: num, formattedAmount: `${num.toLocaleString()}원` };
    }
  }

  return undefined;
}

/**
 * 은행 및 계좌번호 추출
 */
export function extractBankAccounts(text: string): BankAccountInfo[] {
  const results: BankAccountInfo[] = [];
  const bankRegex = new RegExp(`(${KOREAN_BANKS.join('|')})(?:은행|뱅크)?`, 'gi');

  // 계좌번호 패턴: 10~16자리 숫자, 중간 하이픈 포함 가능
  const accountRegex = /\b(\d{3,6}[-\s]?\d{2,6}[-\s]?\d{3,8})\b/g;

  let bankMatch: RegExpExecArray | null;
  while ((bankMatch = bankRegex.exec(text)) !== null) {
    const bankName = bankMatch[1];
    const searchSubstr = text.slice(Math.max(0, bankMatch.index - 30), Math.min(text.length, bankMatch.index + 80));

    let accMatch: RegExpExecArray | null;
    accountRegex.lastIndex = 0;
    if ((accMatch = accountRegex.exec(searchSubstr)) !== null) {
      const accountNumber = accMatch[1].replace(/\s+/g, '');
      // 계좌번호는 최소 9자리 이상 (전화번호 010-XXXX-XXXX 오인 방지)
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

/**
 * 일정/시간 추출
 */
export function extractSchedules(text: string): ScheduleInfo[] {
  const results: ScheduleInfo[] = [];

  // 날짜/시간 정규식: "내일 3시", "오늘 저녁 7시", "10월 15일 오후 2시", "금요일 18:00"
  const scheduleRegex = /(오늘|내일|모레|(?:이번주|다음주)?\s*(?:월|화|수|목|금|토|일)요일|\d{1,2}월\s*\d{1,2}일)\s*(?:오전|오후|저녁|점심|아침)?\s*(\d{1,2}(?::\d{2}|시(?:\s*\d{1,2}분)?))/g;

  let match: RegExpExecArray | null;
  while ((match = scheduleRegex.exec(text)) !== null) {
    const rawText = match[0].trim();
    const dateStr = match[1];
    const timeStr = match[2];

    // 기본 구글 캘린더 링크 생성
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

/**
 * 장소/약속 장소 추출
 */
export function extractLocations(text: string): LocationInfo[] {
  const results: LocationInfo[] = [];

  // 장소 패턴:
  // 1) ~역 ~번 출구 (예: 강남역 11번 출구)
  // 2) ~구 ~동 / ~로 ~길
  // 3) 특정 프랜차이즈/랜드마크 (스타벅스 OO점, CGV OO점 등)
  const locRegex = /([가-힣A-Za-z0-9]+역(?:\s*\d+번\s*출구)?|[가-힣]+(?:구|동|로|길)\s*\d+(?:-\d+)?|[가-힣A-Za-z0-9]+(?:스타벅스|맥도날드|CGV|메가박스|올리브영|카페|식당|호텔|빌딩|타워|센터)(?:\s*[가-힣A-Za-z0-9]+점)?)/g;

  let match: RegExpExecArray | null;
  while ((match = locRegex.exec(text)) !== null) {
    const locName = match[0].trim();
    if (locName.length >= 2 && !['오늘역', '내일역'].includes(locName)) {
      const encoded = encodeURIComponent(locName);
      results.push({
        name: locName,
        naverMapUrl: `https://map.naver.com/v5/search/${encoded}`,
        kakaoMapUrl: `https://map.kakao.com/link/search/${encoded}`,
        googleMapUrl: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
        rawText: locName,
      });
    }
  }

  return results;
}

/**
 * 메시지 텍스트를 분석하여 스마트 필(알약) 정보 반환
 */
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
