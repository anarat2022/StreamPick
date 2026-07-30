const functions = require('firebase-functions');
const fetch = require('node-fetch');

const CLAUDE_KEY = process.env.CLAUDE_KEY;
const TMDB_TOKEN = process.env.TMDB_TOKEN;
const OMDB_KEY = process.env.OMDB_KEY;

exports.getAIReviews = functions.https.onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(204).send(''); return; }

  const { title, type, year, genre, rating, plot } = req.body;
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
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
        messages: [{ role: 'user', content: `Write 3 short reviews for ${title} (${type === 'series' ? 'TV Series' : 'Film'}, ${year}). Genre: ${genre}. IMDb: ${rating}. Plot: ${plot}` }]
      })
    });
    const data = await response.json();
    const text = data.content?.[0]?.text || '[]';
    const clean = text.replace(/```json|```/g, '').trim();
    const reviews = JSON.parse(clean);
    res.json({ reviews });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

exports.getAIChat = functions.https.onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(204).send(''); return; }

  const { messages, systemPrompt } = req.body;
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CLAUDE_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        system: systemPrompt,
        messages: messages
      })
    });
    const data = await response.json();
    const reply = data.content?.[0]?.text || "I couldn't find anything. Try describing a different vibe!";
    res.json({ reply });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

exports.tmdbProxy = functions.https.onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(204).send(''); return; }

  const { endpoint } = req.query;
  try {
    const response = await fetch(
      `https://api.themoviedb.org/3${endpoint}`,
      { headers: { Authorization: `Bearer ${TMDB_TOKEN}`, 'Content-Type': 'application/json' } }
    );
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

exports.omdbProxy = functions.https.onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(204).send(''); return; }

  const { title, plot } = req.query;
  try {
    const response = await fetch(
      `https://www.omdbapi.com/?apikey=${OMDB_KEY}&t=${encodeURIComponent(title)}&plot=${plot || 'full'}`
    );
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});