import theme from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const categories = [
  { name: "Healthcare", icon: "medkit-outline" as const },
  { name: "Salon", icon: "cut-outline" as const },
  { name: "Banking", icon: "business-outline" as const },
  { name: "Other", icon: "grid-outline" as const },
];

const businesses = [
  {
    name: "Lanka Medical Centre",
    category: "Healthcare",
    location: "Colombo 03",
    wait: "18–25 min",
    icon: "medkit-outline" as const,
  },
  {
    name: "Glow Beauty Salon",
    category: "Beauty & Wellness",
    location: "Colombo 05",
    wait: "10–15 min",
    icon: "cut-outline" as const,
  },
];

export default function HomeScreen() {
  const { logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      router.replace("/(auth)/login");
    } catch (error) {
      console.log("Logout Error:", error);
      Alert.alert("Logout Failed", "Please try again.");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>
              QueueMate <Text style={styles.brandLK}>LK</Text>
            </Text>
            <Text style={styles.tagline}>Your time. Your turn.</Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable style={styles.notificationButton}>
              <Ionicons
                name="notifications-outline"
                size={23}
                color={theme.colors.text}
              />
              <View style={styles.notificationDot} />
            </Pressable>

            <Pressable style={styles.logoutButton} onPress={handleLogout}>
              <Ionicons
                name="log-out-outline"
                size={21}
                color={theme.colors.error}
              />
            </Pressable>
          </View>
        </View>

        {/* Greeting */}
        <View style={styles.greetingSection}>
          <Text style={styles.greeting}>Hello there! 👋</Text>
          <Text style={styles.greetingSubtitle}>
            Where would you like to go today?
          </Text>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Ionicons
            name="search-outline"
            size={21}
            color={theme.colors.textSecondary}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search clinics, salons, services..."
            placeholderTextColor={theme.colors.textSecondary}
          />
          <Ionicons
            name="options-outline"
            size={21}
            color={theme.colors.primary}
          />
        </View>

        {/* Categories */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Explore Categories</Text>
          <Text style={styles.seeAll}>See all</Text>
        </View>

        <View style={styles.categoryList}>
          {categories.map((category) => (
            <Pressable key={category.name} style={styles.categoryItem}>
              <View style={styles.categoryIcon}>
                <Ionicons
                  name={category.icon}
                  size={25}
                  color={theme.colors.primary}
                />
              </View>
              <Text style={styles.categoryName}>{category.name}</Text>
            </Pressable>
          ))}
        </View>

        {/* Nearby businesses */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nearby Services</Text>
          <Text style={styles.seeAll}>See all</Text>
        </View>

        {businesses.map((business) => (
          <Pressable
            key={business.name}
            style={styles.businessCard}
            onPress={() =>
              router.push({
                pathname: "/book-appointment",
                params: {
                  business: business.name,
                  category: business.category,
                },
              })
            }
          >
            <View style={styles.businessIcon}>
              <Ionicons
                name={business.icon}
                size={28}
                color={theme.colors.primary}
              />
            </View>

            <View style={styles.businessDetails}>
              <Text style={styles.businessName}>{business.name}</Text>
              <Text style={styles.businessCategory}>{business.category}</Text>

              <View style={styles.locationRow}>
                <Ionicons
                  name="location-outline"
                  size={14}
                  color={theme.colors.textSecondary}
                />
                <Text style={styles.locationText}>{business.location}</Text>
              </View>

              <View style={styles.waitBadge}>
                <Ionicons
                  name="time-outline"
                  size={13}
                  color={theme.colors.success}
                />
                <Text style={styles.waitText}>Wait: {business.wait}</Text>
              </View>
            </View>

            <Ionicons
              name="chevron-forward"
              size={20}
              color={theme.colors.textSecondary}
            />
          </Pressable>
        ))}

        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brand: {
    fontSize: 24,
    fontWeight: "800",
    color: theme.colors.text,
  },
  brandLK: {
    color: theme.colors.primary,
  },
  tagline: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 3,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  notificationDot: {
    position: "absolute",
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.error,
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  greetingSection: {
    marginTop: 30,
    marginBottom: 20,
  },
  greeting: {
    fontSize: 25,
    fontWeight: "800",
    color: theme.colors.text,
  },
  greetingSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 7,
  },
  searchContainer: {
    height: 54,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.text,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 30,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.text,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.primary,
  },
  categoryList: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  categoryItem: {
    alignItems: "center",
    width: "23%",
  },
  categoryIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
  },
  categoryName: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.colors.text,
    marginTop: 9,
    textAlign: "center",
  },
  businessCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 15,
    marginBottom: 13,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 13,
  },
  businessIcon: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
  },
  businessDetails: {
    flex: 1,
  },
  businessName: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text,
  },
  businessCategory: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
    gap: 4,
  },
  locationText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  waitBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#ECFDF3",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 8,
    gap: 4,
  },
  waitText: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.colors.success,
  },
  bottomSpace: {
    height: 25,
  },
});
