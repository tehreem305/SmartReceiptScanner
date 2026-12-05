
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

const expenses = [
  { id: "1", name: "Grocery Store", date: "04 Dec 2026", amount: 2500, icon: "🛒", category: "Shopping" },
  { id: "2", name: "Metro Cash & Carry", date: "03 Dec 2026", amount: 4800, icon: "🏪", category: "Shopping" },
  { id: "3", name: "Coffee Shop", date: "02 Dec 2026", amount: 650, icon: "☕", category: "Food" },
  { id: "4", name: "Fuel Station", date: "01 Dec 2026", amount: 2000, icon: "⛽", category: "Transport" },
  { id: "5", name: "Book Store", date: "30 Nov 2026", amount: 1500, icon: "📚", category: "Education" },
  { id: "6", name: "Pharmacy", date: "28 Nov 2026", amount: 1000, icon: "💊", category: "Health" },
];

export default function HistoryScreen() {
  const router = useRouter();
  const [search, setSearch] = useState("");

  const filteredExpenses = expenses.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  const total = expenses.reduce((sum, item) => sum + item.amount, 0);

  const formatAmount = (amount: number) =>
    "Rs. " + amount.toLocaleString("en-PK");

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#101827" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>‹</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Expense History</Text>

          <View style={{ width: 25 }} />
        </View>

        {/* Introduction */}
        <View style={styles.intro}>
          <Text style={styles.heading}>Your Transactions</Text>
          <Text style={styles.subtitle}>
            Keep track of all your recorded expenses in one place.
          </Text>
        </View>

        {/* Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>TOTAL RECORDED EXPENSES</Text>
          <Text style={styles.totalAmount}>{formatAmount(total)}</Text>

          <View style={styles.summaryFooter}>
            <View>
              <Text style={styles.smallLabel}>TOTAL RECEIPTS</Text>
              <Text style={styles.smallValue}>{expenses.length}</Text>
            </View>

            <View>
              <Text style={styles.smallLabel}>CATEGORIES</Text>
              <Text style={styles.smallValue}>5</Text>
            </View>
          </View>
        </View>

        {/* Search */}
        <Text style={styles.sectionTitle}>All Transactions</Text>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search by shop name..."
            placeholderTextColor="#718096"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Transaction List */}
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Recent Records</Text>
          <Text style={styles.count}>{filteredExpenses.length} records</Text>
        </View>

        {filteredExpenses.length > 0 ? (
          filteredExpenses.map((item) => (
            <View style={styles.expenseCard} key={item.id}>
              <View style={styles.expenseIcon}>
                <Text style={{ fontSize: 23 }}>{item.icon}</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.expenseName}>{item.name}</Text>
                <Text style={styles.expenseDate}>{item.date}</Text>
                <Text style={styles.category}>{item.category}</Text>
              </View>

              <Text style={styles.amount}>
                {formatAmount(item.amount)}
              </Text>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 40 }}>🔍</Text>
            <Text style={styles.emptyTitle}>No Expenses Found</Text>
            <Text style={styles.emptyText}>
              Try searching with another shop name.
            </Text>
          </View>
        )}

        {/* Bottom Note */}
        <View style={styles.note}>
          <Text style={styles.noteText}>
            💡 Your spending records help you stay organized.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => router.push("/scanner")}
        >
          <Text style={styles.scanButtonText}>+ Scan New Receipt</Text>
        </TouchableOpacity>
      </ScrollView>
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
    paddingHorizontal: 20,
  },
  back: {
    color: "#42D6BE",
    fontSize: 35,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  intro: {
    paddingHorizontal: 22,
    marginTop: 25,
    marginBottom: 22,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#8B9BB4",
    fontSize: 12,
    lineHeight: 20,
    marginTop: 8,
  },
  summaryCard: {
    backgroundColor: "#176B68",
    marginHorizontal: 20,
    padding: 21,
    borderRadius: 20,
    marginBottom: 28,
  },
  summaryLabel: {
    color: "#B8E9DF",
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: "bold",
  },
  totalAmount: {
    color: "#FFFFFF",
    fontSize: 29,
    fontWeight: "bold",
    marginTop: 10,
  },
  summaryFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#47938A",
    marginTop: 20,
    paddingTop: 16,
  },
  smallLabel: {
    color: "#B8E9DF",
    fontSize: 10,
  },
  smallValue: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
    marginTop: 5,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginHorizontal: 22,
    marginBottom: 13,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    paddingHorizontal: 14,
    height: 52,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#2A3B4D",
    marginBottom: 23,
  },
  searchIcon: {
    color: "#42D6BE",
    fontSize: 26,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 12,
  },
  clearText: {
    color: "#42D6BE",
    fontSize: 17,
    padding: 5,
  },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 22,
    marginBottom: 14,
    alignItems: "center",
  },
  listTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  count: {
    color: "#42D6BE",
    fontSize: 11,
  },
  expenseCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 14,
    borderRadius: 15,
  },
  expenseIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: "#29394A",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  expenseName: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },
  expenseDate: {
    color: "#8494AA",
    fontSize: 10,
    marginTop: 5,
  },
  category: {
    color: "#42D6BE",
    fontSize: 9,
    marginTop: 5,
  },
  amount: {
    color: "#42D6BE",
    fontSize: 11,
    fontWeight: "bold",
  },
  emptyState: {
    alignItems: "center",
    padding: 35,
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    borderRadius: 16,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
    marginTop: 12,
  },
  emptyText: {
    color: "#8494AA",
    fontSize: 11,
    marginTop: 7,
  },
  note: {
    backgroundColor: "#1B293A",
    margin: 20,
    padding: 15,
    borderRadius: 13,
  },
  noteText: {
    color: "#A8B7CA",
    fontSize: 11,
    textAlign: "center",
  },
  scanButton: {
    backgroundColor: "#42D6BE",
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 13,
    alignItems: "center",
    marginBottom: 30,
  },
  scanButtonText: {
    color: "#101827",
    fontSize: 14,
    fontWeight: "bold",
  },
});
