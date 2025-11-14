import { Link } from "expo-router";
import { View, Text, TouchableOpacity } from "react-native";

export default function AuthIndex() {
  return (
    <View style={{ padding: 20 }}>
      <Text style={{ fontSize: 20, fontWeight: "700", marginBottom: 20 }}>
        Entre na sua conta
      </Text>

      <Link href="/clerk/sign-in" asChild>
        <TouchableOpacity
          style={{
            backgroundColor: "#2563eb",
            padding: 14,
            borderRadius: 8,
            marginBottom: 16
          }}>
          <Text style={{ color: "#fff", textAlign: "center", fontWeight: "700" }}>
            Entrar com Clerk
          </Text>
        </TouchableOpacity>
      </Link>

      <Link href="/clerk/sign-up" asChild>
        <TouchableOpacity
          style={{
            padding: 14,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: "#d1d5db"
          }}>
          <Text style={{ textAlign: "center", fontWeight: "700" }}>
            Criar conta
          </Text>
        </TouchableOpacity>
      </Link>
    </View>
  );
}
