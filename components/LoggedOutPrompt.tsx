import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/services/supabase';

interface LoggedOutPromptProps {
  emoji?: string;
  title?: string;
  subtitle?: string;
}

export function LoggedOutPrompt({
  emoji = '👤',
  title = 'Bem-vindo ao Coné',
  subtitle = 'Entre na sua conta para acompanhar pedidos e entregas',
}: LoggedOutPromptProps) {
  const router = useRouter();
  const [phoneInput, setPhoneInput] = useState('');
  const [hasVendorAccount, setHasVendorAccount] = useState(false);
  const [hasCourierAccount, setHasCourierAccount] = useState(false);
  const [checkingAccounts, setCheckingAccounts] = useState(false);

  useEffect(() => {
    if (phoneInput && phoneInput.length > 8) {
      checkExistingAccounts();
    } else {
      setHasVendorAccount(false);
      setHasCourierAccount(false);
    }
  }, [phoneInput]);

  async function checkExistingAccounts() {
    const cleanPhone = phoneInput.trim();
    if (!cleanPhone) return;

    setCheckingAccounts(true);
    try {
      const { data: vendorRequests } = await supabase
        .from('partner_requests')
        .select('*')
        .eq('phone', cleanPhone)
        .eq('role', 'vendor')
        .eq('status', 'approved')
        .limit(1)
        .maybeSingle();

      const { data: courierRequests } = await supabase
        .from('partner_requests')
        .select('*')
        .eq('phone', cleanPhone)
        .eq('role', 'courier')
        .eq('status', 'approved')
        .limit(1)
        .maybeSingle();

      setHasVendorAccount(!!vendorRequests);
      setHasCourierAccount(!!courierRequests);
    } catch (error) {
      console.error('Error checking accounts:', error);
    } finally {
      setCheckingAccounts(false);
    }
  }

  function handleVendorPress() {
    if (hasVendorAccount) {
      router.push('/auth');
    } else {
      router.push('/auth/vendor');
    }
  }

  function handleCourierPress() {
    if (hasCourierAccount) {
      router.push('/auth');
    } else {
      router.push('/auth/courier');
    }
  }

  return (
    <View style={styles.authPrompt}>
      <Text style={styles.authEmoji}>{emoji}</Text>
      <Text style={styles.authTitle}>{title}</Text>
      <Text style={styles.authSubtitle}>{subtitle}</Text>

      <TouchableOpacity
        style={styles.loginButton}
        onPress={() => router.push('/auth')}>
        <Text style={styles.loginButtonText}>Entrar na conta</Text>
      </TouchableOpacity>

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>ou</Text>
        <View style={styles.dividerLine} />
      </View>

      <TouchableOpacity style={styles.secondaryButton} onPress={handleVendorPress}>
        <View style={styles.roleHeader}>
          <Text style={styles.roleEmoji}>🏪</Text>
          <Text style={styles.roleTitle}>Sou Restaurante</Text>
        </View>
        <Text style={styles.roleSubtitle}>
          {checkingAccounts
            ? 'A verificar...'
            : hasVendorAccount
            ? 'Entrar como Restaurante'
            : 'Aplicar para ser Restaurante'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.secondaryButton} onPress={handleCourierPress}>
        <View style={styles.roleHeader}>
          <Text style={styles.roleEmoji}>🚴</Text>
          <Text style={styles.roleTitle}>Sou Estafeta</Text>
        </View>
        <Text style={styles.roleSubtitle}>
          {checkingAccounts
            ? 'A verificar...'
            : hasCourierAccount
            ? 'Entrar como Estafeta'
            : 'Aplicar para ser Estafeta'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  authPrompt: {
    paddingTop: 60,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  authEmoji: {
    fontSize: 80,
    marginBottom: 24,
  },
  authTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  authSubtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  loginButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    width: '100%',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e5e7eb',
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    fontWeight: '500',
    color: '#9ca3af',
  },
  secondaryButton: {
    backgroundColor: '#f9fafb',
    borderColor: '#e5e7eb',
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '100%',
    marginBottom: 12,
  },
  roleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  roleEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  roleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  roleSubtitle: {
    fontSize: 13,
    color: '#6b7280',
    marginLeft: 28,
  },
});
