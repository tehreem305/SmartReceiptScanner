
import { useRouter } from "expo-router";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

type Props = {
  active: "home" | "scanner" | "history" | "analytics";
};

export default function BottomNav({ active }: Props) {
  const router = useRouter();

  const tabs = [
    { name: "home", label: "Home", icon: "⌂", route: "/" },
    { name: "scanner", label: "Scanner", icon: "▣", route: "/scanner" },
    { name: "history", label: "History", icon: "▤", route: "/history" },
    { name: "analytics", label: "Analytics", icon: "▥", route: "/analytics" },
  ] as const;

  return (
    <View style={styles.bottomNav}>
      {tabs.map((tab) => {
        const isActive = active === tab.name;

        return (
          <TouchableOpacity
            key={tab.name}
            style={styles.navItem}
            onPress={() => router.replace(tab.route)}
          >
            <Text
              style={[
                styles.navIcon,
                isActive && styles.activeText,
              ]}
            >
              {tab.icon}
            </Text>

            <Text
              style={[
                styles.navText,
                isActive && styles.activeText,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#172334",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#29394A",
  },
  navItem: {
    alignItems: "center",
    gap: 3,
    flex: 1,
  },
  navIcon: {
    color: "#A1B0C3",
    fontSize: 22,
  },
  navText: {
    color: "#8494AA",
    fontSize: 10,
  },
  activeText: {
    color: "#42D6BE",
    fontWeight: "bold",
  },
});
