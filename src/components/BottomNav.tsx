import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Palette } from '@/constants/design';

export type BottomNavTab = 'home' | 'scanner' | 'history' | 'analytics' | 'profile';

type Props = {
  active: BottomNavTab;
};

const tabs = [
  {
    name: 'home',
    label: 'Home',
    icon: 'home-outline',
    activeIcon: 'home',
    route: '/',
  },
  {
    name: 'scanner',
    label: 'Scanner',
    icon: 'scan-outline',
    activeIcon: 'scan',
    route: '/scanner',
  },
  {
    name: 'history',
    label: 'History',
    icon: 'receipt-outline',
    activeIcon: 'receipt',
    route: '/history',
  },
  {
    name: 'analytics',
    label: 'Analytics',
    icon: 'bar-chart-outline',
    activeIcon: 'bar-chart',
    route: '/analytics',
  },
  {
    name: 'profile',
    label: 'Profile',
    icon: 'person-outline',
    activeIcon: 'person',
    route: '/profile',
  },
] as const;

export default function BottomNav({ active }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {tabs.map((tab) => {
        const isActive = active === tab.name;

        return (
          <TouchableOpacity
            key={tab.name}
            style={styles.navItem}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tab.label}
            onPress={() => {
              if (!isActive) {
                router.replace(tab.route);
              }
            }}
          >
            <View style={[styles.iconContainer, isActive && styles.activeIconContainer]}>
              <Ionicons
                name={isActive ? tab.activeIcon : tab.icon}
                size={21}
                color={isActive ? Palette.primary : Palette.textMuted}
              />
            </View>

            <Text style={[styles.navText, isActive && styles.activeText]}>{tab.label}</Text>

            <View style={[styles.activeIndicator, !isActive && styles.hiddenIndicator]} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Palette.surfaceMuted,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconContainer: {
    width: 44,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIconContainer: {
    backgroundColor: Palette.primarySoft,
  },
  navText: {
    color: Palette.textMuted,
    fontSize: 10,
    fontWeight: '500',
  },
  activeText: {
    color: Palette.primary,
    fontWeight: '700',
  },
  activeIndicator: {
    width: 14,
    height: 3,
    borderRadius: 5,
    backgroundColor: Palette.primary,
    marginTop: 1,
  },
  hiddenIndicator: {
    backgroundColor: 'transparent',
  },
});
