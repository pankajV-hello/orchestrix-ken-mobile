import { useEffect } from "react";
import { useRouter } from "expo-router";
import { View, ActivityIndicator } from "react-native";
import { getToken } from "../lib/api";
import { colors } from "../lib/theme";

export default function Index() {
  const router = useRouter();
  useEffect(() => {
    getToken().then(token => {
      if (token) {
        router.replace("/(tabs)/dashboard");
      } else {
        // No PMO session — open home automation prototype
        router.replace("/(home)/overview");
      }
    });
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: colors.dark, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}
