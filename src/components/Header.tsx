import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import Icon from "@react-native-vector-icons/ionicons";

interface HeaderProps {
  title: string;
  subtitle?: string;
  iconName?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
}

export default function Header({ title, subtitle, iconName, showBackButton, onBackPress }: HeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {showBackButton && (
          <TouchableOpacity onPress={onBackPress} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#3B82F6" />
          </TouchableOpacity>
        )}
        <View style={styles.row}>
          {iconName && (
            <Icon name={iconName as any} size={24} color="#3B82F6" style={styles.icon} />
          )}
          <Text style={styles.title}>{title}</Text>
        </View>
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 30,
    paddingBottom: 12,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  backButton: {
    padding: 8,
    position: "absolute",
    left: 16,
  },
  icon: {
    marginRight: 8,
  },
  title: {
    color: "#09233d",
    fontSize: 20,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 2,
  },
});
