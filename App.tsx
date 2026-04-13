import React, { useState } from "react";
import { StatusBar, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import GetStartedScreen from "./src/screens/GetStartedScreen";
import VoiceScreen from "./src/screens/VoiceScreen";
import ChatScreen from "./src/screens/ChatScreen";
import TabBar from "./src/components/TabBar";
import ErrorBoundary from "./src/components/ErrorBoundary";
import { Tab } from "./src/types";

export default function App() {
  const [hasStarted, setHasStarted] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("voice");

  const handleGoBack = () => {
    setHasStarted(false);
  };

  if (!hasStarted) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
        <GetStartedScreen onGetStarted={() => setHasStarted(true)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      {activeTab === "voice" ? (
        <ErrorBoundary>
          <VoiceScreen onBackPress={handleGoBack} />
        </ErrorBoundary>
      ) : (
        <ChatScreen onBackPress={handleGoBack} />
      )}
      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
});
