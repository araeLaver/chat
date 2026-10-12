import React from 'react';
import { Box, Chip, Menu, MenuItem, ListItemIcon, ListItemText } from '@mui/material';
import {
  AccountBalanceWallet,
  ContentCopy,
  CalendarMonth,
  Place,
  OpenInNew,
} from '@mui/icons-material';
import { parseSmartPills, type BankAccountInfo, type ScheduleInfo, type LocationInfo } from '../../utils/smartParser';
import { showSuccess } from '../../stores/notificationStore';

interface ContextPillsProps {
  content: string;
}

export const ContextPills: React.FC<ContextPillsProps> = ({ content }) => {
  const pills = React.useMemo(() => parseSmartPills(content), [content]);

  // 지도 선택 메뉴 상태
  const [mapAnchorEl, setMapAnchorEl] = React.useState<null | HTMLElement>(null);
  const [selectedLocation, setSelectedLocation] = React.useState<LocationInfo | null>(null);

  if (pills.accounts.length === 0 && pills.schedules.length === 0 && pills.locations.length === 0) {
    return null;
  }

  const handleCopyAccount = (acc: BankAccountInfo, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`${acc.bankName} ${acc.accountNumber}`);
    showSuccess(`${acc.bankName} 계좌번호가 복사되었습니다!`);
  };

  const handleTossSend = (acc: BankAccountInfo, e: React.MouseEvent) => {
    e.stopPropagation();
    // 토스 앱 딥링크 (모바일) & 웹 fallback
    const amountParam = acc.amount ? `&amount=${acc.amount}` : '';
    const tossAppUrl = `supertoss://send?bank=${encodeURIComponent(acc.bankName)}&accountNo=${acc.accountNumber}${amountParam}`;
    
    // 모바일/웹 시도
    window.location.href = tossAppUrl;
    // fallback 토스트
    setTimeout(() => {
      navigator.clipboard.writeText(`${acc.bankName} ${acc.accountNumber}`);
      showSuccess(`토스 앱 연결 시도 완료 (계좌 복사됨: ${acc.bankName} ${acc.accountNumber})`);
    }, 500);
  };

  const handleScheduleClick = (sch: ScheduleInfo, e: React.MouseEvent) => {
    e.stopPropagation();
    if (sch.googleCalendarUrl) {
      window.open(sch.googleCalendarUrl, '_blank', 'noopener,noreferrer');
      showSuccess('Google 캘린더 등록 창이 열렸습니다.');
    }
  };

  const handleMapMenuOpen = (loc: LocationInfo, e: React.MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    setSelectedLocation(loc);
    setMapAnchorEl(e.currentTarget);
  };

  const handleMapMenuClose = () => {
    setMapAnchorEl(null);
    setSelectedLocation(null);
  };

  const openMapUrl = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
    handleMapMenuClose();
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 0.6,
        mt: 0.75,
        pt: 0.5,
        borderTop: '1px dashed rgba(255,255,255,0.15)',
      }}
    >
      {/* 1. 계좌 & 토스 송금 알약 */}
      {pills.accounts.map((acc, idx) => (
        <React.Fragment key={`acc-${idx}`}>
          <Chip
            size="small"
            icon={<AccountBalanceWallet sx={{ fontSize: '14px !important' }} />}
            label={acc.amount ? `💸 토스 송금 (${acc.formattedAmount})` : '💸 토스 송금'}
            onClick={(e) => handleTossSend(acc, e)}
            sx={{
              height: 24,
              fontSize: '0.72rem',
              fontWeight: 600,
              bgcolor: 'rgba(0, 100, 255, 0.18)',
              color: '#0064ff',
              border: '1px solid rgba(0, 100, 255, 0.35)',
              '&:hover': { bgcolor: 'rgba(0, 100, 255, 0.3)' },
            }}
          />
          <Chip
            size="small"
            icon={<ContentCopy sx={{ fontSize: '13px !important' }} />}
            label={`📋 ${acc.bankName} 복사`}
            onClick={(e) => handleCopyAccount(acc, e)}
            sx={{
              height: 24,
              fontSize: '0.72rem',
              bgcolor: 'rgba(255, 255, 255, 0.12)',
              '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.22)' },
            }}
          />
        </React.Fragment>
      ))}

      {/* 2. 일정 알약 */}
      {pills.schedules.map((sch, idx) => (
        <Chip
          key={`sch-${idx}`}
          size="small"
          icon={<CalendarMonth sx={{ fontSize: '14px !important' }} />}
          label={`📅 캘린더 등록 (${sch.rawText})`}
          onClick={(e) => handleScheduleClick(sch, e)}
          sx={{
            height: 24,
            fontSize: '0.72rem',
            fontWeight: 600,
            bgcolor: 'rgba(235, 87, 87, 0.18)',
            color: '#eb5757',
            border: '1px solid rgba(235, 87, 87, 0.35)',
            '&:hover': { bgcolor: 'rgba(235, 87, 87, 0.3)' },
          }}
        />
      ))}

      {/* 3. 장소 알약 */}
      {pills.locations.map((loc, idx) => (
        <Chip
          key={`loc-${idx}`}
          size="small"
          icon={<Place sx={{ fontSize: '14px !important' }} />}
          label={`🗺️ 지도 (${loc.name})`}
          onClick={(e) => handleMapMenuOpen(loc, e)}
          sx={{
            height: 24,
            fontSize: '0.72rem',
            fontWeight: 600,
            bgcolor: 'rgba(46, 204, 113, 0.18)',
            color: '#2ecc71',
            border: '1px solid rgba(46, 204, 113, 0.35)',
            '&:hover': { bgcolor: 'rgba(46, 204, 113, 0.3)' },
          }}
        />
      ))}

      {/* 지도 선택 팝오버 메뉴 */}
      <Menu
        anchorEl={mapAnchorEl}
        open={Boolean(mapAnchorEl)}
        onClose={handleMapMenuClose}
        slotProps={{
          paper: {
            sx: {
              bgcolor: 'background.paper',
              borderRadius: 2,
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            },
          },
        }}
      >
        {selectedLocation && (
          <>
            <MenuItem onClick={() => openMapUrl(selectedLocation.naverMapUrl)}>
              <ListItemIcon><OpenInNew fontSize="small" /></ListItemIcon>
              <ListItemText primary="네이버 지도 열기" />
            </MenuItem>
            <MenuItem onClick={() => openMapUrl(selectedLocation.kakaoMapUrl)}>
              <ListItemIcon><OpenInNew fontSize="small" /></ListItemIcon>
              <ListItemText primary="카카오맵 열기" />
            </MenuItem>
            <MenuItem onClick={() => openMapUrl(selectedLocation.googleMapUrl)}>
              <ListItemIcon><OpenInNew fontSize="small" /></ListItemIcon>
              <ListItemText primary="Google 지도 열기" />
            </MenuItem>
          </>
        )}
      </Menu>
    </Box>
  );
};
