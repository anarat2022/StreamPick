import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { auth } from '../../firebaseConfig';

const GEMINI_KEY = 'AQ.Ab8RN6I5eBzC4LRcKz5RadE3b1qsIz8uFhJWYTaLIZHyzL8NTg';
const TMDB_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI2ZDRmZjhmM2RkOGRjZDBiMzk4ZTYwZDYxZjAyOTczMCIsIm5iZiI6MTc4MTgxMTY5OC45ODIsInN1YiI6IjZhMzQ0OWYyODJmOGI0MTEwNTI3M2QwNCIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.wn1cLXL2n_7PHavQUOZa7h-ctYWZ75ou931YMv4emlA';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

const TMDB_GENRES: Record<string, number | null> = {
  All: null,
  Comedy: 35,
  Thriller: 53,
  Drama: 18,
  Action: 28,
  'Sci-Fi': 878,
  Crime: 80,
  Horror: 27,
  Romance: 10749,
  Documentary: 99,
  Animation: 16,
};

const TMDB_TV_GENRES: Record<string, number> = {
  Comedy: 35,
  Thriller: 9648,
  Drama: 18,
  Action: 10759,
  'Sci-Fi': 10765,
  Crime: 80,
  Horror: 27,
  Romance: 10749,
  Documentary: 99,
  Animation: 16,
};

const FEATURED_TITLES = [
  'Breaking Bad', 'Inception', 'The Bear',
  'Oppenheimer', 'Succession', 'Dune',
  'Interstellar', 'Shogun', 'The Wire', 'Parasite'
];

const GENRES = [
  { label: 'All', value: '' },
  { label: 'Comedy', value: 'Comedy' },
  { label: 'Thriller', value: 'Thriller' },
  { label: 'Drama', value: 'Drama' },
  { label: 'Action', value: 'Action' },
  { label: 'Sci-Fi', value: 'Sci-Fi' },
  { label: 'Crime', value: 'Crime' },
  { label: 'Horror', value: 'Horror' },
  { label: 'Romance', value: 'Romance' },
  { label: 'Documentary', value: 'Documentary' },
  { label: 'Animation', value: 'Animation' },
];

const GENRE_TITLES = {
  Comedy: ['The Office', 'Superbad', 'Parks and Recreation', 'Bridesmaids', 'Brooklyn Nine-Nine'],
  Thriller: ['Gone Girl', 'No Country for Old Men', 'Prisoners', 'Mindhunter', 'Knives Out'],
  Drama: ['The Godfather', 'Succession', 'There Will Be Blood', 'The Crown', 'Marriage Story'],
  Action: ['Mad Max Fury Road', 'John Wick', 'The Dark Knight', 'Top Gun Maverick', 'Mission Impossible'],
  'Sci-Fi': ['Interstellar', 'Arrival', 'Blade Runner 2049', 'Black Mirror', 'Ex Machina'],
  Crime: ['Breaking Bad', 'The Wire', 'Goodfellas', 'Ozark', 'The Sopranos'],
  Horror: ['Hereditary', 'Get Out', 'The Haunting of Hill House', 'Midsommar', 'A Quiet Place'],
  Romance: ['Normal People', 'La La Land', 'Before Sunrise', 'The Notebook', 'Fleabag'],
  Documentary: ['Making a Murderer', 'The Last Dance', 'Icarus', 'Wild Wild Country', 'Jiro Dreams of Sushi'],
  Animation: ['Arcane', 'Spider-Man Into the Spider-Verse', 'Soul', 'BoJack Horseman', 'Spirited Away'],
};

