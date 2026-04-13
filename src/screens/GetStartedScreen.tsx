import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import Icon from "@react-native-vector-icons/ionicons";

interface GetStartedScreenProps {
  onGetStarted: () => void;
}

export default function GetStartedScreen({ onGetStarted }: GetStartedScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Voice Agent</Text>
        <Text style={styles.subtitle}>Your AI Voice Assistant</Text>
        <Text style={styles.description}>
          Experience seamless conversations with our intelligent voice-powered assistant. 
          Ask questions, get answers, and accomplish tasks with just your voice.
        </Text>
      </View>

      <TouchableOpacity style={styles.button} onPress={onGetStarted}>
        <View style={styles.buttonContent}>
          <Text style={styles.buttonText}>Get Started</Text>
          <Icon name="arrow-forward" size={20} color="#FFFFFF" style={styles.buttonIcon} />
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  title: {
    fontSize: 40,
    fontWeight: "bold",
    color: "#0c104d",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#566577",
    textAlign: "center",
  },
  description: {
    fontSize: 16,
    color: "#4f5661",
    textAlign: "center",
    lineHeight: 24,
    marginTop: 16,
  },
  button: {
    width: "100%",
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: "#3B82F6",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  buttonIcon: {
    marginLeft: 4,
  },
});
