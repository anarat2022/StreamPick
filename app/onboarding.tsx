import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { auth } from '../firebaseConfig';

const TMDB_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI2ZDRmZjhmM2RkOGRjZDBiMzk4ZTYwZDYxZjAyOTczMCIsIm5iZiI6MTc4MTgxMTY5OC45ODIsInN1YiI6IjZhMzQ0OWYyODJmOGI0MTEwNTI3M2QwNCIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.wn1cLXL2n_7PHavQUOZa7h-ctYWZ75ou931YMv4emlA';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

const GENRES = [
  { label: 'Action', movieId: 28, tvId: 10759 },
  { label: 'Comedy', movieId: 35, tvId: 35 },
  { label: 'Drama', movieId: 18, tvId: 18 },
  { label: 'Thriller', movieId: 53, tvId: 9648 },
  { label: 'Sci-Fi', movieId: 878, tvId: 10765 },
  { label: 'Crime', movieId: 80, tvId: 80 },
  { label: 'Horror', movieId: 27, tvId: 27 },
  { label: 'Romance', movieId: 10749, tvId: 10749 },
  { label: 'Documentary', movieId: 99, tvId: 99 },
  { label: 'Animation', movieId: 16, tvId: 16 },
  { label: 'Fantasy', movieId: 14, tvId: 10765 },
  { label: 'Mystery', movieId: 9648, tvId: 9648 },
  { label: 'Adventure', movieId: 12, tvId: 10759 },
  { label: 'Biography', movieId: 36, tvId: 99 },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [titles, setTitles] = useState([]);
  const [selectedTitles, setSelectedTitles] = useState([]);
  const [loading, setLoading] = useState(false);

  const toggleGenre = (genre) => {
    setSelectedGenres(prev =>
      prev.includes(genre) ? prev.filter(g => g !== genre) : [...prev, genre]
    );
  };

  const toggleTitle = (item) => {
    setSelectedTitles(prev => {
      const exists = prev.find(m => m.Title === item.Title);
      if (exists) return prev.filter(m => m.Title !== item.Title);
      if (prev.length >= 10) return prev;
      return [...prev, item];
    });
  };

  const fetchTitlesForGenres = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${TMDB_TOKEN}` };
      const selected = GENRES.filter(g => selectedGenres.includes(g.label));

      const requests = selected.flatMap(genre => [
        fetch(`https://api.themoviedb.org/3/discover/movie?with_genres=${genre.movieId}&sort_by=vote_count.desc&vote_average.gte=7&page=1`, { headers }).then(r => r.json()),
        fetch(`https://api.themoviedb.org/3/discover/tv?with_genres=${genre.tvId}&sort_by=vote_count.desc&vote_average.gte=7&page=1`, { headers }).then(r => r.json()),
      ]);

      const results = await Promise.all(requests);
      const seen = new Set();
      const combined = [];

      results.forEach((res, i) => {
        const type = i % 2 === 0 ? 'movie' : 'series';
        (res.results || []).forEach(item => {
          const title = item.title || item.name;
          if (!seen.has(title) && item.poster_path) {
            seen.add(title);
            combined.push({
              Title: title,
              Poster: `${TMDB_IMG}${item.poster_path}`,
              Year: (item.release_date || item.first_air_date || '').slice(0, 4),
              Type: type,
              imdbRating: item.vote_average ? item.vote_average.toFixed(1) : 'N/A',
            });
          }
        });
      });

      const shuffled = combined.sort(() => Math.random() - 0.5).slice(0, 24);
      setTitles(shuffled);
    } catch (error) {
      console.error('Fetch titles error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      if (selectedGenres.length === 0) return;
      await fetchTitlesForGenres();
      setStep(2);
      return;
    }
    if (step === 2) {
      await finishOnboarding();
    }
  };

  const finishOnboarding = async () => {
    try {
      const uid = auth.currentUser?.uid || 'guest';
      await AsyncStorage.setItem(`onboarding_complete_${uid}`, 'true');
      await AsyncStorage.setItem(`selected_genres_${uid}`, JSON.stringify(selectedGenres));
await AsyncStorage.setItem(`liked_movies_${uid}`, JSON.stringify(selectedTitles));
      router.replace('/');
    } catch (error) {
      console.error('Save onboarding error:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>

      <View style={styles.progressRow}>
        {[1, 2].map(i => (
          <View key={i} style={[styles.progressDot, step >= i && styles.progressDotActive]} />
        ))}
      </View>

      {step === 1 && (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.stepLabel}>STEP 1 OF 2</Text>
          <Text style={styles.title}>What do you like to watch?</Text>
          <Text style={styles.subtitle}>Pick all genres that apply — we'll find titles you'll love.</Text>
          <View style={styles.pillGrid}>
            {GENRES.map(genre => (
              <TouchableOpacity
                key={genre.label}
                style={[styles.pill, selectedGenres.includes(genre.label) && styles.pillActive]}
                onPress={() => toggleGenre(genre.label)}
              >
                <Text style={[styles.pillText, selectedGenres.includes(genre.label) && styles.pillTextActive]}>
                  {genre.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}

      {step === 2 && (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.stepLabel}>STEP 2 OF 2</Text>
          <Text style={styles.title}>Pick titles you've loved</Text>
          <Text style={styles.subtitle}>
            Movies and shows from your genres — select up to 10 you've already seen and liked.
            {selectedTitles.length > 0 ? `  ${selectedTitles.length}/10 selected` : ''}
          </Text>
          {loading ? (
            <ActivityIndicator color="#6C63FF" size="large" style={{ marginTop: 60 }} />
          ) : (
            <View style={styles.movieGrid}>
              {titles.map((item, index) => {
                const isSelected = !!selectedTitles.find(m => m.Title === item.Title);
                return (
                  <TouchableOpacity
                    key={index}
                    style={styles.movieTile}
                    onPress={() => toggleTitle(item)}
                  >
                    <Image source={{ uri: item.Poster }} style={styles.moviePoster} />
                    {isSelected && (
                      <View style={styles.selectedOverlay}>
                        <Text style={styles.selectedCheck}>✓</Text>
                      </View>
                    )}
                    <View style={styles.movieMeta}>
                      <Text style={styles.movieTitle} numberOfLines={1}>{item.Title}</Text>
                      <Text style={styles.movieType}>{item.Type === 'series' ? 'TV' : 'Film'} · {item.Year}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      <View style={styles.footer}>
        {step > 1 && (
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.nextBtn, step === 1 && selectedGenres.length === 0 && styles.nextBtnDisabled]}
          onPress={handleNext}
          disabled={step === 1 && selectedGenres.length === 0}
        >
          <Text style={styles.nextBtnText}>
            {step === 2 ? "Let's go →" : "Continue →"}
          </Text>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  progressRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingTop: 20, paddingBottom: 8 },
  progressDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#333' },
  progressDotActive: { backgroundColor: '#6C63FF', width: 24 },
  scrollContent: { padding: 24, paddingBottom: 120 },
  stepLabel: { fontSize: 11, color: '#6C63FF', fontWeight: '600', letterSpacing: 1, marginBottom: 10 },
  title: { fontSize: 26, fontWeight: '700', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#888', marginBottom: 28, lineHeight: 22 },
  pillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pill: {
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20,
    backgroundColor: '#1E1E1E', borderWidth: 1, borderColor: '#333'
  },
  pillActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  pillText: { color: '#888', fontSize: 14, fontWeight: '500' },
  pillTextActive: { color: '#fff' },
  movieGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  movieTile: { width: '30%', borderRadius: 8, overflow: 'hidden' },
  moviePoster: { width: '100%', height: 150, backgroundColor: '#1E1E1E' },
  selectedOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 150,
    backgroundColor: 'rgba(108, 99, 255, 0.75)',
    justifyContent: 'center', alignItems: 'center'
  },
  selectedCheck: { fontSize: 36, color: '#fff', fontWeight: '700' },
  movieMeta: { padding: 5 },
  movieTitle: { color: '#fff', fontSize: 10, fontWeight: '500' },
  movieType: { color: '#888', fontSize: 9, marginTop: 1 },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    padding: 24, backgroundColor: '#0F0F0F',
    borderTopWidth: 0.5, borderTopColor: '#222',
    flexDirection: 'row', gap: 12
  },
  backBtn: {
    flex: 1, padding: 16, borderRadius: 12,
    borderWidth: 1, borderColor: '#333', alignItems: 'center'
  },
  backBtnText: { color: '#888', fontSize: 16, fontWeight: '500' },
  nextBtn: { flex: 2, backgroundColor: '#6C63FF', padding: 16, borderRadius: 12, alignItems: 'center' },
  nextBtnDisabled: { backgroundColor: '#333' },
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});