export default function HomeScreen() {
  const [movies, setMovies] = useState<any[]>([]);
  const [trending, setTrending] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState('');
  const [genreResults, setGenreResults] = useState([]);
  const [genreLoading, setGenreLoading] = useState(false);
  const [searchFilter, setSearchFilter] = useState('All');
  const [showAbout, setShowAbout] = useState(false);
  const router = useRouter();
  const [ratings, setRatings] = useState<Record<string, string | null>>({});

  useEffect(() => {
    fetchMovies();
    loadRatings();
  }, []);

  const fetchMovies = async () => {
  try {
    const headers = {
      Authorization: `Bearer ${TMDB_TOKEN}`,
      'Content-Type': 'application/json',
    };

    const GENRE_MAP = {
      Action: { movieId: 28, tvId: 10759 },
      Comedy: { movieId: 35, tvId: 35 },
      Drama: { movieId: 18, tvId: 18 },
      Thriller: { movieId: 53, tvId: 9648 },
      'Sci-Fi': { movieId: 878, tvId: 10765 },
      Crime: { movieId: 80, tvId: 80 },
      Horror: { movieId: 27, tvId: 27 },
      Romance: { movieId: 10749, tvId: 10749 },
      Documentary: { movieId: 99, tvId: 99 },
      Animation: { movieId: 16, tvId: 16 },
      Fantasy: { movieId: 14, tvId: 10765 },
      Mystery: { movieId: 9648, tvId: 9648 },
      Adventure: { movieId: 12, tvId: 10759 },
      Biography: { movieId: 36, tvId: 99 },
    };

    // Load user preferences
    const uid = auth.currentUser?.uid || 'guest';
const [savedGenres, savedRatings, savedLiked] = await Promise.all([
  AsyncStorage.getItem(`selected_genres_${uid}`),
  AsyncStorage.getItem(`ratings_${uid}`),
  AsyncStorage.getItem(`liked_movies_${uid}`),
]);

const userGenres = savedGenres ? JSON.parse(savedGenres) : [];
const userRatings = savedRatings ? JSON.parse(savedRatings) : {};
const likedMovies = savedLiked ? JSON.parse(savedLiked) : [];

    // Find genres from thumbs up history
    const thumbsUpTitles = Object.entries(userRatings)
      .filter(([_, rating]) => rating === 'up')
      .map(([title]) => title);

    const thumbsDownTitles = Object.entries(userRatings)
      .filter(([_, rating]) => rating === 'down')
      .map(([title]) => title);

    // Combine onboarding genres with all available genres, prioritizing user's picks
    const priorityGenres = userGenres.length > 0 ? userGenres : Object.keys(GENRE_MAP);
    
    // Fetch from multiple genres simultaneously
    const genresToFetch = priorityGenres.slice(0, 4); // top 4 genres
    
    const formatItem = (item, type) => ({
      Title: item.title || item.name,
      Poster: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : null,
      imdbRating: item.vote_average ? item.vote_average.toFixed(1) : 'N/A',
      Type: type,
      Year: (item.release_date || item.first_air_date || '').slice(0, 4),
      Genre: '',
      id: item.id,
    });

    // Fetch from all priority genres
    const genreRequests = genresToFetch.flatMap(genre => {
      const ids = GENRE_MAP[genre];
      if (!ids) return [];
      return [
        fetch(`https://api.themoviedb.org/3/discover/movie?with_genres=${ids.movieId}&sort_by=popularity.desc&vote_average.gte=6&page=1`, { headers }).then(r => r.json()),
        fetch(`https://api.themoviedb.org/3/discover/tv?with_genres=${ids.tvId}&sort_by=popularity.desc&vote_average.gte=6&page=1`, { headers }).then(r => r.json()),
      ];
    });

    const genreResults = await Promise.all(genreRequests);

    // Combine and deduplicate
    const seen = new Set();
    const likedTitles = new Set([...thumbsUpTitles, ...likedMovies.map(m => m.Title)]);
    const dislikedTitles = new Set(thumbsDownTitles);

    let combined = [];
    genreResults.forEach((res, i) => {
      const type = i % 2 === 0 ? 'movie' : 'series';
      (res.results || []).forEach(item => {
        const title = item.title || item.name;
        if (!seen.has(title) && item.poster_path && !dislikedTitles.has(title)) {
          seen.add(title);
          // Boost score for titles similar to liked ones
          const isLiked = likedTitles.has(title);
          combined.push({
            ...formatItem(item, type),
            _score: (item.vote_average || 0) + (isLiked ? 2 : 0),
          });
        }
      });
    });

    // Sort by score and take top 15
    combined.sort((a, b) => b._score - a._score);
    const pickedForYou = combined.slice(0, 15);

    // Fetch trending separately
    const trendingRes = await fetch(
      'https://api.themoviedb.org/3/trending/all/week?language=en-US',
      { headers }
    ).then(r => r.json());

    const trending = trendingRes.results
      .filter(item => (item.media_type === 'movie' || item.media_type === 'tv') && !dislikedTitles.has(item.title || item.name))
      .slice(0, 15)
      .map(item => formatItem(item, item.media_type === 'tv' ? 'series' : 'movie'));

    setMovies(pickedForYou);
    setTrending(trending);
  } catch (error) {
    console.error('Error fetching movies:', error);
  } finally {
    setLoading(false);
  }
};

  const loadRatings = async () => {
  try {
    const data = await AsyncStorage.getItem('ratings');
    if (data) setRatings(JSON.parse(data));
  } catch (error) {
    console.error('Load ratings error:', error);
  }
};

  const handleGenreSelect = async (genre) => {
  setSelectedGenre(genre);
  setSearchResults([]);
  if (!genre) {
    setGenreResults([]);
    return;
  }
  setGenreLoading(true);
  try {
    const headers = {
      Authorization: `Bearer ${TMDB_TOKEN}`,
      'Content-Type': 'application/json',
    };
    const movieGenreId = TMDB_GENRES[genre];
    const tvGenreId = TMDB_TV_GENRES[genre] ?? movieGenreId;
    const fetchMoviesFlag = searchFilter !== 'TV Shows';
    const fetchTVFlag = searchFilter !== 'Movies';

    const fetchTV = async () => {
      const res = await fetch(
        `https://api.themoviedb.org/3/discover/tv?with_genres=${tvGenreId}&sort_by=popularity.desc&page=1`,
        { headers }
      ).then(r => r.json());
      if (res.results?.length > 0) return res;
      // fallback: retry with movie genre ID if TV-specific ID returned nothing
      return fetch(
        `https://api.themoviedb.org/3/discover/tv?with_genres=${movieGenreId}&sort_by=popularity.desc&page=1`,
        { headers }
      ).then(r => r.json());
    };

    const [moviesRes, tvRes] = await Promise.all([
      fetchMoviesFlag
        ? fetch(`https://api.themoviedb.org/3/discover/movie?with_genres=${movieGenreId}&sort_by=popularity.desc&page=1`, { headers }).then(r => r.json())
        : Promise.resolve({ results: [] }),
      fetchTVFlag
        ? fetchTV()
        : Promise.resolve({ results: [] }),
    ]);

    const formatItem = (item, type) => ({
      Title: item.title || item.name,
      Poster: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : null,
      imdbRating: item.vote_average ? (item.vote_average).toFixed(1) : 'N/A',
      Type: type,
      Year: (item.release_date || item.first_air_date || '').slice(0, 4),
      Genre: genre,
      id: item.id,
    });

    const combined = [
      ...moviesRes.results.slice(0, 10).map(m => formatItem(m, 'movie')),
      ...tvRes.results.slice(0, 10).map(m => formatItem(m, 'series')),
    ];
    setGenreResults(combined);
  } catch (error) {
    console.error('Genre fetch error:', error);
  } finally {
    setGenreLoading(false);
  }
};

  const handleSearch = async (filterOverride?: string) => {
  if (!search.trim()) return;
  const activeFilter = filterOverride !== undefined ? filterOverride : searchFilter;
  setSearching(true);
  setSelectedGenre('');
  setGenreResults([]);
  try {
    const headers = {
      Authorization: `Bearer ${TMDB_TOKEN}`,
      'Content-Type': 'application/json',
    };
    const res = await fetch(
      `https://api.themoviedb.org/3/search/multi?query=${encodeURIComponent(search)}&language=en-US&page=1`,
      { headers }
    );
    const data = await res.json();
    const results = data.results
      .filter(item => {
        if (activeFilter === 'Movies') return item.media_type === 'movie';
        if (activeFilter === 'TV Shows') return item.media_type === 'tv';
        return item.media_type === 'movie' || item.media_type === 'tv';
      })
      .map(item => ({
        Title: item.title || item.name,
        Poster: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : null,
        Year: (item.release_date || item.first_air_date || '').slice(0, 4),
        Type: item.media_type === 'tv' ? 'series' : 'movie',
        imdbRating: item.vote_average ? (item.vote_average).toFixed(1) : 'N/A',
      }));
    setSearchResults(results);
  } catch (error) {
    console.error('Search error:', error);
  } finally {
    setSearching(false);
  }
};
  const handleFilterChange = async (filter: string) => {
    setSearchFilter(filter);
    if (filter === 'All') {
      setSearchResults([]);
      setSearch('');
      return;
    }
    if (search.trim()) {
      handleSearch(filter);
      return;
    }
    setSearching(true);
    setSelectedGenre('');
    setGenreResults([]);
    try {
      const headers = {
        Authorization: `Bearer ${TMDB_TOKEN}`,
        'Content-Type': 'application/json',
      };
      const endpoint = filter === 'Movies'
        ? 'https://api.themoviedb.org/3/movie/popular?language=en-US&page=1'
        : 'https://api.themoviedb.org/3/tv/popular?language=en-US&page=1';
      const res = await fetch(endpoint, { headers });
      const data = await res.json();
      const type = filter === 'Movies' ? 'movie' : 'series';
      const results = (data.results || [])
        .filter((item: any) => item.poster_path)
        .slice(0, 20)
        .map((item: any) => ({
          Title: item.title || item.name,
          Poster: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : null,
          Year: (item.release_date || item.first_air_date || '').slice(0, 4),
          Type: type,
          imdbRating: item.vote_average ? item.vote_average.toFixed(1) : 'N/A',
        }));
      setSearchResults(results);
    } catch (error) {
      console.error('Filter change error:', error);
    } finally {
      setSearching(false);
    }
  };

  const handleRating = async (title, rating) => {
  const updated = { ...ratings, [title]: rating };
  setRatings(updated);
  try {
    await AsyncStorage.setItem('ratings', JSON.stringify(updated));
  } catch (error) {
    console.error('Rating save error:', error);
  }
};

  const MovieCard = ({ item }) => (
  <TouchableOpacity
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
    <View style={styles.cardInfo}>
      <Text style={styles.cardTitle} numberOfLines={1}>{item.Title}</Text>
      <View style={styles.cardMeta}>
        <Text style={styles.typeBadge}>{item.Type === 'series' ? 'TV' : 'Film'}</Text>
        <Text style={styles.ratingBadge}>⭐ {item.imdbRating || 'N/A'}</Text>
      </View>
      <View style={styles.thumbRow}>
        <TouchableOpacity
          style={[styles.thumbBtn, ratings[item.Title] === 'up' && styles.thumbActive]}
          onPress={(e) => { e.stopPropagation(); handleRating(item.Title, ratings[item.Title] === 'up' ? null : 'up'); }}
        >
          <Text style={styles.thumbIcon}>👍</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.thumbBtn, ratings[item.Title] === 'down' && styles.thumbActiveDown]}
          onPress={(e) => { e.stopPropagation(); handleRating(item.Title, ratings[item.Title] === 'down' ? null : 'down'); }}
        >
          <Text style={styles.thumbIcon}>👎</Text>
        </TouchableOpacity>
      </View>
    </View>
  </TouchableOpacity>
);

  const SearchCard = ({ item }) => (
    <TouchableOpacity style={styles.searchCard} onPress={() => router.push({ pathname: '/detail', params: { title: item.Title } })}>
      {item.Poster && item.Poster !== 'N/A' ? (
        <Image source={{ uri: item.Poster }} style={styles.searchPoster} />
      ) : (
        <View style={[styles.searchPoster, styles.noPoster]}>
          <Text style={styles.noPosterText}>🎬</Text>
        </View>
      )}
      <View style={styles.searchInfo}>
        <Text style={styles.searchTitle}>{item.Title}</Text>
        <Text style={styles.searchMeta}>{item.Year} · {item.Type}</Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C63FF" />
        <Text style={styles.loadingText}>Loading StreamPick...</Text>
      </View>
    );
  }

  const showDefault = !selectedGenre && searchResults.length === 0;
  const showGenre = selectedGenre && searchResults.length === 0;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>StreamPick</Text>
            <Text style={styles.subtitle}>Find what to watch tonight</Text>
          </View>
          <TouchableOpacity
            style={styles.infoBtn}
            onPress={() => setShowAbout(!showAbout)}
          >
            <Text style={styles.infoBtnText}>ⓘ</Text>
          </TouchableOpacity>
        </View>

        {showAbout && (
          <View style={styles.aboutBox}>
            <Text style={styles.aboutText}>
              This product uses the TMDB API but is not endorsed or certified by TMDB.
            </Text>
            <TouchableOpacity onPress={() => setShowAbout(false)}>
              <Text style={styles.aboutClose}>✕ Close</Text>
            </TouchableOpacity>
          </View>
        )}
        <TouchableOpacity
  style={{ position: 'absolute', top: 20, right: 20 }}
  onPress={async () => {
    const { signOut } = await import('firebase/auth');
    const { auth } = await import('../../firebaseConfig');
    await signOut(auth);
  }}
