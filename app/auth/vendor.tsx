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

export default function AuthVendor() {
  const router = useRouter();
  const { user } = useAuth();

  const [busy, setBusy] = useState(false);
  const [partnerStatus, setPartnerStatus] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [biz, setBiz] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (user) {
      setEmail(user.email ?? '');
      setName(user.full_name ?? '');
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
        .eq('role', 'vendor')
        .order('created_at', { ascending: false })
        .maybeSingle();
      setPartnerStatus(data?.status ?? null);
    } catch (error) {
      console.error('Partner request fetch error:', error);
    }
  }

  async function submitPartnerRequest() {
    if (!user) {
      router.push('/clerk/sign-in');
      return;
    }

    if (!name || !biz || !phone) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    setBusy(true);
    setLastError(null);

    try {
      const { error } = await supabase.from('partner_requests').insert({
        role: 'vendor',
        user_id: user.id,
        name,
        business_name: biz,
        phone,
        status: 'pending',
      });

      if (error) throw error;

      Alert.alert(
        'Solicitação enviada',
        'Avisaremos quando a equipa aprovar o seu restaurante.'
      );
      setPartnerStatus('pending');
    } catch (error: any) {
      console.error('Partner request error:', error);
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
        <Text style={styles.headerTitle}>Restaurante</Text>
        <View style={{ width: 24 }} />
      </View>

      {showAuthPrompt ? (
        <View style={styles.authPrompt}>
          <Text style={styles.promptTitle}>Entre com o Clerk</Text>
          <Text style={styles.promptSubtitle}>
            Precisa ter sessão iniciada para enviar uma solicitação de restaurante.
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
            <Text style={styles.emoji}>🏪</Text>
            <Text style={styles.title}>Solicitar verificação</Text>
            <Text style={styles.subtitle}>
              Preencha os detalhes do seu restaurante e aguarde a aprovação da equipa.
            </Text>
            {partnerStatus && (
              <Text style={styles.statusText}>
                Estado atual: <Text style={styles.statusBold}>{partnerStatus}</Text>
              </Text>
            )}
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                placeholder="seu@email.com"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                style={styles.input}
                editable={false}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nome do responsável</Text>
              <TextInput value={name} onChangeText={setName} style={styles.input} />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nome do negócio</Text>
              <TextInput value={biz} onChangeText={setBiz} style={styles.input} />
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

            {lastError && <Text style={styles.errorText}>{lastError}</Text>}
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
    padding: 20,
    borderBottomColor: '#f3f4f6',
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
  submitButton: {
    backgroundColor: '#16a34a',
    paddingVertical: 16,
    borderRadius: 12,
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
    color: '#dc2626',
    textAlign: 'center',
  },
});
