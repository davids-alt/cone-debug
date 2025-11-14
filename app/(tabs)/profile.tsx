import { View, StyleSheet, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useAuth } from '@/utils/context';
import { t } from '@/utils/i18n';
import { LogOut, Settings, Globe, Store, Truck } from 'lucide-react-native';
import { router } from 'expo-router';
import { LoggedOutPrompt } from '@/components/LoggedOutPrompt';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    router.replace('/');
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('profile.title')}</Text>
        </View>

        <ScrollView style={styles.content}>
          <LoggedOutPrompt
            emoji="👤"
            title="Bem-vindo ao Coné"
            subtitle="Entre na sua conta para acompanhar pedidos e entregas"
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('profile.title')}</Text>
      </View>

      <ScrollView style={styles.content}>
        <View>
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user.full_name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={styles.userName}>{user.full_name}</Text>
            <Text style={styles.userPhone}>{user.phone_number}</Text>
          </View>

          {user.user_type === 'vendor' && (
            <View style={styles.menuSection}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => router.push('/vendor/dashboard')}>
                <Store size={20} color="#2563eb" />
                <Text style={[styles.menuLabel, { color: '#2563eb', fontWeight: '600' }]}>
                  Painel de Restaurante
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {user.user_type === 'courier' && (
            <View style={styles.menuSection}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => router.push('/courier/dashboard')}>
                <Truck size={20} color="#10b981" />
                <Text style={[styles.menuLabel, { color: '#10b981', fontWeight: '600' }]}>
                  Painel de Entregador
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.menuSection}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/settings')}>
              <Settings size={20} color="#6b7280" />
              <Text style={styles.menuLabel}>{t('profile.settings')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/language')}>
              <Globe size={20} color="#6b7280" />
              <Text style={styles.menuLabel}>{t('profile.language')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.menuSection}>
            <TouchableOpacity style={[styles.menuItem, styles.dangerItem]} onPress={handleLogout}>
              <LogOut size={20} color="#dc2626" />
              <Text style={styles.dangerLabel}>{t('profile.logout')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: '#ffffff',
    borderBottomColor: '#e5e7eb',
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  profileCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  userPhone: {
    fontSize: 14,
    color: '#6b7280',
  },
  menuSection: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomColor: '#f3f4f6',
    borderBottomWidth: 1,
  },
  menuLabel: {
    marginLeft: 16,
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
  },
  dangerItem: {
    borderBottomWidth: 0,
  },
  dangerLabel: {
    marginLeft: 16,
    fontSize: 15,
    fontWeight: '500',
    color: '#dc2626',
  },
});
