
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";

const expenses = [
  { id: "1", name: "Grocery Store", date: "Today, 10:30 AM", amount: "Rs. 2,500", icon: "🛒" },
  { id: "2", name: "Metro Cash & Carry", date: "Yesterday", amount: "Rs. 4,800", icon: "🏪" },
  { id: "3", name: "Coffee Shop", date: "02 Dec, 2026", amount: "Rs. 650", icon: "☕" },
];

export default function Dashboard() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#101827" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>WELCOME BACK 👋</Text>
            <Text style={styles.heading}>Your Expenses</Text>
          </View>
          <View style={styles.profile}>
            <Text style={styles.profileText}>TA</Text>
          </View>
        </View>

        {/* Main Spending Card */}
        <View style={styles.mainCard}>
          <Text style={styles.cardLabel}>TOTAL EXPENSES</Text>
          <Text style={styles.totalAmount}>Rs. 12,450</Text>
          <Text style={styles.cardSubtext}>Your recorded spending</Text>

          <View style={styles.cardFooter}>
            <View>
              <Text style={styles.footerLabel}>THIS MONTH</Text>
              <Text style={styles.footerValue}>Rs. 8,950</Text>
            </View>
            <View>
              <Text style={styles.footerLabel}>RECEIPTS</Text>
              <Text style={styles.footerValue}>12</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => router.push("/scanner")}
        >
          <View style={styles.scanIcon}>
            <Text style={{ fontSize: 25 }}>📷</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.scanTitle}>Scan New Receipt</Text>
            <Text style={styles.scanSubtitle}>
              Capture or upload a receipt
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* Recent Expenses */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Expenses</Text>
          <TouchableOpacity onPress={() => router.push("/history")}>
            <Text style={styles.seeAll}>See All →</Text>
          </TouchableOpacity>
        </View>

        {expenses.map((item) => (
          <View style={styles.expenseCard} key={item.id}>
            <View style={styles.expenseIcon}>
              <Text style={{ fontSize: 23 }}>{item.icon}</Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.expenseName}>{item.name}</Text>
              <Text style={styles.expenseDate}>{item.date}</Text>
            </View>

            <Text style={styles.expenseAmount}>{item.amount}</Text>
          </View>
        ))}

        {/* Bottom Note */}
        <View style={styles.note}>
          <Text style={styles.noteText}>
            💡 Keep track of every expense, one receipt at a time.
          </Text>
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem}>
          <Text style={styles.navIcon}>⌂</Text>
          <Text style={styles.activeNavText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push("/scanner")}
        >
          <Text style={styles.navIcon}>▣</Text>
          <Text style={styles.navText}>Scanner</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push("/history")}
        >
          <Text style={styles.navIcon}>▤</Text>
          <Text style={styles.navText}>History</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push("/analytics")}
        >
          <Text style={styles.navIcon}>▥</Text>
          <Text style={styles.navText}>Analytics</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#101827",
    paddingTop: 45,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 22,
    marginBottom: 25,
  },
  greeting: {
    color: "#8B9BB4",
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: "700",
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 7,
  },
  profile: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "#1F3445",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2D5960",
  },
  profileText: {
    color: "#42D6BE",
    fontWeight: "bold",
    fontSize: 16,
  },
  mainCard: {
    marginHorizontal: 20,
    backgroundColor: "#176B68",
    padding: 23,
    borderRadius: 22,
    marginBottom: 28,
  },
  cardLabel: {
    color: "#B8E9DF",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  totalAmount: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "bold",
    marginTop: 10,
  },
  cardSubtext: {
    color: "#C1E5DE",
    fontSize: 12,
    marginTop: 5,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#47938A",
    marginTop: 23,
    paddingTop: 17,
  },
  footerLabel: {
    color: "#B8E9DF",
    fontSize: 10,
    letterSpacing: 1,
  },
  footerValue: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 6,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 22,
    marginBottom: 15,
  },
  scanButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#2A3B4D",
    marginBottom: 27,
  },
  scanIcon: {
    width: 49,
    height: 49,
    borderRadius: 14,
    backgroundColor: "#263D4B",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 13,
  },
  scanTitle: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  scanSubtitle: {
    color: "#8B9BB4",
    fontSize: 11,
    marginTop: 5,
  },
  arrow: {
    color: "#42D6BE",
    fontSize: 28,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingRight: 22,
  },
  seeAll: {
    color: "#42D6BE",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 15,
  },
  expenseCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    marginBottom: 11,
    padding: 14,
    borderRadius: 15,
  },
  expenseIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: "#29394A",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  expenseName: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 13,
  },
  expenseDate: {
    color: "#8494AA",
    fontSize: 10,
    marginTop: 5,
  },
  expenseAmount: {
    color: "#42D6BE",
    fontSize: 12,
    fontWeight: "bold",
  },
  note: {
    margin: 20,
    padding: 15,
    backgroundColor: "#1B293A",
    borderRadius: 13,
    marginBottom: 25,
  },
  noteText: {
    color: "#A8B7CA",
    fontSize: 11,
    textAlign: "center",
  },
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
  },
  navIcon: {
    color: "#A1B0C3",
    fontSize: 22,
  },
  navText: {
    color: "#8494AA",
    fontSize: 10,
  },
  activeNavText: {
    color: "#42D6BE",
    fontSize: 10,
    fontWeight: "bold",
  },
});
