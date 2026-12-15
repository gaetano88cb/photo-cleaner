import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet, Text, View } from 'react-native';

import { useMediaUri } from '@/hooks/useMediaUri';
import { formatDuration, type LibraryItem } from '@/core';
import { useI18n } from '@/i18n';
import { LIBRARY_IMAGE_CACHE, thumbnailSource } from '@/platform';

type Props = {
  item: LibraryItem;
  /** Plays videos muted on a loop. Off for cards that are not on top. */
  playVideo?: boolean;
};

/** Shows a photo, or a video's poster frame with the video playing over it. */
export function MediaView({ item, playVideo = false }: Props) {
  const { t } = useI18n();
  return (
    <View style={styles.container}>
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
  badge: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  badgeText: { color: '#fff', fontSize: 13, fontWeight: '600' },
});
