import React, { useEffect, useRef } from "react";
import { View, TouchableOpacity, Text, StyleSheet, Animated, Dimensions } from "react-native";
import Icon from "@react-native-vector-icons/ionicons";
import { Tab } from "../types";

interface TabBarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const TABS: { key: Tab; label: string; icon: string; iconActive: string }[] = [
  { key: "voice", label: "Voice", icon: "mic-outline",           iconActive: "mic" },
  { key: "chat",  label: "Chat",  icon: "chatbubble-outline",    iconActive: "chatbubble" },
];

const TAB_WIDTH = Dimensions.get("window").width / TABS.length;
const INDICATOR_W = 32;

export default function TabBar({ activeTab, onTabChange }: TabBarProps) {
  const indicatorX = useRef(new Animated.Value(TAB_WIDTH / 2 - INDICATOR_W / 2)).current;
  const iconScales = useRef(TABS.map(() => new Animated.Value(1))).current;

  useEffect(() => {
    const idx = TABS.findIndex(t => t.key === activeTab);
    Animated.spring(indicatorX, {
      toValue: TAB_WIDTH * idx + TAB_WIDTH / 2 - INDICATOR_W / 2,
      friction: 6,
      tension: 80,
      useNativeDriver: false,
    }).start();

    Animated.sequence([
      Animated.timing(iconScales[idx], { toValue: 1.3, duration: 120, useNativeDriver: true }),
      Animated.spring(iconScales[idx], { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [activeTab]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.indicator, { left: indicatorX }]} />
      {TABS.map((tab, idx) => {
        const active = activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tab}
            onPress={() => onTabChange(tab.key)}
            activeOpacity={0.7}>
            <Animated.View style={{ transform: [{ scale: iconScales[idx] }] }}>
              <Icon
                name={(active ? tab.iconActive : tab.icon) as any}
                size={22}
                color={active ? "#3B82F6" : "#475569"}
              />
            </Animated.View>
            <Text style={[styles.label, active && styles.labelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "#0F172A",
    borderTopWidth: 1,
    borderTopColor: "#1E293B",
    paddingBottom: 8,
    position: "relative",
  },
   indicator: {
     position: "absolute",
     top: 0,
     width: INDICATOR_W,
     height: 3,
     borderRadius: 1,
     backgroundColor: "#FFFFFF",
   },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    gap: 3,
  },
  label: {
    color: "#475569",
    fontSize: 12,
    fontWeight: "600",
  },
  labelActive: {
    color: "#3B82F6",
  },
});
