
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

export default function ReviewScreen() {
  const router = useRouter();

  const [shop, setShop] = useState("Carrefour");
  const [date, setDate] = useState("04 Dec 2026");
  const [amount, setAmount] = useState("3500");

  const handleSave = () => {
    if (!shop.trim() || !date.trim() || !amount.trim()) {
      Alert.alert("Missing Details", "Please fill in all fields.");
      return;
    }

    Alert.alert(
      "Receipt Confirmed!",
      "Your receipt details have been reviewed successfully.",
      [
        {
          text: "View History",
          onPress: () => router.push("/history"),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#101827" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Review Receipt</Text>
          <View style={{ width: 25 }} />
        </View>

        {/* Heading */}
        <View style={styles.intro}>
          <Text style={styles.heading}>Verify Your Details</Text>
          <Text style={styles.subtitle}>
            Review the receipt information and make corrections if needed.
          </Text>
        </View>

        {/* Receipt Preview */}
        <View style={styles.receiptCard}>
          <View style={styles.receiptTop}>
            <Text style={styles.receiptIcon}>🧾</Text>
            <View>
              <Text style={styles.receiptTitle}>Receipt Preview</Text>
              <Text style={styles.receiptSubtitle}>Sample receipt image</Text>
            </View>
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>Preview</Text>
            </View>
          </View>

          <View style={styles.receiptImage}>
            <Text style={styles.storeName}>CARREFOUR</Text>
            <View style={styles.dashedLine} />
            <Text style={styles.receiptLine}>Purchase Receipt</Text>
            <Text style={styles.receiptLine}>Date: 04 Dec 2026</Text>
            <View style={styles.dashedLine} />
            <Text style={styles.receiptTotal}>TOTAL: Rs. 3,500</Text>
            <Text style={styles.receiptLine}>Thank you for shopping!</Text>
          </View>
        </View>

        {/* Form */}
        <Text style={styles.sectionTitle}>Expense Information</Text>

        <View style={styles.formCard}>
          <Text style={styles.label}>SHOP NAME</Text>
          <TextInput
            style={styles.input}
            value={shop}
            onChangeText={setShop}
            placeholder="Enter shop name"
            placeholderTextColor="#718096"
          />

          <Text style={styles.label}>PURCHASE DATE</Text>
          <TextInput
            style={styles.input}
            value={date}
            onChangeText={setDate}
            placeholder="Enter purchase date"
            placeholderTextColor="#718096"
          />

          <Text style={styles.label}>TOTAL AMOUNT (PKR)</Text>
          <View style={styles.amountContainer}>
            <Text style={styles.currency}>Rs.</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="Enter amount"
              placeholderTextColor="#718096"
            />
          </View>

          <Text style={styles.helper}>
            You can edit any information before confirming.
          </Text>
        </View>

        {/* Buttons */}
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
        >
          <Text style={styles.saveText}>✓  Confirm & Save Receipt</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          Please verify all details before saving.
        </Text>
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
  receiptCard: {
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#2A3B4D",
    marginBottom: 25,
  },
  receiptTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  receiptIcon: {
    fontSize: 27,
    marginRight: 12,
  },
  receiptTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  receiptSubtitle: {
    color: "#8B9BB4",
    fontSize: 10,
    marginTop: 4,
  },
  verifiedBadge: {
    marginLeft: "auto",
    backgroundColor: "#263F45",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  verifiedText: {
    color: "#42D6BE",
    fontSize: 10,
  },
  receiptImage: {
    backgroundColor: "#F4F1E8",
    padding: 20,
    alignItems: "center",
    borderRadius: 10,
  },
  storeName: {
    color: "#243344",
    fontSize: 19,
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: 12,
  },
  dashedLine: {
    width: "100%",
    borderBottomWidth: 1,
    borderStyle: "dashed",
    borderColor: "#9CA3AF",
    marginVertical: 12,
  },
  receiptLine: {
    color: "#4B5563",
    fontSize: 11,
    marginVertical: 4,
  },
  receiptTotal: {
    color: "#1F2937",
    fontWeight: "bold",
    fontSize: 15,
    marginVertical: 7,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginHorizontal: 22,
    marginBottom: 14,
  },
  formCard: {
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    padding: 18,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#2A3B4D",
  },
  label: {
    color: "#A0AEC0",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 9,
    marginTop: 12,
  },
  input: {
    backgroundColor: "#101827",
    borderRadius: 11,
    paddingHorizontal: 14,
    height: 49,
    color: "#FFFFFF",
    fontSize: 13,
    borderWidth: 1,
    borderColor: "#344459",
  },
  amountContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#101827",
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#344459",
    paddingHorizontal: 14,
    height: 49,
  },
  currency: {
    color: "#42D6BE",
    fontWeight: "bold",
    marginRight: 9,
  },
  amountInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 14,
  },
  helper: {
    color: "#718096",
    fontSize: 10,
    marginTop: 13,
  },
  saveButton: {
    backgroundColor: "#42D6BE",
    marginHorizontal: 20,
    marginTop: 23,
    padding: 17,
    borderRadius: 13,
    alignItems: "center",
  },
  saveText: {
    color: "#101827",
    fontSize: 14,
    fontWeight: "bold",
  },
  cancelButton: {
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    marginTop: 12,
    padding: 15,
    borderRadius: 13,
    alignItems: "center",
  },
  cancelText: {
    color: "#A0AEC0",
    fontSize: 13,
    fontWeight: "600",
  },
  footer: {
    color: "#718096",
    fontSize: 10,
    textAlign: "center",
    marginVertical: 20,
  },
});
