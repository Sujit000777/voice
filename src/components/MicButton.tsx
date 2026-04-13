import React, { useRef, useEffect } from "react";
import { TouchableOpacity, StyleSheet, Animated } from "react-native";
import Icon from "@react-native-vector-icons/ionicons";

interface MicButtonProps {
  onPress: () => void;
  isListening: boolean;
  isConnecting?: boolean;
}

export default function MicButton({ onPress, isListening, isConnecting }: MicButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation for connecting state
  useEffect(() => {
    if (isConnecting) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isConnecting, pulseAnim]);

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.5, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Animated.View style={[
        styles.buttonContainer,
        isConnecting && { transform: [{ scale: pulseAnim }] }
      ]}>
        <TouchableOpacity
          style={[
            styles.button,
            isListening && styles.active,
            isConnecting && styles.connecting
          ]}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}>
          <Icon
            name={isListening ? "stop" : "mic"}
            size={32}
            color="#fff"
          />
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  buttonContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#3B82F6",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  active: {
    backgroundColor: "#e61010",
  },
  connecting: {
    backgroundColor: "#0EA5E9",
    opacity: 0.8,
  },
});
