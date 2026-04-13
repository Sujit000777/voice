import React, { useEffect } from "react";
import {
  View,
  StyleSheet,
  Text,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import Header from "../components/Header";
import MicButton from "../components/MicButton";
import { usePipecatVoice, type ConnectionState } from "../hooks/usePipecatVoice";

interface VoiceScreenProps {
  onBackPress?: () => void;
}

const STATUS_MESSAGES: Record<ConnectionState, string> = {
  idle:       "Tap mic to start",
  connecting: "Connecting to voice assistant...",
  connected:  "Connected! Getting ready...",
  listening:  "Listening... Speak now",
  processing: "Processing your message...",
  speaking:   "Assistant is responding...",
  error:      "Connection error. Tap to retry",
};

// ─── VoiceScreen ─────────────────────────────────────────────────────────────

export default function VoiceScreen({ onBackPress }: VoiceScreenProps) {
  const {
    connectionState,
    isRecording,
    error,
    userTranscript,
    botTranscript,
    startSession,
    stopSession,
    toggleRecording,
    clearError,
  } = usePipecatVoice();

  // Auto-connect when screen mounts; clean up on unmount.
  // We call stopSession(true) to defer by 500 ms so React 19 Strict Mode's
  // fast remount can cancel the cleanup via pendingStopRef before it fires.
  useEffect(() => {
    startSession();
    return () => { stopSession(true); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (error) console.warn("[VoiceScreen] error:", error);
  }, [error]);

  const handleMicPress = async () => {
    if (connectionState === "error") {
      clearError();
      await startSession();
    } else {
      await toggleRecording();
    }
  };

  const handleBackPress = async () => {
    await stopSession();
    onBackPress?.();
  };

  const isConnecting = connectionState === "connecting" || connectionState === "connected";
  const isActive     = isRecording || connectionState === "processing" || connectionState === "speaking";

  return (
    <View style={styles.container}>
      <Header
        title="Voice Agent"
        iconName="mic-circle-outline"
        subtitle={STATUS_MESSAGES[connectionState]}
        showBackButton={true}
        onBackPress={handleBackPress}
      />

      {/* Transcript area */}
      <ScrollView
        style={styles.transcriptArea}
        contentContainerStyle={styles.transcriptContent}>

        {!!userTranscript && (
          <View style={styles.bubble}>
            <Text style={styles.bubbleLabel}>You</Text>
            <Text style={styles.bubbleText}>{userTranscript}</Text>
          </View>
        )}

        {!!botTranscript && (
          <View style={[styles.bubble, styles.botBubble]}>
            <Text style={styles.bubbleLabel}>Assistant</Text>
            <Text style={styles.bubbleText}>{botTranscript}</Text>
          </View>
        )}

        {!userTranscript && !botTranscript && connectionState === "listening" && (
          <Text style={styles.hintText}>Go ahead — I am listening…</Text>
        )}
      </ScrollView>

      {/* Connecting indicator */}
      {isConnecting && !isActive && (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color="#3B82F6" />
          <Text style={styles.statusRowText}>
            {connectionState === "connecting" ? "Connecting…" : "Initialising bot…"}
          </Text>
        </View>
      )}

      {/* Error banner */}
      {connectionState === "error" && !!error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Mic button */}
      <View style={styles.controls}>
        <MicButton
          onPress={handleMicPress}
          isListening={isActive || isRecording}
          isConnecting={isConnecting && !isActive}
        />
        <Text style={styles.statusLabel}>{STATUS_MESSAGES[connectionState]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  transcriptArea: {
    flex: 1,
    paddingHorizontal: 16,
  },
  transcriptContent: {
    paddingVertical: 16,
    gap: 12,
  },

  bubble: {
    alignSelf: "flex-end",
    maxWidth: "80%",
    backgroundColor: "#1D4ED8",
    borderRadius: 14,
    borderBottomRightRadius: 4,
    padding: 12,
  },
  botBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#8949ff",
    borderBottomRightRadius: 14,
    borderBottomLeftRadius: 4,
  },
  bubbleLabel: {
    color: "#c7c7c7",
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 4,
  },
  bubbleText: {
    color: "#F1F5F9",
    fontSize: 15,
    lineHeight: 22,
  },

  hintText: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 14,
    fontStyle: "italic",
    marginTop: 32,
  },

  statusRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  statusRowText: {
    fontSize: 12,
    color: "#3B82F6",
    fontWeight: "600",
  },

  errorBox: {
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#FEE2E2",
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#EF4444",
  },
  errorText: {
    fontSize: 13,
    color: "#DC2626",
    fontWeight: "500",
  },

  controls: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 8,
  },
  statusLabel: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "500",
  },
});
