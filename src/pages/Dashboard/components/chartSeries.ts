// Brand green first, then steps that stay distinct in both themes.
export const SERIES = ['#0D8A41', '#34D46A', '#97A39F', '#BDE81F'];

export function shortDay(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value.slice(5)
    : date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
}
