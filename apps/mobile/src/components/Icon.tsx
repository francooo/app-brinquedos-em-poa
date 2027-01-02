import type { ReactNode } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

const shapes: Record<string, ReactNode> = {
  compass: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="m15.5 8.5-2 5-5 2 2-5z" />
    </>
  ),
  map: <Path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" />,
  heart: (
    <Path d="M12 20.5C7 16.5 3 13.3 3 9.3 3 6.4 5.2 4.5 7.7 4.5c1.7 0 3.4 1 4.3 2.5.9-1.5 2.6-2.5 4.3-2.5 2.5 0 4.7 1.9 4.7 4.8 0 4-4 7.2-9 11.2Z" />
  ),
  search: (
    <>
      <Circle cx={11} cy={11} r={7} />
      <Path d="m20 20-3.5-3.5" />
    </>
  ),
  refresh: <Path d="M21 12a9 9 0 1 1-2.6-6.3M21 4v5h-5" />,
  navigate: <Path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8z" />,
  share: <Path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />,
  back: <Path d="m15 5-7 7 7 7" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  close: <Path d="M6 6l12 12M18 6 6 18" />,
  mic: <Path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM5 11a7 7 0 0 0 14 0M12 18v3" />,
  bell: <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16ZM10 21h4" />,
  check: <Path d="m5 12.5 4.5 4.5L19 7.5" />,
};

export type IconName = 'compass' | 'map' | 'heart' | 'search' | 'refresh' | 'navigate' | 'share' | 'back' | 'close' | 'plus' | 'check' | 'mic' | 'bell';

interface Props {
  name: IconName;
  color: string;
  size?: number;
  filled?: boolean;
}

export function Icon({ name, color, size = 20, filled = false }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[name]}
    </Svg>
  );
}
