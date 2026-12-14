export const GROUP_COLORS: Record<string, { bg: string; fg: string; soft: string }> = {
  teal: { bg: '#12584e', fg: '#aadbd0', soft: '#eef7f5' }, amber: { bg: '#7f4f18', fg: '#f3cf92', soft: '#fdf6eb' },
  indigo: { bg: '#2e357f', fg: '#c7cbf5', soft: '#eef0fc' }, rose: { bg: '#7d2742', fg: '#f3c3d2', soft: '#fcf0f4' },
  emerald: { bg: '#1d5c39', fg: '#b4e2c6', soft: '#edf7f1' }, sky: { bg: '#1d4f73', fg: '#bfe0f5', soft: '#eef6fc' },
  violet: { bg: '#4c2f80', fg: '#d8c9f5', soft: '#f4f0fc' }, orange: { bg: '#8a3c12', fg: '#f6cfb5', soft: '#fdf3ec' },
};
export const groupColor = (c: string) => GROUP_COLORS[c] ?? GROUP_COLORS.teal!;
