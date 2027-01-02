/** Paleta v3 do kit: docs/kit/02-design-system/design-tokens.json */
export const colors = {
  cream: '#FFF8E7',
  parkgreen: '#22C55E',
  lime: '#8AC926',
  sunyellow: '#FFB703',
  sunorange: '#FF8500',
  skyblue: '#00BBF9',
  coral: '#FF5A76',
  pink: '#F15BB5',
  purple: '#9B5DE5',
  ink: '#1E1B4B',
  muted: '#6B7280',
  line: '#FDE68A',
  cardBorder: '#FFE4F1',
  white: '#FFFFFF',
} as const;

export const gradients = {
  free: ['#22C55E', '#8AC926'],
  paid: ['#FFB703', '#FF8500'],
  primary: ['#00BBF9', '#9B5DE5'],
  cta: ['#9B5DE5', '#F15BB5', '#FF5A76'],
  chip: ['#9B5DE5', '#F15BB5'],
  age: ['#F15BB5', '#FF5A76'],
  tab: ['#00BBF9', '#9B5DE5', '#F15BB5'],
  rain: ['#0284C7', '#6366F1'],
  verify: ['#F15BB5', '#9B5DE5', '#00BBF9'],
} as const;

export const radii = { card: 26, input: 16, sheetTop: 30, full: 999 } as const;

export const fonts = {
  display: 'Fredoka_700Bold',
  displayMedium: 'Fredoka_600SemiBold',
  body: 'PlusJakartaSans_500Medium',
  bodyBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const shadows = {
  card: { boxShadow: '0px 12px 30px -10px rgba(155, 93, 229, 0.22), 0px 6px 16px -6px rgba(241, 91, 181, 0.16)' },
  float: { boxShadow: '0px 20px 42px -12px rgba(155, 93, 229, 0.35), 0px 8px 18px -6px rgba(255, 91, 118, 0.25)' },
  button: { borderRadius: radii.full, boxShadow: '0px 8px 18px -8px rgba(155, 93, 229, 0.6)' },
} as const;
