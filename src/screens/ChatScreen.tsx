import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import Icon from "@react-native-vector-icons/ionicons";
import Header from "../components/Header";
import { Message } from "../types";

// ─── Mock agent replies ────────────────────────────────────────────────────────

const MOCK_REPLIES = [
  "That's a great question! Let me think about it.",
  "I understand. Can you tell me more?",
  "Sure! Here's what I know about that topic.",
  "Interesting! I'd be happy to help with that.",
  "Let me process that for you.",
];

function getMockReply(): string {
  return MOCK_REPLIES[Math.floor(Math.random() * MOCK_REPLIES.length)];
}

interface ChatScreenProps {
  onBackPress?: () => void;
}

// ─── ChatScreen ────────────────────────────────────────────────────────────────

export default function ChatScreen({ onBackPress }: ChatScreenProps) {
  const [messages, setMessages] = useState<Message[]>([
    { id: "a0", role: "agent", text: "Hi! I'm your chat assistant. Type a message to get started." },
  ]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);

  const scrollToBottom = () =>
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

  const sendMessage = () => {
    const text = inputText.trim();
    if (!text) return;

    const userMsg: Message = { id: `u${Date.now()}`, role: "user", text };
    setMessages(prev => [...prev, userMsg]);
    setInputText("");
    setIsTyping(true);
    scrollToBottom();

    // Simulate agent thinking + reply
    setTimeout(() => {
      const agentMsg: Message = { id: `a${Date.now()}`, role: "agent", text: getMockReply() };
      setMessages(prev => [...prev, agentMsg]);
      setIsTyping(false);
      scrollToBottom();
    }, 1200);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Header 
        title="Chat Agent" 
        iconName="chatbubble-ellipses-outline" 
        subtitle="Ask me anything"
        showBackButton={true}
        onBackPress={onBackPress}
      />

      {/* Messages */}
      <ScrollView
        ref={scrollRef}
        style={styles.messageList}
        contentContainerStyle={styles.messageContent}>
        {messages.map(msg => (
          <View
            key={msg.id}
            style={[styles.bubble, msg.role === "user" ? styles.userBubble : styles.agentBubble]}>
            <Text style={styles.bubbleRole}>{msg.role === "user" ? "You" : "Agent"}</Text>
            <Text style={styles.bubbleText}>{msg.text}</Text>
          </View>
        ))}
        {isTyping && (
          <View style={[styles.bubble, styles.agentBubble]}>
            <Text style={styles.typingText}>Agent is typing…</Text>
          </View>
        )}
      </ScrollView>

      {/* Input bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Type a message…"
          placeholderTextColor="#475569"
          onSubmitEditing={sendMessage}
          returnKeyType="send"
          multiline
        />
        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={sendMessage}
          disabled={!inputText.trim()}
          activeOpacity={0.7}>
          <Icon name="send" size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#ffffff" },

  messageList: { flex: 1, paddingHorizontal: 16 },
  messageContent: { paddingVertical: 16, gap: 10 },

  bubble: { maxWidth: "80%", borderRadius: 14, padding: 12 },
  agentBubble: { alignSelf: "flex-start", backgroundColor: "#8949ff", borderBottomLeftRadius: 4 },
  userBubble:  { alignSelf: "flex-end",   backgroundColor: "#1D4ED8", borderBottomRightRadius: 4 },
  bubbleRole: { color: "#c7c7c7", fontSize: 12, fontWeight: "600", marginBottom: 4 },
  bubbleText: { color: "#F1F5F9", fontSize: 15, lineHeight: 22 },
  typingText: { color: "#64748B", fontSize: 13, fontStyle: "italic" },

  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#1E293B",
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: "#e5effd",
    color: "#000000",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#3B82F6",
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    backgroundColor: "#1E3A5F",
  },
});
