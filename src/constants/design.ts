export const Palette = {
  bg: '#0B1220',
  bgDeep: '#080D18',
  surface: '#141F32',
  surfaceElevated: '#19263C',
  surfaceMuted: '#111A2B',
  surfaceHighlight: '#1F3147',
  border: '#24344B',
  borderStrong: '#324763',

  primary: '#42D6BE',
  primaryDeep: '#176B68',
  primarySoft: '#1B3A42',
  primaryText: '#08181A',
  primaryMuted: '#B8E9DF',

  text: '#F8FAFC',
  textSecondary: '#C5D0DF',
  textMuted: '#8B9BB4',
  textDim: '#64748B',

  success: '#34D399',
  successSoft: '#12312B',
  warning: '#F5B85C',
  warningSoft: '#3A2C16',
  danger: '#F87171',
  dangerSoft: '#3B1D24',
  info: '#6CA8FF',
  infoSoft: '#162944',
  purple: '#B18AFF',
} as const;

export const Radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const Space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Type = {
  hero: { fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 26, fontWeight: '700' as const, letterSpacing: -0.3 },
  heading: { fontSize: 18, fontWeight: '700' as const },
  subheading: { fontSize: 15, fontWeight: '600' as const },
  body: { fontSize: 14, fontWeight: '400' as const },
  bodyMedium: { fontSize: 14, fontWeight: '500' as const },
  caption: { fontSize: 12, fontWeight: '500' as const },
  label: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 1.1 },
  micro: { fontSize: 10, fontWeight: '600' as const },
} as const;