>
  <Text style={{ color: '#6C63FF', fontSize: 13 }}>Sign out</Text>
</TouchableOpacity>

        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search movies & shows..."
            placeholderTextColor="#888"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => handleSearch()}
            returnKeyType="search"
          />
          <TouchableOpacity style={styles.searchBtn} onPress={() => handleSearch()}>
            <Text style={styles.searchBtnText}>Go</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          {['All', 'Movies', 'TV Shows'].map(filter => (
            <TouchableOpacity
              key={filter}
              style={[styles.filterPill, searchFilter === filter && styles.filterPillActive]}
                onPress={() => handleFilterChange(filter)}
            >
              <Text style={[styles.filterPillText, searchFilter === filter && styles.filterPillTextActive]}>
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.genreSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {GENRES.map((genre) => (
              <TouchableOpacity
                key={genre.value}
                style={[
                  styles.genrePill,
                  selectedGenre === genre.value && styles.genrePillActive
                ]}
                onPress={() => handleGenreSelect(genre.value)}
              >
                <Text style={[
                  styles.genrePillText,
                  selectedGenre === genre.value && styles.genrePillTextActive
                ]}>
                  {genre.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {searchResults.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Search Results</Text>
            {searching ? (
              <ActivityIndicator color="#6C63FF" />
            ) : (
              searchResults.map((item, index) => (
                <SearchCard key={index} item={item} />
              ))
            )}
          </View>
        )}

        {showGenre && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{selectedGenre}</Text>
            <Text style={styles.sectionSub}>Top picks in this genre</Text>
            {genreLoading ? (
              <ActivityIndicator color="#6C63FF" style={{ marginTop: 20 }} />
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {genreResults.map((item, index) => (
                  <MovieCard key={index} item={item} />
                ))}
              </ScrollView>
            )}
          </View>
        )}

        {showDefault && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Picked for You</Text>
              <Text style={styles.sectionSub}>Based on your taste</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {movies.map((item, index) => (
                  <MovieCard key={index} item={item} />
                ))}
              </ScrollView>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Trending This Week</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {trending.map((item, index) => (
                  <MovieCard key={index} item={item} />
                ))}
              </ScrollView>
            </View>
          </>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F0F0F' },
  loadingText: { color: '#fff', marginTop: 12, fontSize: 16 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10
  },
  appName: { fontSize: 28, fontWeight: '700', color: '#fff', letterSpacing: 0.5 },
  subtitle: { fontSize: 14, color: '#888', marginTop: 2 },
  infoBtn: { padding: 8 },
  infoBtnText: { color: '#555', fontSize: 20 },
  aboutBox: {
    backgroundColor: '#1E1E1E', marginHorizontal: 20,
    marginBottom: 12, borderRadius: 10, padding: 14,
    borderWidth: 1, borderColor: '#333'
  },
  aboutText: { color: '#888', fontSize: 12, lineHeight: 18, marginBottom: 8 },
  aboutClose: { color: '#6C63FF', fontSize: 12, fontWeight: '500' },
  searchContainer: { flexDirection: 'row', marginHorizontal: 20, marginVertical: 12, gap: 8 },
  searchInput: {
    flex: 1, backgroundColor: '#1E1E1E', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10, color: '#fff', fontSize: 14
  },
  searchBtn: {
    backgroundColor: '#6C63FF', borderRadius: 10,
    paddingHorizontal: 18, justifyContent: 'center'
  },
  searchBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  genreSection: { paddingLeft: 20, marginBottom: 8 },
  genrePill: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: '#1E1E1E', marginRight: 8,
    borderWidth: 1, borderColor: '#333'
  },
  genrePillActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  genrePillText: { color: '#888', fontSize: 13, fontWeight: '500' },
  genrePillTextActive: { color: '#fff' },
  section: { marginBottom: 24, paddingLeft: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#fff', marginBottom: 2 },
  sectionSub: { fontSize: 12, color: '#888', marginBottom: 12 },
  card: { width: 130, marginRight: 12, borderRadius: 12, overflow: 'hidden', backgroundColor: '#1E1E1E' },
  poster: { width: 130, height: 180 },
  noPoster: { backgroundColor: '#2a2a2a', justifyContent: 'center', alignItems: 'center' },
  noPosterText: { fontSize: 32 },
  cardInfo: { padding: 8 },
  cardTitle: { color: '#fff', fontSize: 12, fontWeight: '500', marginBottom: 4 },
  cardMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeBadge: { backgroundColor: '#6C63FF22', color: '#6C63FF', fontSize: 10, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  ratingBadge: { color: '#FFD700', fontSize: 10 },
  searchCard: { flexDirection: 'row', backgroundColor: '#1E1E1E', borderRadius: 10, marginBottom: 10, marginRight: 20, overflow: 'hidden' },
  searchPoster: { width: 60, height: 80 },
  searchInfo: { flex: 1, padding: 10, justifyContent: 'center' },
  searchTitle: { color: '#fff', fontSize: 14, fontWeight: '500', marginBottom: 4 },
  searchMeta: { color: '#888', fontSize: 12 },
  thumbRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
thumbBtn: { padding: 4, borderRadius: 6, backgroundColor: '#2a2a2a' },
thumbActive: { backgroundColor: '#1a3a1a' },
thumbActiveDown: { backgroundColor: '#3a1a1a' },
thumbIcon: { fontSize: 12 },
filterRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 12 },
filterPill: {
  paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
  backgroundColor: '#1E1E1E', borderWidth: 1, borderColor: '#333'
},
filterPillActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
filterPillText: { color: '#888', fontSize: 13, fontWeight: '500' },
filterPillTextActive: { color: '#fff' },
});