import React, { useState } from 'react';
import { Box, Typography, IconButton, Tooltip } from '@mui/material';
import { ContentCopy, Check } from '@mui/icons-material';

interface MarkdownContentProps {
  content: string;
}

export const MarkdownContent: React.FC<MarkdownContentProps> = ({ content }) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopyCode = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(index);
    setTimeout(() => {
      setCopiedIndex(null);
    }, 2000);
  };

  // Code block regex: ```lang\ncode\n```
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let blockCounter = 0;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    const textBefore = content.substring(lastIndex, match.index);
    if (textBefore) {
      parts.push(renderInlineFormatting(textBefore, `text-${lastIndex}`));
    }

    const lang = (match[1] || 'code').toUpperCase();
    const code = match[2].trimEnd();
    const currentBlockId = blockCounter++;

    parts.push(
      <Box
        key={`code-block-${currentBlockId}`}
        sx={{
          my: 1,
          borderRadius: 1.5,
          overflow: 'hidden',
          bgcolor: '#1E1E2E',
          color: '#CDD6F4',
          boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
          border: '1px solid rgba(255,255,255,0.08)',
          maxWidth: '100%',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            px: 1.5,
            py: 0.5,
            bgcolor: '#181825',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontFamily: 'monospace',
              fontWeight: 700,
              color: '#89B4FA',
              fontSize: '0.72rem',
              letterSpacing: 0.5,
            }}
          >
            {lang}
          </Typography>
          <Tooltip title={copiedIndex === currentBlockId ? '복사됨!' : '코드 복사'}>
            <IconButton
              size="small"
              onClick={() => handleCopyCode(code, currentBlockId)}
              sx={{ color: copiedIndex === currentBlockId ? '#A6E3A1' : '#A6ADC8', p: 0.5 }}
            >
              {copiedIndex === currentBlockId ? (
                <Check sx={{ fontSize: 15 }} />
              ) : (
                <ContentCopy sx={{ fontSize: 15 }} />
              )}
            </IconButton>
          </Tooltip>
        </Box>
        <Box
          component="pre"
          sx={{
            p: 1.5,
            m: 0,
            overflowX: 'auto',
            fontFamily: '"Fira Code", Menlo, Monaco, Consolas, "Courier New", monospace',
            fontSize: '0.8rem',
            lineHeight: 1.45,
            whiteSpace: 'pre',
            '&::-webkit-scrollbar': { height: 6 },
            '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(255,255,255,0.2)', borderRadius: 3 },
          }}
        >
          <code>{code}</code>
        </Box>
      </Box>
    );

    lastIndex = match.index + match[0].length;
  }

  const remainingText = content.substring(lastIndex);
  if (remainingText) {
    parts.push(renderInlineFormatting(remainingText, `text-end-${lastIndex}`));
  }

  return <Box sx={{ wordBreak: 'break-word' }}>{parts}</Box>;
};

// Inline parser for bold, inline code, and URLs
function renderInlineFormatting(text: string, keyPrefix: string): React.ReactNode {
  // Regex pattern matching:
  // 1. Inline code: `code`
  // 2. Bold: **text**
  // 3. URLs: https?://...
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|https?:\/\/[^\s]+)/g;
  const elements: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let segIndex = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIdx) {
      elements.push(text.substring(lastIdx, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-seg-${segIndex++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      // Inline code
      const codeText = token.slice(1, -1);
      elements.push(
        <Box
          component="span"
          key={key}
          sx={{
            px: 0.6,
            py: 0.2,
            mx: 0.3,
            borderRadius: 0.75,
            bgcolor: 'rgba(0,0,0,0.08)',
            fontFamily: 'monospace',
            fontSize: '0.85em',
            color: '#D20F39',
            fontWeight: 600,
          }}
        >
          {codeText}
        </Box>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      // Bold
      elements.push(
        <strong key={key} style={{ fontWeight: 700 }}>
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('http')) {
      // Link
      elements.push(
        <a
          key={key}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: '#24A1DE',
            textDecoration: 'underline',
            wordBreak: 'break-all',
          }}
        >
          {token}
        </a>
      );
    }

    lastIdx = match.index + token.length;
  }

  if (lastIdx < text.length) {
    elements.push(text.substring(lastIdx));
  }

  return (
    <Typography
      key={keyPrefix}
      variant="body2"
      component="span"
      sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}
    >
      {elements}
    </Typography>
  );
}
