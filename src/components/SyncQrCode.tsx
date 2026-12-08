import QRCode from 'qrcode';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

export function SyncQrCode({ value, size = 164 }: { value: string; size?: number }) {
  const { pathData, count } = useMemo(() => {
    try {
      const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
      const modules = qr.modules;
      const n = modules.size;
      let d = '';
      for (let row = 0; row < n; row++) {
        for (let col = 0; col < n; col++) {
          if (modules.get(row, col)) {
            d += `M${col},${row}h1v1h-1z`;
          }
        }
      }
      return { pathData: d, count: n };
    } catch {
      return { pathData: '', count: 21 };
    }
  }, [value]);

  const quiet = 2;
  const viewSize = count + quiet * 2;

  return (
    <View style={[styles.frame, { width: size + 16, height: size + 16 }]}>
      <Svg width={size} height={size} viewBox={`-${quiet} -${quiet} ${viewSize} ${viewSize}`}>
        <Rect x={-quiet} y={-quiet} width={viewSize} height={viewSize} fill="#FFFFFF" />
        <Path d={pathData} fill="#091E2C" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(14, 116, 144, 0.14)',
  },
});
