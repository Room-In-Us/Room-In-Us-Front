export function getThemeDetailPath(themeId: string) {
  return `/theme/${encodeURIComponent(themeId)}`;
}
