import { View, Text, StyleSheet } from 'react-native';

// ❌ Removed Node-only import for Expo compatibility
export default function AuditAuthSetupScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Auth Audit Script</Text>
      <Text style={styles.body}>
        This tool now lives in the local `scripts/audit-auth-setup.js` file.
      </Text>
      <Text style={styles.body}>Run it with:</Text>
      <Text style={styles.code}>node scripts/audit-auth-setup.js</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  body: {
    fontSize: 15,
    color: '#4b5563',
    textAlign: 'center',
    marginBottom: 6,
  },
  code: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2563eb',
  },
});
