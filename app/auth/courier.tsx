import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/utils/context';
import { ChevronLeft } from 'lucide-react-native';

const transportModes = [
  { value: 'foot', label: 'A pé', emoji: '🚶' },
  { value: 'bike', label: 'Bicicleta', emoji: '🚴' },
  { value: 'moto', label: 'Moto', emoji: '🏍️' },
  { value: 'car', label: 'Carro', emoji: '🚗' },
] as const;

export default function AuthCourier() {
  const router = useRouter();
  const { user } = useAuth();

  const [busy, setBusy] = useState(false);
  const [partnerStatus, setPartnerStatus] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [transport, setTransport] = useState<'foot' | 'bike' | 'moto' | 'car'>('bike');

  useEffect(() => {
    if (user) {
      setName(user.full_name ?? '');
      setPhone(user.phone_number ?? '');
      checkExistingRequest();
    }
  }, [user?.id]);

  async function checkExistingRequest() {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('partner_requests')
        .select('status')
        .eq('user_id', user.id)
        .eq('role', 'courier')
        .order('created_at', { ascending: false })
        .maybeSingle();
      setPartnerStatus(data?.status ?? null);
    } catch (error) {
      console.error('Courier partner request fetch error:', error);
    }
  }

  async function submitPartnerRequest() {
    if (!user) {
      router.push('/clerk/sign-in');
      return;
    }

    if (!name || !phone) {
      Alert.alert('Erro', 'Preencha nome e telefone');
      return;
    }

    setBusy(true);
    setLastError(null);

    try {
      const { error } = await supabase.from('partner_requests').insert({
        role: 'courier',
        user_id: user.id,
        name,
        phone,
        transport_mode: transport,
        status: 'pending',
      });

      if (error) throw error;

      Alert.alert(
        'Solicitação enviada',
        'Entraremos em contacto após a aprovação da equipa.'
      );
      setPartnerStatus('pending');
    } catch (error: any) {
      console.error('Courier partner request error:', error);
      const message = error?.message ?? 'Falha ao enviar a solicitação';
      setLastError(message);
      Alert.alert('Erro', message);
    } finally {
      setBusy(false);
    }
  }

  const showAuthPrompt = !user;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Estafeta</Text>
        <View style={{ width: 24 }} />
      </View>

      {showAuthPrompt ? (
        <View style={styles.authPrompt}>
          <Text style={styles.promptTitle}>Entre com o Clerk</Text>
          <Text style={styles.promptSubtitle}>
            Faça login antes de solicitar a verificação de estafeta.
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/clerk/sign-in')}
          >
            <Text style={styles.primaryButtonText}>Entrar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push('/clerk/sign-up')}
          >
            <Text style={styles.secondaryButtonText}>Criar conta</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.welcomeSection}>
            <Text style={styles.emoji}>🚴</Text>
            <Text style={styles.title}>Solicitar verificação</Text>
            <Text style={styles.subtitle}>
              Envie os seus dados e aguarde a aprovação para começar a entregar.
            </Text>
            {partnerStatus && (
              <Text style={styles.statusText}>
                Estado atual: <Text style={styles.statusBold}>{partnerStatus}</Text>
              </Text>
            )}
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nome completo</Text>
              <TextInput value={name} onChangeText={setName} style={styles.input} />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Telefone</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                style={styles.input}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Modo de transporte</Text>
              <View style={styles.transportGrid}>
                {transportModes.map((mode) => (
                  <TouchableOpacity
                    key={mode.value}
                    onPress={() => setTransport(mode.value)}
                    style={[
                      styles.transportButton,
                      transport === mode.value && styles.transportButtonActive,
                    ]}
                  >
                    <Text style={styles.transportEmoji}>{mode.emoji}</Text>
                    <Text
                      style={[
                        styles.transportLabel,
                        transport === mode.value && styles.transportLabelActive,
                      ]}
                    >
                      {mode.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              onPress={submitPartnerRequest}
              disabled={busy}
              style={[styles.submitButton, busy && styles.submitButtonDisabled]}
            >
              {busy ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitButtonText}>Enviar solicitação</Text>
              )}
            </TouchableOpacity>

            {lastError && <Text style={styles.errorText}>⚠️ {lastError}</Text>}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomColor: '#e5e7eb',
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  authPrompt: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  promptTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  promptSubtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 12,
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 12,
  },
  secondaryButtonText: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    padding: 20,
  },
  welcomeSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  emoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  statusText: {
    marginTop: 12,
    fontSize: 14,
    color: '#4b5563',
  },
  statusBold: {
    fontWeight: '700',
    color: '#111827',
  },
  form: {
    gap: 16,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  transportGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  transportButton: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#f9fafb',
    borderColor: '#d1d5db',
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  transportButtonActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  transportEmoji: {
    fontSize: 28,
    marginBottom: 6,
  },
  transportLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  transportLabelActive: {
    color: '#ffffff',
  },
  submitButton: {
    backgroundColor: '#16a34a',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    marginTop: 12,
    textAlign: 'center',
    color: '#dc2626',
  },
});
