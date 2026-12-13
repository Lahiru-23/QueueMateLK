import theme from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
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
import { SafeAreaView } from "react-native-safe-area-context";

const categories = [
  { name: "Healthcare", label: "Health", icon: "medkit-outline" as const },
  { name: "Beauty & Wellness", label: "Salon", icon: "cut-outline" as const },
  { name: "Banking", label: "Banking", icon: "business-outline" as const },
  { name: "Other", label: "Other", icon: "grid-outline" as const },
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

const PRIMARY = theme.colors.primary;
const NAVY = "#142B55";
const LIGHT_BLUE = "#EAF1FF";

export default function HomeScreen() {
  const { logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filteredBusinesses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return businesses.filter((business) => {
      const matchesCategory =
        selectedCategory === "All" || business.category === selectedCategory;

      const matchesSearch =
        !query ||
        business.name.toLowerCase().includes(query) ||
        business.category.toLowerCase().includes(query) ||
        business.location.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const handleLogout = async () => {
    try {
      await logout();
      router.replace("/(auth)/login");
    } catch (error) {
      console.log("Logout Error:", error);
      Alert.alert("Logout Failed", "Please try again.");
    }
  };

  const handleCategoryPress = (category: string) => {
    setSelectedCategory((current) => (current === category ? "All" : category));
  };

  const openBooking = (business: (typeof businesses)[number]) => {
    router.push({
      pathname: "/book-appointment",
      params: {
        business: business.name,
        category: business.category,
      },
    });
  };

  // Open the QR screen for a selected business.
  const openBusinessQR = (business: (typeof businesses)[number]) => {
    router.push({
      pathname: "/business-qr",
      params: {
        business: business.name,
      },
    });
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* TOP HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>
              QueueMate <Text style={styles.brandLK}>LK.</Text>
            </Text>
            <Text style={styles.tagline}>Your time. Your turn.</Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              style={styles.qrHeaderButton}
              onPress={() => openBusinessQR(businesses[0])}
              accessibilityRole="button"
              accessibilityLabel="View business QR code"
            >
              <Ionicons name="qr-code-outline" size={21} color={PRIMARY} />
            </Pressable>

            <Pressable
              style={styles.logoutButton}
              onPress={handleLogout}
              accessibilityRole="button"
              accessibilityLabel="Log out"
            >
              <Ionicons
                name="log-out-outline"
                size={21}
                color={theme.colors.error}
              />
            </Pressable>
          </View>
        </View>

        {/* WELCOME HERO */}
        <View style={styles.heroCard}>
          <View style={styles.heroCircleOne} />
          <View style={styles.heroCircleTwo} />

          <View style={styles.heroContent}>
            <View style={styles.heroLabel}>
              <Ionicons name="sparkles" size={13} color="#B9D2FF" />
              <Text style={styles.heroLabelText}>SMART QUEUE EXPERIENCE</Text>
            </View>

            <Text style={styles.heroTitle}>
              Skip the wait.{"\n"}Enjoy your time.
            </Text>

            <Text style={styles.heroSubtitle}>
              Book appointments and manage your queue with ease.
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.heroButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => {
                setSearchQuery("");
                setSelectedCategory("All");
              }}
            >
              <Text style={styles.heroButtonText}>Explore services</Text>
              <Ionicons name="arrow-forward" size={17} color={NAVY} />
            </Pressable>
          </View>

          <View style={styles.heroIconCircle}>
            <Ionicons name="calendar-clear-outline" size={35} color="#FFFFFF" />
          </View>
        </View>

        {/* SEARCH */}
        <View style={styles.searchSection}>
          <Text style={styles.sectionTitle}>Find your service</Text>

          <View style={styles.searchContainer}>
            <Ionicons
              name="search-outline"
              size={21}
              color={theme.colors.textSecondary}
            />

            <TextInput
              style={styles.searchInput}
              placeholder="Search clinics, salons, locations..."
              placeholderTextColor={theme.colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
              autoCapitalize="none"
              clearButtonMode="while-editing"
              accessibilityLabel="Search businesses"
            />

            {searchQuery.length > 0 && (
              <Pressable
                onPress={() => setSearchQuery("")}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                hitSlop={8}
              >
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={theme.colors.textSecondary}
                />
              </Pressable>
            )}
          </View>
        </View>

        {/* CATEGORIES */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Explore Categories</Text>
            <Text style={styles.sectionSubtitle}>Find what you need</Text>
          </View>
        </View>

        <View style={styles.categoryList}>
          {categories.map((category) => {
            const isSelected = selectedCategory === category.name;

            return (
              <Pressable
                key={category.name}
                style={styles.categoryItem}
                onPress={() => handleCategoryPress(category.name)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <View
                  style={[
                    styles.categoryIcon,
                    isSelected && styles.categoryIconSelected,
                  ]}
                >
                  <Ionicons
                    name={category.icon}
                    size={25}
                    color={isSelected ? "#FFFFFF" : PRIMARY}
                  />
                </View>

                <Text
                  style={[
                    styles.categoryName,
                    isSelected && styles.categoryNameSelected,
                  ]}
                >
                  {category.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* NEARBY SERVICES */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Nearby Services</Text>
            <Text style={styles.sectionSubtitle}>
              {filteredBusinesses.length}{" "}
              {filteredBusinesses.length === 1
                ? "service available"
                : "services available"}
            </Text>
          </View>

          {(selectedCategory !== "All" || searchQuery.length > 0) && (
            <Pressable onPress={clearFilters}>
              <Text style={styles.clearFilters}>Clear filters</Text>
            </Pressable>
          )}
        </View>

        {filteredBusinesses.length > 0 ? (
          filteredBusinesses.map((business) => (
            <View key={business.name} style={styles.businessCard}>
              <Pressable
                style={({ pressed }) => [
                  styles.businessMainButton,
                  pressed && styles.businessCardPressed,
                ]}
                onPress={() => openBooking(business)}
                accessibilityRole="button"
                accessibilityLabel={`Book appointment at ${business.name}`}
              >
                <View style={styles.businessTopRow}>
                  <View style={styles.businessIcon}>
                    <Ionicons name={business.icon} size={29} color={PRIMARY} />
                  </View>

                  <View style={styles.businessDetails}>
                    <Text style={styles.businessName}>{business.name}</Text>

                    <Text style={styles.businessCategory}>
                      {business.category}
                    </Text>

                    <View style={styles.locationRow}>
                      <Ionicons
                        name="location-outline"
                        size={14}
                        color={theme.colors.textSecondary}
                      />
                      <Text style={styles.locationText}>
                        {business.location}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.arrowCircle}>
                    <Ionicons
                      name="chevron-forward"
                      size={19}
                      color={PRIMARY}
                    />
                  </View>
                </View>
              </Pressable>

              <View style={styles.cardDivider} />

              <View style={styles.businessBottomRow}>
                <View style={styles.availabilityLabel}>
                  <View style={styles.availabilityDot} />
                  <Text style={styles.availabilityText}>Queue information</Text>
                </View>

                <View style={styles.businessActions}>
                  <View style={styles.waitBadge}>
                    <Ionicons name="time-outline" size={14} color="#16865B" />
                    <Text style={styles.waitText}>Wait: {business.wait}</Text>
                  </View>

                  <Pressable
                    style={styles.qrBusinessButton}
                    onPress={() => openBusinessQR(business)}
                    accessibilityRole="button"
                    accessibilityLabel={`View QR code for ${business.name}`}
                  >
                    <Ionicons
                      name="qr-code-outline"
                      size={17}
                      color="#FFFFFF"
                    />
                    <Text style={styles.qrBusinessButtonText}>QR Code</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="search-outline" size={30} color={PRIMARY} />
            </View>

            <Text style={styles.emptyTitle}>No services found</Text>

            <Text style={styles.emptyMessage}>
              Try another search term or choose a different category.
            </Text>

            <Pressable
              style={styles.resetButton}
              onPress={clearFilters}
              accessibilityRole="button"
            >
              <Text style={styles.resetButtonText}>Show all services</Text>
            </Pressable>
          </View>
        )}

        {/* FOOTER */}
        <View style={styles.footer}>
          <Ionicons name="shield-checkmark-outline" size={15} color="#8290A5" />
          <Text style={styles.footerText}>
            QueueMate LK · Smart appointments, less waiting.
          </Text>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F8FC",
  },
  scrollContent: {
    paddingHorizontal: 19,
    paddingTop: 12,
    flexGrow: 1,
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 23,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  qrHeaderButton: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E7ECF4",
  },
  brand: {
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: -0.8,
    color: NAVY,
  },
  brandLK: {
    color: PRIMARY,
  },
  tagline: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 3,
    letterSpacing: 0.3,
  },
  logoutButton: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E7ECF4",
  },

  // Hero
  heroCard: {
    minHeight: 205,
    backgroundColor: NAVY,
    borderRadius: 25,
    padding: 21,
    overflow: "hidden",
    justifyContent: "center",
    marginBottom: 27,
  },
  heroContent: {
    width: "79%",
    zIndex: 2,
  },
  heroLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 13,
  },
  heroLabelText: {
    color: "#C8D9F8",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 27,
    lineHeight: 33,
    fontWeight: "900",
    letterSpacing: -0.7,
  },
  heroSubtitle: {
    color: "#CFD9EB",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 9,
    maxWidth: 230,
  },
  heroButton: {
    backgroundColor: "#FFFFFF",
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 16,
  },
  heroButtonText: {
    color: NAVY,
    fontSize: 11,
    fontWeight: "800",
  },
  heroIconCircle: {
    position: "absolute",
    right: 18,
    bottom: 23,
    width: 67,
    height: 67,
    borderRadius: 23,
    backgroundColor: "#31558B",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  heroCircleOne: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "#203F70",
    right: -55,
    top: -75,
  },
  heroCircleTwo: {
    position: "absolute",
    width: 115,
    height: 115,
    borderRadius: 58,
    backgroundColor: "#284A7C",
    right: 45,
    bottom: -80,
  },
  buttonPressed: {
    opacity: 0.8,
  },

  // Search
  searchSection: {
    marginBottom: 3,
  },
  searchContainer: {
    minHeight: 55,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderWidth: 1,
    borderColor: "#E6EBF3",
    marginTop: 13,
  },
  searchInput: {
    flex: 1,
    minHeight: 52,
    fontSize: 13,
    color: theme.colors.text,
  },

  // Section headings
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 25,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: NAVY,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },

  // Categories
  categoryList: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  categoryItem: {
    alignItems: "center",
    width: "23%",
  },
  categoryIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: LIGHT_BLUE,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#DFE9FF",
  },
  categoryIconSelected: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  categoryName: {
    fontSize: 11,
    fontWeight: "700",
    color: "#526078",
    marginTop: 9,
    textAlign: "center",
  },
  categoryNameSelected: {
    color: PRIMARY,
    fontWeight: "900",
  },

  // Business cards
  businessCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 21,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E9EDF4",
    elevation: 2,
    shadowColor: "#1D3155",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 9,
  },
  businessMainButton: {
    borderRadius: 12,
  },
  businessCardPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  businessTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  businessIcon: {
    width: 59,
    height: 59,
    borderRadius: 19,
    backgroundColor: LIGHT_BLUE,
    alignItems: "center",
    justifyContent: "center",
  },
  businessDetails: {
    flex: 1,
  },
  businessName: {
    fontSize: 14,
    fontWeight: "800",
    color: NAVY,
  },
  businessCategory: {
    fontSize: 11,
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
  arrowCircle: {
    width: 31,
    height: 31,
    borderRadius: 11,
    backgroundColor: "#F1F5FC",
    alignItems: "center",
    justifyContent: "center",
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#EDF0F5",
    marginVertical: 13,
  },
  businessBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  availabilityLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  availabilityDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#20A875",
  },
  availabilityText: {
    fontSize: 10,
    color: "#7B879A",
    fontWeight: "600",
  },
  businessActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    flexWrap: "wrap",
  },
  waitBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E9F9F1",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    gap: 5,
  },
  waitText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#16865B",
  },
  qrBusinessButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: PRIMARY,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 9,
  },
  qrBusinessButtonText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  clearFilters: {
    fontSize: 12,
    fontWeight: "800",
    color: PRIMARY,
  },

  // Empty state
  emptyState: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 35,
    backgroundColor: "#FFFFFF",
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "#E9EDF4",
  },
  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: LIGHT_BLUE,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: NAVY,
  },
  emptyMessage: {
    fontSize: 12,
    lineHeight: 19,
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginTop: 8,
  },
  resetButton: {
    marginTop: 18,
    backgroundColor: PRIMARY,
    paddingHorizontal: 19,
    paddingVertical: 12,
    borderRadius: 12,
  },
  resetButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  // Footer
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 24,
    marginBottom: 5,
  },
  footerText: {
    fontSize: 10,
    color: "#8290A5",
  },
  bottomSpace: {
    height: 20,
  },
});
