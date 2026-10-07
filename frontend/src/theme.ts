import { createTheme, type ThemeOptions } from '@mui/material/styles';

// Telegram Signature Palette (BEAM Telegram-Alternative Theme)
const telegramColors = {
  blue: '#24A1DE',              // 텔레그램 시그니처 블루
  blueDark: '#1C86BA',          // 다크 블루
  blueLight: '#E3F2FD',         // 라이트 블루
  slateDark: '#17212B',         // 텔레그램 다크 서피스
  slateDeep: '#0E1621',         // 텔레그램 딥 다크 배경
  chatBubbleOwn: '#EEFFDE',     // 내 메시지 배경 (라이트모드 - 텔레그램 시그니처 라이트그린/블루)
  chatBubbleOwnDark: '#2B5278', // 내 메시지 배경 (다크모드 - 텔레그램 딥블루)
  chatBubbleOther: '#FFFFFF',   // 상대 메시지 배경 (라이트모드)
  chatBubbleOtherDark: '#182533', // 상대 메시지 배경 (다크모드)
  chatBackground: '#8E9EAB',    // 채팅방 배경 (라이트모드 슬레이트)
  chatBackgroundDark: '#0E1621', // 채팅방 배경 (다크모드)
  // 하위 호환용 별칭
  yellow: '#24A1DE',
  yellowDark: '#1C86BA',
  yellowLight: '#E3F2FD',
  brown: '#FFFFFF',
};

const kakaoColors = telegramColors;

const baseTheme: ThemeOptions = {
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Noto Sans KR"',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    h1: {
      fontSize: '2.5rem',
      fontWeight: 600,
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 600,
    },
    h3: {
      fontSize: '1.75rem',
      fontWeight: 600,
    },
    h4: {
      fontSize: '1.5rem',
      fontWeight: 500,
    },
    h5: {
      fontSize: '1.25rem',
      fontWeight: 500,
    },
    h6: {
      fontSize: '1rem',
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
          fontWeight: 500,
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: {
          borderRadius: 12,
        },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          fontSize: '1rem',
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          margin: '2px 8px',
          '&.Mui-selected': {
            backgroundColor: 'rgba(36, 161, 222, 0.16)',
          },
        },
      },
    },
  },
};

export const lightTheme = createTheme({
  ...baseTheme,
  palette: {
    mode: 'light',
    primary: {
      main: telegramColors.blue,
      light: telegramColors.blueLight,
      dark: telegramColors.blueDark,
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#17212B',
      light: '#2B5278',
      dark: '#0E1621',
    },
    background: {
      default: '#F1F4F8',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#17212B',
      secondary: '#708499',
    },
    divider: 'rgba(0, 0, 0, 0.08)',
    // 커스텀 색상 (텔레그램 채팅 테마)
    chat: {
      bubbleOwn: '#24A1DE',
      bubbleOther: telegramColors.chatBubbleOther,
      background: '#E4ECF2',
    },
  } as any,
});

export const darkTheme = createTheme({
  ...baseTheme,
  palette: {
    mode: 'dark',
    primary: {
      main: telegramColors.blue,
      light: '#50B5E6',
      dark: telegramColors.blueDark,
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#64B5F6',
      light: '#9BE7FF',
      dark: '#2286C3',
    },
    background: {
      default: telegramColors.slateDeep,
      paper: telegramColors.slateDark,
    },
    text: {
      primary: '#F5F5F5',
      secondary: '#7F91A4',
    },
    divider: 'rgba(255, 255, 255, 0.08)',
    // 커스텀 색상 (텔레그램 다크 슬레이트 채팅 테마)
    chat: {
      bubbleOwn: telegramColors.chatBubbleOwnDark,
      bubbleOther: telegramColors.chatBubbleOtherDark,
      background: telegramColors.chatBackgroundDark,
    },
  } as any,
});

export type ThemeMode = 'light' | 'dark';

// 커스텀 팔레트 타입 확장
declare module '@mui/material/styles' {
  interface Palette {
    chat: {
      bubbleOwn: string;
      bubbleOther: string;
      background: string;
    };
  }
  interface PaletteOptions {
    chat?: {
      bubbleOwn?: string;
      bubbleOther?: string;
      background?: string;
    };
  }
}

// 테마 색상 내보내기
export { telegramColors, kakaoColors };
