
import { useState } from "react";
import {
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import BottomNav from "../components/BottomNav";

type Period = "Week" | "Month" | "Year";

const analyticsData = {
  Week: {
    total: 5800,
    average: 829,
    change: "12%",
    bars: [
      { day: "Mon", amount: 450 },
      { day: "Tue", amount: 800 },
      { day: "Wed", amount: 350 },
      { day: "Thu", amount: 1100 },
      { day: "Fri", amount: 650 },
      { day: "Sat", amount: 1500 },
      { day: "Sun", amount: 950 },
    ],
  },
  Month: {
    total: 17450,
    average: 582,
    change: "8%",
    bars: [
      { day: "W1", amount: 3500 },
      { day: "W2", amount: 4800 },
      { day: "W3", amount: 2900 },
      { day: "W4", amount: 6250 },
    ],
  },
  Year: {
    total: 185000,
    average: 15417,
    change: "15%",
    bars: [
      { day: "Jan", amount: 11000 },
      { day: "Feb", amount: 14500 },
      { day: "Mar", amount: 12000 },
      { day: "Apr", amount: 18000 },
      { day: "May", amount: 16000 },
      { day: "Jun", amount: 21000 },
    ],
  },
};

const categories = [
  { name: "Shopping", amount: 7300, color: "#42D6BE", icon: "🛍️" },
  { name: "Food", amount: 3500, color: "#F5B85C", icon: "🍔" },
  { name: "Transport", amount: 2000, color: "#6CA8FF", icon: "🚗" },
  { name: "Education", amount: 1500, color: "#B18AFF", icon: "📚" },
  { name: "Health", amount: 1000, color: "#F08080", icon: "💊" },
];

const formatAmount = (amount: number) =>
  "Rs. " + amount.toLocaleString("en-PK");

export default function AnalyticsScreen() {
  const [period, setPeriod] = useState<Period>("Month");

  const currentData = analyticsData[period];

  const maxAmount = Math.max(
    ...currentData.bars.map((item) => item.amount)
  );

  const categoryTotal = categories.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const highestCategory = categories.reduce((highest, item) =>
    item.amount > highest.amount ? item : highest
  );

  const highestTransaction = {
    name: "Metro Cash & Carry",
    amount: 4800,
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#101827" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Analytics</Text>
            <Text style={styles.headerSubtitle}>
              Understand your spending habits
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Text style={{ fontSize: 23 }}>📊</Text>
          </View>
        </View>

        {/* Period Filter */}
        <View style={styles.filterContainer}>
          {(["Week", "Month", "Year"] as Period[]).map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.filterButton,
                period === item && styles.activeFilter,
              ]}
              onPress={() => setPeriod(item)}
            >
              <Text
                style={[
                  styles.filterText,
                  period === item && styles.activeFilterText,
                ]}
              >
                This {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Total Spending */}
        <View style={styles.totalCard}>
          <Text style={styles.cardLabel}>TOTAL SPENDING</Text>

          <Text style={styles.totalAmount}>
            {formatAmount(currentData.total)}
          </Text>

          <View style={styles.changeRow}>
            <Text style={styles.changeBadge}>
              ↗ {currentData.change}
            </Text>
            <Text style={styles.changeText}>
              Spending trend indicator
            </Text>
          </View>

          <View style={styles.totalFooter}>
            <View>
              <Text style={styles.footerLabel}>DAILY AVERAGE</Text>
              <Text style={styles.footerValue}>
                {formatAmount(currentData.average)}
              </Text>
            </View>

            <View>
              <Text style={styles.footerLabel}>CATEGORIES</Text>
              <Text style={styles.footerValue}>5</Text>
            </View>
          </View>
        </View>

        {/* Spending Chart */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Spending Trends</Text>
              <Text style={styles.sectionSubtitle}>
                Your expenses over time
              </Text>
            </View>

            <Text style={styles.chartIcon}>📈</Text>
          </View>

          <View style={styles.chart}>
            {currentData.bars.map((item, index) => (
              <View style={styles.barColumn} key={item.day}>
                <Text style={styles.barValue}>
                  {item.amount >= 1000
                    ? `${(item.amount / 1000).toFixed(1)}k`
                    : item.amount}
                </Text>

                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: `${Math.max(
                          8,
                          (item.amount / maxAmount) * 100
                        )}%`,
                        backgroundColor:
                          index === currentData.bars.length - 1
                            ? "#42D6BE"
                            : "#286B70",
                      },
                    ]}
                  />
                </View>

                <Text style={styles.barLabel}>{item.day}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Category Breakdown */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Category Breakdown</Text>
          <Text style={styles.sectionSubtitle}>
            Where your money goes
          </Text>

          <View style={styles.categoryTotalBox}>
            <Text style={styles.categoryTotalLabel}>
              TOTAL CATEGORY EXPENSES
            </Text>
            <Text style={styles.categoryTotalAmount}>
              {formatAmount(categoryTotal)}
            </Text>
          </View>

          {categories.map((item) => {
            const percentage = (item.amount / categoryTotal) * 100;

            return (
              <View style={styles.categoryItem} key={item.name}>
                <View style={styles.categoryTop}>
                  <View style={styles.categoryNameContainer}>
                    <View style={styles.categoryIcon}>
                      <Text style={{ fontSize: 17 }}>{item.icon}</Text>
                    </View>

                    <Text style={styles.categoryName}>
                      {item.name}
                    </Text>
                  </View>

                  <View style={styles.categoryAmountContainer}>
                    <Text style={styles.categoryAmount}>
                      {formatAmount(item.amount)}
                    </Text>
                    <Text style={styles.percentage}>
                      {percentage.toFixed(0)}%
                    </Text>
                  </View>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${percentage}%`,
                        backgroundColor: item.color,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>

        {/* Spending Insights */}
        <Text style={styles.insightsHeading}>Spending Insights</Text>

        <View style={styles.insightCard}>
          <View style={styles.insightIcon}>
            <Text style={{ fontSize: 23 }}>🏆</Text>
          </View>

          <View style={styles.insightContent}>
            <Text style={styles.insightTitle}>
              Highest Spending Category
            </Text>
            <Text style={styles.insightDescription}>
              {highestCategory.name} is your biggest expense category.
            </Text>
            <Text style={styles.insightAmount}>
              {formatAmount(highestCategory.amount)}
            </Text>
          </View>
        </View>

        <View style={styles.insightCard}>
          <View style={styles.insightIcon}>
            <Text style={{ fontSize: 23 }}>🧾</Text>
          </View>

          <View style={styles.insightContent}>
            <Text style={styles.insightTitle}>
              Biggest Transaction
            </Text>
            <Text style={styles.insightDescription}>
              Your highest recorded purchase was at{" "}
              {highestTransaction.name}.
            </Text>
            <Text style={styles.insightAmount}>
              {formatAmount(highestTransaction.amount)}
            </Text>
          </View>
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          Your expenses, organized smarter.
        </Text>
      </ScrollView>

      <BottomNav active="analytics" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#101827",
  },
  scrollContent: {
    paddingTop: 55,
    paddingBottom: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 22,
    marginBottom: 25,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
  },
  headerSubtitle: {
    color: "#8B9BB4",
    fontSize: 12,
    marginTop: 6,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#1B293A",
    justifyContent: "center",
    alignItems: "center",
  },
  filterContainer: {
    flexDirection: "row",
    marginHorizontal: 20,
    backgroundColor: "#1B293A",
    padding: 5,
    borderRadius: 13,
    marginBottom: 20,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 11,
    alignItems: "center",
    borderRadius: 10,
  },
  activeFilter: {
    backgroundColor: "#176B68",
  },
  filterText: {
    color: "#8B9BB4",
    fontSize: 12,
    fontWeight: "600",
  },
  activeFilterText: {
    color: "#FFFFFF",
  },
  totalCard: {
    backgroundColor: "#176B68",
    marginHorizontal: 20,
    padding: 21,
    borderRadius: 20,
    marginBottom: 22,
  },
  cardLabel: {
    color: "#B8E9DF",
    fontSize: 11,
    letterSpacing: 1,
    fontWeight: "bold",
  },
  totalAmount: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "bold",
    marginTop: 12,
  },
  changeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 9,
  },
  changeBadge: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
    backgroundColor: "#24877C",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },
  changeText: {
    color: "#C5E9E3",
    fontSize: 10,
  },
  totalFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#47938A",
    marginTop: 20,
    paddingTop: 16,
  },
  footerLabel: {
    color: "#B8E9DF",
    fontSize: 10,
  },
  footerValue: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 6,
  },
  sectionCard: {
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    padding: 18,
    borderRadius: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#2A3B4D",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
  },
  sectionSubtitle: {
    color: "#8494AA",
    fontSize: 11,
    marginTop: 6,
  },
  chartIcon: {
    fontSize: 23,
  },
  chart: {
    height: 185,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "flex-end",
    marginTop: 25,
  },
  barColumn: {
    flex: 1,
    alignItems: "center",
    height: "100%",
    justifyContent: "flex-end",
  },
  barValue: {
    color: "#A8B7CA",
    fontSize: 9,
    marginBottom: 8,
  },
  barTrack: {
    height: 115,
    width: 21,
    backgroundColor: "#263548",
    borderRadius: 8,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  bar: {
    width: "100%",
    borderRadius: 8,
  },
  barLabel: {
    color: "#8494AA",
    fontSize: 10,
    marginTop: 9,
  },
  categoryTotalBox: {
    backgroundColor: "#172334",
    padding: 14,
    borderRadius: 12,
    marginTop: 18,
    marginBottom: 18,
  },
  categoryTotalLabel: {
    color: "#8494AA",
    fontSize: 9,
    letterSpacing: 1,
  },
  categoryTotalAmount: {
    color: "#42D6BE",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 7,
  },
  categoryItem: {
    marginBottom: 19,
  },
  categoryTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  categoryNameContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  categoryIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#29394A",
    justifyContent: "center",
    alignItems: "center",
  },
  categoryName: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  categoryAmountContainer: {
    alignItems: "flex-end",
  },
  categoryAmount: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
  },
  percentage: {
    color: "#8494AA",
    fontSize: 10,
    marginTop: 4,
  },
  progressTrack: {
    height: 7,
    backgroundColor: "#29394A",
    borderRadius: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 10,
  },
  insightsHeading: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
    marginHorizontal: 22,
    marginBottom: 14,
  },
  insightCard: {
    flexDirection: "row",
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#2A3B4D",
    gap: 13,
  },
  insightIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: "#29394A",
    justifyContent: "center",
    alignItems: "center",
  },
  insightContent: {
    flex: 1,
  },
  insightTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },
  insightDescription: {
    color: "#8494AA",
    fontSize: 10,
    lineHeight: 17,
    marginTop: 6,
  },
  insightAmount: {
    color: "#42D6BE",
    fontSize: 14,
    fontWeight: "bold",
    marginTop: 7,
  },
  footer: {
    color: "#718096",
    fontSize: 11,
    textAlign: "center",
    marginTop: 12,
    marginBottom: 20,
  },
});
