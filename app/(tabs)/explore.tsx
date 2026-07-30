import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

export default function WatchlistScreen() {
  const [watchlist, setWatchlist] = useState([]);
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      loadWatchlist();
    }, [])
  );

  const loadWatchlist = async () => {
    try {
      const data = await AsyncStorage.getItem('watchlist');
      if (data) setWatchlist(JSON.parse(data));
    } catch (error) {
      console.error('Load watchlist error:', error);
    }
  };

  const removeFromWatchlist = async (title) => {
    const updated = watchlist.filter(item => item.Title !== title);
    setWatchlist(updated);
    await AsyncStorage.setItem('watchlist', JSON.stringify(updated));
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.appName}>My Watchlist</Text>
        <Text style={styles.subtitle}>
          {watchlist.length === 0 ? 'Nothing saved yet' : `${watchlist.length} title${watchlist.length > 1 ? 's' : ''} saved`}
        </Text>
      </View>

      {watchlist.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🎬</Text>
          <Text style={styles.emptyTitle}>Your watchlist is empty</Text>
          <Text style={styles.emptySubtitle}>Tap + Add to Watchlist on any movie or show to save it here</Text>
          <TouchableOpacity style={styles.browseBtn} onPress={() => router.push('/')}>
            <Text style={styles.browseBtnText}>Browse titles</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {watchlist.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.card}
              onPress={() => router.push({ pathname: '/detail', params: { title: item.Title } })}
            >
              {item.Poster && item.Poster !== 'N/A' ? (
                <Image source={{ uri: item.Poster }} style={styles.poster} />
              ) : (
                <View style={[styles.poster, styles.noPoster]}>
                  <Text style={styles.noPosterText}>🎬</Text>
                </View>
              )}
              <View style={styles.info}>
                <Text style={styles.title}>{item.Title}</Text>
                <Text style={styles.meta}>{item.Year} · {item.Type === 'series' ? 'TV Series' : 'Film'}</Text>
                <Text style={styles.genre} numberOfLines={1}>{item.Genre}</Text>
                <View style={styles.ratingRow}>
                  <Text style={styles.rating}>⭐ {item.imdbRating || 'N/A'}</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => removeFromWatchlist(item.Title)}
              >
                <Text style={styles.removeText}>✕</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 },
  appName: { fontSize: 28, fontWeight: '700', color: '#fff' },
  subtitle: { fontSize: 14, color: '#888', marginTop: 2 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: '#fff', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#888', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  browseBtn: { backgroundColor: '#6C63FF', borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 },
  browseBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  card: { flexDirection: 'row', backgroundColor: '#1E1E1E', marginHorizontal: 20, marginBottom: 12, borderRadius: 12, overflow: 'hidden' },
  poster: { width: 80, height: 110 },
  noPoster: { backgroundColor: '#2a2a2a', justifyContent: 'center', alignItems: 'center' },
  noPosterText: { fontSize: 24 },
  info: { flex: 1, padding: 12, justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '600', color: '#fff', marginBottom: 4 },
  meta: { fontSize: 12, color: '#888', marginBottom: 4 },
  genre: { fontSize: 11, color: '#6C63FF', marginBottom: 6 },
  ratingRow: { flexDirection: 'row' },
  rating: { fontSize: 12, color: '#FFD700' },
  removeBtn: { padding: 12, justifyContent: 'center', alignItems: 'center' },
  removeText: { color: '#555', fontSize: 16 },
});