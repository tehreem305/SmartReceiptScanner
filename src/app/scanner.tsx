
import { useRouter } from "expo-router";
import {
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function ScannerScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#101827" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backButton}>‹</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Receipt Scanner</Text>

          <View style={{ width: 30 }} />
        </View>

        {/* Introduction */}
        <View style={styles.intro}>
          <Text style={styles.heading}>Scan Your Receipt</Text>
          <Text style={styles.subtitle}>
            Capture or upload a receipt to record your expenses.
          </Text>
        </View>

        {/* Scanner Preview */}
        <View style={styles.preview}>
          <View style={styles.previewIcon}>
            <Text style={{ fontSize: 48 }}>🧾</Text>
          </View>

          <Text style={styles.previewTitle}>Receipt Preview</Text>

          <Text style={styles.previewText}>
            Your selected receipt will appear here.
          </Text>

          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />

            <Text style={styles.frameText}>
              Place your receipt here
            </Text>
          </View>
        </View>

        {/* Camera Button */}
        <TouchableOpacity style={styles.cameraButton}>
          <Text style={styles.cameraIcon}>📷</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.buttonTitle}>Take a Photo</Text>
            <Text style={styles.buttonSubtitle}>
              Capture receipt using camera
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* Gallery Button */}
        <TouchableOpacity style={styles.galleryButton}>
          <Text style={styles.galleryIcon}>🖼️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.buttonTitle}>Upload from Gallery</Text>
            <Text style={styles.buttonSubtitle}>
              Choose an existing receipt image
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* Information */}
        <View style={styles.infoBox}>
          <Text style={styles.infoIcon}>💡</Text>
          <Text style={styles.infoText}>
            Make sure your receipt is clear, properly aligned
            and well-lit for better text recognition.
          </Text>
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          style={styles.continueButton}
          onPress={() => router.push("/review")}
        >
          <Text style={styles.continueText}>
            Continue to Review →
          </Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          Your expenses, organized smarter.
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
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  backButton: {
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
    marginBottom: 23,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#8B9BB4",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 9,
  },
  preview: {
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2A3B4D",
    marginBottom: 22,
  },
  previewIcon: {
    width: 85,
    height: 85,
    borderRadius: 25,
    backgroundColor: "#263D4B",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  previewTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
  },
  previewText: {
    color: "#8B9BB4",
    fontSize: 11,
    marginTop: 7,
    textAlign: "center",
  },
  scanFrame: {
    height: 145,
    width: "100%",
    marginTop: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#172334",
    borderRadius: 12,
  },
  frameText: {
    color: "#8494AA",
    fontSize: 12,
  },
  corner: {
    position: "absolute",
    width: 23,
    height: 23,
    borderColor: "#42D6BE",
  },
  topLeft: {
    top: 10,
    left: 10,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  topRight: {
    top: 10,
    right: 10,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  bottomLeft: {
    bottom: 10,
    left: 10,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  bottomRight: {
    bottom: 10,
    right: 10,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
  cameraButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#176B68",
    marginHorizontal: 20,
    padding: 17,
    borderRadius: 16,
    marginBottom: 12,
  },
  cameraIcon: {
    fontSize: 25,
    marginRight: 14,
  },
  galleryButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1B293A",
    borderWidth: 1,
    borderColor: "#2A3B4D",
    marginHorizontal: 20,
    padding: 17,
    borderRadius: 16,
  },
  galleryIcon: {
    fontSize: 25,
    marginRight: 14,
  },
  buttonTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  buttonSubtitle: {
    color: "#A0AEC0",
    fontSize: 10,
    marginTop: 5,
  },
  arrow: {
    color: "#42D6BE",
    fontSize: 25,
  },
  infoBox: {
    flexDirection: "row",
    backgroundColor: "#1B293A",
    marginHorizontal: 20,
    marginTop: 20,
    padding: 15,
    borderRadius: 13,
    gap: 10,
  },
  infoIcon: {
    fontSize: 19,
  },
  infoText: {
    color: "#A8B7CA",
    fontSize: 11,
    lineHeight: 18,
    flex: 1,
  },
  continueButton: {
    backgroundColor: "#42D6BE",
    marginHorizontal: 20,
    marginTop: 25,
    padding: 17,
    borderRadius: 14,
    alignItems: "center",
  },
  continueText: {
    color: "#101827",
    fontSize: 15,
    fontWeight: "bold",
  },
  footer: {
    color: "#718096",
    fontSize: 11,
    textAlign: "center",
    marginTop: 20,
    marginBottom: 25,
  },
});
