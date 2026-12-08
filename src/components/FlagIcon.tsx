import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { AppLanguage } from '../domain/types';

export function FlagIcon({ lang, size = 18 }: { lang: AppLanguage; size?: number }) {
  const height = Math.round(size * 0.68);
  if (lang === 'el') {
    return (
      <Svg width={size} height={height} viewBox="0 0 27 18" style={{ borderRadius: 2 }}>
        <Rect x="0" y="0" width="27" height="18" fill="#0D5EAF" />
        <Rect x="0" y="2" width="27" height="2" fill="#FFFFFF" />
        <Rect x="0" y="6" width="27" height="2" fill="#FFFFFF" />
        <Rect x="0" y="10" width="27" height="2" fill="#FFFFFF" />
        <Rect x="0" y="14" width="27" height="2" fill="#FFFFFF" />
        <Rect x="0" y="0" width="10" height="10" fill="#0D5EAF" />
        <Rect x="4" y="0" width="2" height="10" fill="#FFFFFF" />
        <Rect x="0" y="4" width="10" height="2" fill="#FFFFFF" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={height} viewBox="0 0 27 18" style={{ borderRadius: 2 }}>
      <Rect x="0" y="0" width="27" height="18" fill="#012169" />
      <Path d="M0,0 L27,18 M27,0 L0,18" stroke="#FFFFFF" strokeWidth="3.2" />
      <Path d="M0,0 L27,18 M27,0 L0,18" stroke="#C8102E" strokeWidth="1.6" />
      <Path d="M13.5,0 V18 M0,9 H27" stroke="#FFFFFF" strokeWidth="5" />
      <Path d="M13.5,0 V18 M0,9 H27" stroke="#C8102E" strokeWidth="3" />
    </Svg>
  );
}
