import { useState, useRef, useEffect } from "react";
import {
  View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, FlatList,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { getProjects, sendMessage, Project } from "../../lib/api";
import { colors, spacing, radius, font } from "../../lib/theme";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export default function Chat() {
  const { projectId: initialProjectId } = useLocalSearchParams<{ projectId?: string }>();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>(initialProjectId ?? "");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    getProjects().then(p => {
      setProjects(p);
      if (!selectedProject && p.length > 0) setSelectedProject(p[0].id);
    }).catch(() => {});
  }, []);

  async function handleSend() {
    const text = input.trim();
    if (!text || !selectedProject || sending) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: "user", content: text };
    setMessages(m => [...m, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await sendMessage(selectedProject, text, conversationId);
      setConversationId(res.conversation_id);
      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: res.reply,
      };
      setMessages(m => [...m, assistantMsg]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e: unknown) {
      const errMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: `❌ ${e instanceof Error ? e.message : "Something went wrong. Please try again."}`,
      };
      setMessages(m => [...m, errMsg]);
    } finally {
      setSending(false);
    }
  }

  const project = projects.find(p => p.id === selectedProject);

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>

      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>🤖 KEN Chat</Text>
        {project && <Text style={s.projectName} numberOfLines={1}>{project.name}</Text>}
      </View>

      {/* Project picker */}
      {projects.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.picker}>
          {projects.map(p => (
            <TouchableOpacity
              key={p.id}
              style={[s.pickerChip, selectedProject === p.id && s.pickerChipActive]}
              onPress={() => { setSelectedProject(p.id); setMessages([]); setConversationId(undefined); }}
            >
              <Text style={[s.pickerText, selectedProject === p.id && s.pickerTextActive]} numberOfLines={1}>
                {p.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Messages */}
      <ScrollView
        ref={scrollRef}
        style={s.messages}
        contentContainerStyle={s.messagesContent}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd()}
      >
        {messages.length === 0 && (
          <View style={s.welcome}>
            <Text style={s.welcomeEmoji}>🤖</Text>
            <Text style={s.welcomeTitle}>Ask KEN anything</Text>
            <Text style={s.welcomeSub}>
              Analyse risks, check milestones, review budget, generate reports — KEN knows your project.
            </Text>
            <View style={s.suggestions}>
              {[
                "What are the critical risks on this project?",
                "Summarise the current project status",
                "Are any milestones at risk?",
                "What's the budget burn rate?",
              ].map(s2 => (
                <TouchableOpacity key={s2} style={s.suggestion} onPress={() => setInput(s2)}>
                  <Text style={s.suggestionText}>{s2}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {messages.map(msg => (
          <View key={msg.id} style={[s.bubble, msg.role === "user" ? s.bubbleUser : s.bubbleAssistant]}>
            {msg.role === "assistant" && <Text style={s.bubbleLabel}>KEN</Text>}
            <Text style={[s.bubbleText, msg.role === "user" ? s.bubbleTextUser : s.bubbleTextAssistant]}>
              {msg.content}
            </Text>
          </View>
        ))}

        {sending && (
          <View style={s.typing}>
            <ActivityIndicator color={colors.primary} size="small" />
            <Text style={s.typingText}>KEN is thinking…</Text>
          </View>
        )}
      </ScrollView>

      {/* Input */}
      <View style={s.inputBar}>
        <TextInput
          style={s.input}
          placeholder="Ask KEN…"
          placeholderTextColor={colors.textLight}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={500}
          onSubmitEditing={handleSend}
        />
        <TouchableOpacity style={[s.sendBtn, (!input.trim() || sending) && s.sendBtnDisabled]} onPress={handleSend} disabled={!input.trim() || sending}>
          <Text style={s.sendIcon}>{sending ? "⏳" : "↑"}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { padding: spacing.md, paddingTop: 60, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: "#fff" },
  title: { fontSize: font.xl, fontWeight: "800", color: colors.text },
  projectName: { fontSize: font.sm, color: colors.textMid, marginTop: 2 },
  picker: { padding: spacing.sm, paddingHorizontal: spacing.md, gap: spacing.xs },
  pickerChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border },
  pickerChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  pickerText: { fontSize: 13, color: colors.textMid, fontWeight: "500" },
  pickerTextActive: { color: colors.primaryDark, fontWeight: "700" },
  messages: { flex: 1 },
  messagesContent: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.lg },
  welcome: { alignItems: "center", paddingTop: spacing.xl, gap: spacing.md },
  welcomeEmoji: { fontSize: 48 },
  welcomeTitle: { fontSize: font.xl, fontWeight: "700", color: colors.text },
  welcomeSub: { fontSize: font.sm, color: colors.textMid, textAlign: "center", lineHeight: 20, maxWidth: 280 },
  suggestions: { gap: spacing.xs, width: "100%" },
  suggestion: {
    backgroundColor: "#fff", borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border,
  },
  suggestionText: { fontSize: font.sm, color: colors.primary, fontWeight: "500" },
  bubble: { maxWidth: "85%", borderRadius: radius.md, padding: spacing.md },
  bubbleUser: { alignSelf: "flex-end", backgroundColor: colors.primary },
  bubbleAssistant: { alignSelf: "flex-start", backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border },
  bubbleLabel: { fontSize: 11, fontWeight: "700", color: colors.primaryDark, marginBottom: 4 },
  bubbleText: { fontSize: font.base, lineHeight: 22 },
  bubbleTextUser: { color: "#fff" },
  bubbleTextAssistant: { color: colors.text },
  typing: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md },
  typingText: { color: colors.textLight, fontSize: font.sm },
  inputBar: {
    flexDirection: "row", alignItems: "flex-end", gap: spacing.sm,
    padding: spacing.md, backgroundColor: "#fff",
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  input: {
    flex: 1, backgroundColor: colors.bg, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: spacing.md, paddingVertical: 10,
    fontSize: font.base, color: colors.text, maxHeight: 100,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
  },
  sendBtnDisabled: { backgroundColor: colors.border },
  sendIcon: { color: "#fff", fontSize: 18, fontWeight: "700" },
});
