import theme from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,

        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          height: 65,
          paddingTop: 8,
          paddingBottom: 8,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="home-outline"
              size={size}
              color={
                color != null && typeof color !== "number"
                  ? color
                  : theme.colors.textSecondary
              }
            />
          ),
        }}
      />

      <Tabs.Screen
        name="two"
        options={{
          title: "Bookings",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="calendar-outline"
              size={size}
              color={
                color != null && typeof color !== "number"
                  ? color
                  : theme.colors.textSecondary
              }
            />
          ),
        }}
      />

      <Tabs.Screen
        name="queue"
        options={{
          title: "My Queue",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="ticket-outline"
              size={size}
              color={
                color != null && typeof color !== "number"
                  ? color
                  : theme.colors.textSecondary
              }
            />
          ),
        }}
      />
    </Tabs>
  );
}
