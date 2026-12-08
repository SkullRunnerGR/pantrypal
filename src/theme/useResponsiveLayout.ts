import { Platform, useWindowDimensions } from 'react-native';

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isWideDesktop = width >= 1260;
  return {
    width,
    height,
    isWeb,
    isDesktop: isWeb && width >= 900,
    isWideDesktop: isWeb && isWideDesktop,
    contentMaxWidth: isWideDesktop ? 1200 : 1040,
  };
}
