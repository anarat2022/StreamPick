import { useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput, TouchableOpacity,
  View
} from 'react-native';

const CLAUDE_KEY ="REPLACE_WITH_KEY";


function renderMessageText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <Text key={index} style={styles.boldText}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    return <Text key={index}>{part}</Text>;
  });
}

const SUGGESTIONS = [
  "Something like Breaking Bad but shorter",
  "A feel-good movie for Friday night",
  "Best crime dramas of all time",
  "Something mind-bending under 2 hours",
  "A show I can binge in a weekend",
  "Something like Parasite but lighter",
];

export default function ChatScreen() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hi! I'm your StreamPick AI. Tell me what vibe you're in the mood for and I'll find you the perfect movie or show to watch. 🎬"
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  const sendMessage = async (text?: string) => {
    const userMessage = text || input.trim();
    if (!userMessage) return;

    const newMessages = [...messages, { role: 'user', text: userMessage }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const conversationHistory = newMessages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }]
      }));

      const systemPrompt = `You are StreamPick's AI recommendation assistant. You help users find movies and TV shows to watch based on their mood, preferences, and vibes. 

When recommending:
- Give 3-5 specific recommendations with title, year, and a one-sentence reason why they'd like it
- Keep responses conversational and friendly
- Ask follow-up questions if needed to narrow down recommendations
- Consider both movies and TV shows unless specified
- Format recommendations clearly with the title bold-like using ALL CAPS for titles

Keep responses concise and helpful. Never recommend more than 5 titles at once.`;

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
    system: systemPrompt,
    messages: conversationHistory.map(m => ({
      role: m.role === 'model' ? 'assistant' : m.role,
      content: m.parts[0].text
    }))
  })
});

      const data = await res.json();

      if (data.error) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          text: "I'm having trouble connecting right now. Please try again in a moment."
        }]);
        return;
      }

      const reply = data.content?.[0]?.text || "I couldn't find anything. Try describing a different vibe!";
      setMessages(prev => [...prev, { role: 'assistant', text: reply }]);

    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        text: "Something went wrong. Please try again."
      }]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AI Recommendations</Text>
        <Text style={styles.headerSub}>Describe a vibe, get perfect picks</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((msg, index) => (
            <View
              key={index}
              style={[
                styles.messageBubble,
                msg.role === 'user' ? styles.userBubble : styles.aiBubble
              ]}
            >
              {msg.role === 'assistant' && (
                <Text style={styles.aiLabel}>✦ StreamPick AI</Text>
              )}
              <Text style={[
                styles.messageText,
                msg.role === 'user' ? styles.userText : styles.aiText
              ]}>
                {msg.role === 'assistant' ? renderMessageText(msg.text) : msg.text}
              </Text>
            </View>
          ))}

          {loading && (
            <View style={styles.aiBubble}>
              <Text style={styles.aiLabel}>✦ StreamPick AI</Text>
              <ActivityIndicator color="#6C63FF" size="small" style={{ marginTop: 4 }} />
            </View>
          )}

          {messages.length === 1 && (
            <View style={styles.suggestionsContainer}>
              <Text style={styles.suggestionsLabel}>Try asking:</Text>
              {SUGGESTIONS.map((suggestion, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.suggestionPill}
                  onPress={() => sendMessage(suggestion)}
                >
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Describe what you're in the mood for..."
            placeholderTextColor="#555"
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={200}
            onSubmitEditing={() => sendMessage()}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}
            onPress={() => sendMessage()}
            disabled={!input.trim() || loading}
          >
            <Text style={styles.sendBtnText}>→</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, borderBottomWidth: 0.5, borderBottomColor: '#222' },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff' },
  headerSub: { fontSize: 13, color: '#888', marginTop: 2 },
  messagesContainer: { flex: 1, padding: 16 },
  messageBubble: { marginBottom: 12, maxWidth: '85%', borderRadius: 16, padding: 12 },
  userBubble: { backgroundColor: '#6C63FF', alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: '#1E1E1E', alignSelf: 'flex-start', borderBottomLeftRadius: 4, maxWidth: '90%' },
  aiLabel: { fontSize: 10, color: '#6C63FF', fontWeight: '600', marginBottom: 4, letterSpacing: 0.5 },
  messageText: { fontSize: 15, lineHeight: 22 },
  userText: { color: '#fff' },
  aiText: { color: '#ddd' },
  boldText: { fontWeight: '700', color: '#fff' },
  suggestionsContainer: { marginTop: 8, marginBottom: 16 },
  suggestionsLabel: { fontSize: 12, color: '#555', marginBottom: 10 },
  suggestionPill: {
    backgroundColor: '#1A1A2E', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
    marginBottom: 8, borderWidth: 1, borderColor: '#6C63FF33'
  },
  suggestionText: { color: '#9B94FF', fontSize: 13 },
  inputContainer: {
    flexDirection: 'row', padding: 12, gap: 10,
    borderTopWidth: 0.5, borderTopColor: '#222',
    backgroundColor: '#0F0F0F'
  },
  input: {
    flex: 1, backgroundColor: '#1E1E1E', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 10,
    color: '#fff', fontSize: 14, maxHeight: 100
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#6C63FF', justifyContent: 'center', alignItems: 'center'
  },
  sendBtnDisabled: { backgroundColor: '#333' },
  sendBtnText: { color: '#fff', fontSize: 20, fontWeight: '600' },
});