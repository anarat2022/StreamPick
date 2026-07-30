import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

const API_KEY = process.env.EXPO_PUBLIC_OMDB_KEY;
const CLAUDE_KEY ="REPLACE_WITH_KEY";
export default function DetailScreen() {
  const { title } = useLocalSearchParams();
  const router = useRouter();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [reviews, setReviews] = useState<{ text: string; source: string }[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    fetchDetail();
  }, []);

  const fetchDetail = async () => {
    try {
      const res = await fetch(
        `https://www.omdbapi.com/?apikey=${API_KEY}&t=${encodeURIComponent(Array.isArray(title) ? title[0] : title)}&plot=full`
      );
      const data = await res.json();
      if (data.Response === 'True') {
        setMovie(data);
        checkIfSaved(data.Title);
        fetchAIReviews(data);
      }
    } catch (error) {
      console.error('Fetch detail error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAIReviews = async (movieData: Record<string, any>) => {
    setReviewsLoading(true);
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': CLAUDE_KEY,
    'anthropic-version': '2023-06-01',
  },
  body: JSON.stringify({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    system: 'You are a movie review aggregator. Write exactly 3 short review snippets (1-2 sentences each) that sound like real viewers. Make them varied — one positive, one mixed, one focusing on a specific aspect. Return ONLY a JSON array with exactly 3 objects, each with "text" and "source" fields. Sources should vary between: Reddit, Letterboxd, IMDb Review, Viewer Review. No markdown, no explanation, just the JSON array.',
    messages: [{
      role: 'user',
      content: `Write 3 short reviews for ${movieData.Title} (${movieData.Type === 'series' ? 'TV Series' : 'Film'}, ${movieData.Year}). Genre: ${movieData.Genre}. IMDb: ${movieData.imdbRating}. Plot: ${movieData.Plot}`
    }]
  })
});
      const data = await res.json();
      console.log('Gemini response:', JSON.stringify(data));
      if (data.error) {
        console.error('Gemini error:', data.error.message);
        return;
      }
      const text = data.content?.[0]?.text || '[]';
      const clean = text.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(clean);
      setReviews(parsed);
    } catch (error) {
      console.error('AI reviews error:', error);
    } finally {
      setReviewsLoading(false);
    }
  };


  const checkIfSaved = async (movieTitle) => {
    try {
      const data = await AsyncStorage.getItem('watchlist');
      if (data) {
        const watchlist = JSON.parse(data);
        setSaved(watchlist.some(item => item.Title === movieTitle));
      }
    } catch (error) {
      console.error('Check saved error:', error);
    }
  };

  const handleWatchlist = async () => {
    try {
      const data = await AsyncStorage.getItem('watchlist');
      let watchlist = data ? JSON.parse(data) : [];

      if (saved) {
        watchlist = watchlist.filter(item => item.Title !== movie.Title);
        setSaved(false);
        Alert.alert('Removed', `${movie.Title} removed from your watchlist.`);
      } else {
        watchlist.push(movie);
        setSaved(true);
        Alert.alert('Saved', `${movie.Title} added to your watchlist.`);
      }

      await AsyncStorage.setItem('watchlist', JSON.stringify(watchlist));
    } catch (error) {
      console.error('Watchlist error:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C63FF" />
      </View>
    );
  }

  if (!movie) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Could not load title.</Text>
      </View>
    );
  }

  const getRatingColor = (rating) => {
    const num = parseFloat(rating);
    if (num >= 8) return '#4CAF50';
    if (num >= 6) return '#FFD700';
    return '#FF5252';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        {movie.Poster && movie.Poster !== 'N/A' && (
          <Image source={{ uri: movie.Poster }} style={styles.hero} />
        )}

        <View style={styles.content}>

          <Text style={styles.title}>{movie.Title}</Text>

          <View style={styles.tagRow}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{movie.Type === 'series' ? 'TV Series' : 'Film'}</Text>
            </View>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{movie.Year}</Text>
            </View>
            {movie.Runtime && movie.Runtime !== 'N/A' && (
              <View style={styles.tag}>
                <Text style={styles.tagText}>{movie.Runtime}</Text>
              </View>
            )}
            {movie.Rated && movie.Rated !== 'N/A' && (
              <View style={styles.tag}>
                <Text style={styles.tagText}>{movie.Rated}</Text>
              </View>
            )}
          </View>

          <View style={styles.genreRow}>
            {movie.Genre && movie.Genre.split(', ').map((g, i) => (
              <View key={i} style={styles.genreTag}>
                <Text style={styles.genreText}>{g}</Text>
              </View>
            ))}
          </View>

          <View style={styles.ratingsRow}>
            <View style={styles.ratingBox}>
              <Text style={[styles.ratingVal, { color: getRatingColor(movie.imdbRating) }]}>
                {movie.imdbRating || 'N/A'}
              </Text>
              <Text style={styles.ratingLabel}>IMDb</Text>
            </View>
            {movie.Ratings && movie.Ratings.find(r => r.Source === 'Rotten Tomatoes') && (
              <View style={styles.ratingBox}>
                <Text style={[styles.ratingVal, { color: '#FF6B35' }]}>
                  {movie.Ratings.find(r => r.Source === 'Rotten Tomatoes').Value}
                </Text>
                <Text style={styles.ratingLabel}>Rotten Tomatoes</Text>
              </View>
            )}
            {movie.Ratings && movie.Ratings.find(r => r.Source === 'Metacritic') && (
              <View style={styles.ratingBox}>
                <Text style={[styles.ratingVal, { color: '#6C63FF' }]}>
                  {movie.Ratings.find(r => r.Source === 'Metacritic').Value}
                </Text>
                <Text style={styles.ratingLabel}>Metacritic</Text>
              </View>
            )}
          </View>

          {movie.Director && movie.Director !== 'N/A' && (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Director</Text>
              <Text style={styles.metaValue}>{movie.Director}</Text>
            </View>
          )}

          {movie.Actors && movie.Actors !== 'N/A' && (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Cast</Text>
              <Text style={styles.metaValue}>{movie.Actors}</Text>
            </View>
          )}

          <View style={styles.divider} />

          <Text style={styles.plotLabel}>Plot</Text>
          <Text style={styles.plot}>{movie.Plot}</Text>

          <View style={styles.divider} />
          <Text style={styles.plotLabel}>What people are saying</Text>
          {reviewsLoading ? (
            <ActivityIndicator color="#6C63FF" style={{ marginVertical: 12 }} />
          ) : (
            reviews.map((review, index) => (
              <View key={index} style={styles.reviewCard}>
                <Text style={styles.reviewText}>"{review.text}"</Text>
                <Text style={styles.reviewSource}>— {review.source}</Text>
              </View>
            ))
          )}

          <TouchableOpacity
            style={[styles.watchlistBtn, saved && styles.watchlistBtnSaved]}
            onPress={handleWatchlist}
          >
            <Text style={styles.watchlistBtnText}>
              {saved ? '✓ Saved to Watchlist' : '+ Add to Watchlist'}
            </Text>
          </TouchableOpacity>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F0F0F' },
  errorText: { color: '#888', fontSize: 16 },
  backBtn: { padding: 20, paddingBottom: 10 },
  backText: { color: '#6C63FF', fontSize: 16, fontWeight: '500' },
  hero: { width: '100%', height: 300, resizeMode: 'cover' },
  content: { padding: 20 },
  title: { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: 12, marginTop: 8 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  tag: { backgroundColor: '#1E1E1E', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  tagText: { color: '#888', fontSize: 12 },
  genreRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  genreTag: { backgroundColor: '#6C63FF22', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: '#6C63FF44' },
  genreText: { color: '#6C63FF', fontSize: 12, fontWeight: '500' },
  ratingsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  ratingBox: { flex: 1, backgroundColor: '#1E1E1E', borderRadius: 10, padding: 12, alignItems: 'center' },
  ratingVal: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  ratingLabel: { color: '#888', fontSize: 11 },
  metaRow: { marginBottom: 12 },
  metaLabel: { color: '#888', fontSize: 12, marginBottom: 2 },
  metaValue: { color: '#fff', fontSize: 14 },
  divider: { height: 1, backgroundColor: '#222', marginVertical: 16 },
  plotLabel: { color: '#888', fontSize: 12, marginBottom: 8 },
  plot: { color: '#ccc', fontSize: 15, lineHeight: 24, marginBottom: 24 },
  watchlistBtn: {
    backgroundColor: '#6C63FF', borderRadius: 12,
    padding: 16, alignItems: 'center', marginBottom: 20
  },
  watchlistBtnSaved: { backgroundColor: '#1E1E1E', borderWidth: 1, borderColor: '#6C63FF' },
  watchlistBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  reviewCard: {
  backgroundColor: '#1E1E1E', borderRadius: 10,
  padding: 14, marginBottom: 10,
  borderLeftWidth: 3, borderLeftColor: '#6C63FF'
},
reviewText: { color: '#ccc', fontSize: 14, lineHeight: 22, fontStyle: 'italic' },
reviewSource: { color: '#6C63FF', fontSize: 12, marginTop: 6, fontWeight: '500' },
});