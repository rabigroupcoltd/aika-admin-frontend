import { useEffect, useState } from 'react';

function isDark(): boolean {
  return document.documentElement.classList.contains('dark');
}

/** Follows the `dark` class on <html> so charts redraw when the theme toggles. */
export function useIsDark(): boolean {
  const [dark, setDark] = useState(isDark);
  useEffect(() => {
    const observer = new MutationObserver(() => setDark(isDark()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return dark;
}

/** Recharts takes colours as props, not CSS, so they are picked per theme here. */
export function useChartTheme() {
  const dark = useIsDark();
  return {
    dark,
    grid: dark ? '#1E2825' : '#EFF2F1',
    axis: dark ? '#6E7B77' : '#97A39F',
    cursor: dark ? 'rgba(255,255,255,0.04)' : 'rgba(13,138,65,0.05)',
    tooltip: {
      borderRadius: 12,
      border: `1px solid ${dark ? '#36413D' : '#E2E7E5'}`,
      background: dark ? '#111917' : '#FFFFFF',
      color: dark ? '#FFFFFF' : '#111917',
      fontSize: 13,
      boxShadow: '0 8px 24px -6px rgba(17,25,23,0.18)',
      padding: '8px 12px',
    },
    tooltipLabel: { color: dark ? '#97A39F' : '#6E7B77', fontWeight: 600, marginBottom: 4 },
  };
}
