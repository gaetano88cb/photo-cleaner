import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { LIBRARY_IMAGE_CACHE, thumbnailSource } from '@/platform';
import { COLORS } from '@/theme/colors';

type Props = { id: string; style?: StyleProp<ViewStyle> };

/** A library item cropped to fill its box, for previews. */
export function Thumbnail({ id, style }: Props) {
  return (
    <View style={[styles.box, style]}>
      <Image
        source={thumbnailSource(id)}
        cachePolicy={LIBRARY_IMAGE_CACHE}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={150}
        accessible={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: COLORS.track },
});
