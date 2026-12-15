import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet, Text, View } from 'react-native';

import { useMediaUri } from '@/hooks/useMediaUri';
import { formatDuration, type LibraryItem } from '@/core';
import { useI18n } from '@/i18n';
import { LIBRARY_IMAGE_CACHE, thumbnailSource } from '@/platform';
import { FONTS } from '@/theme/fonts';

type Props = {
  item: LibraryItem;
  /** Plays videos muted on a loop. Off for cards that are not on top. */
  playVideo?: boolean;
  /** Fills the space around a photo that doesn't match the card's shape with a blurred copy. */
  backdrop?: boolean;
};

/** Shows a photo, or a video's poster frame with the video playing over it. */
export function MediaView({ item, playVideo = false, backdrop = false }: Props) {
  const { t } = useI18n();
  return (
    <View style={styles.container}>
      {backdrop && (
        <Image
          source={thumbnailSource(item.id)}
          cachePolicy={LIBRARY_IMAGE_CACHE}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          contentFit="cover"
          blurRadius={40}
          accessible={false}
        />
      )}
      <Image
        source={thumbnailSource(item.id)}
        cachePolicy={LIBRARY_IMAGE_CACHE}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        transition={120}
      />
      {item.kind === 'video' && (
        <>
          {playVideo && <LoopingVideo id={item.id} />}
          <View style={styles.badge}>
            <Text style={styles.badgeText}>▶ {formatDuration(item.duration)}</Text>
          </View>
        </>
      )}
      {item.kind === 'screenshot' && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{t('media.screenshot')}</Text>
        </View>
      )}
    </View>
  );
}

function LoopingVideo({ id }: { id: string }) {
  const uri = useMediaUri(id);
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  if (!uri) return null;
  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="contain"
      nativeControls={false}
      allowsPictureInPicture={false}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111',
  },
  backdrop: { opacity: 0.7 },
  badge: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 18, 43, 0.6)',
  },
  badgeText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 13 },
});
