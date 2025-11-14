import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/utils/context';
import { ChevronLeft } from 'lucide-react-native';

export default function CourierSetup() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [partnerStatus, setPartnerStatus] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [transportMode, setTransportMode] = useState<'foot' | 'bike' | 'moto' | 'car'>('foot');

  useEffect(() => {
    fetchCourierData();
  }, [user]);

  async function fetchCourierData() {
    if (!user) return;

    try {
      setLoading(true);

      const { data: courier } = await supabase
        .from('couriers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (courier) {
        const isComplete = courier.full_name && courier.phone_number && courier.transport_mode;

        if (isComplete) {
          router.replace('/courier/dashboard');
          return;
        }

        setFullName(courier.full_name || '');
        setPhoneNumber(courier.phone_number || '');
        setTransportMode(courier.transport_mode || 'foot');
      }

      const { data: pr } = await supabase
        .from('partner_requests')
        .select('status')
        .eq('user_id', user.id)
        .eq('role', 'courier')
        .maybeSingle();

      setPartnerStatus(pr?.status || null);
    } catch (error) {
      console.error('Error fetching courier data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!fullName.trim() || !phoneNumber.trim() || !transportMode) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    if (!user) {
      Alert.alert('Erro', 'Utilizador não encontrado');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('couriers')
        .update({
          full_name: fullName.trim(),
          phone_number: phoneNumber.trim(),
          transport_mode: transportMode,
          is_active: true,
        })
        .eq('user_id', user.id);

      if (error) throw error;

      Alert.alert('Sucesso', 'Perfil completado!', [
        { text: 'OK', onPress: () => router.replace('/courier/dashboard') },
      ]);
    } catch (error: any) {
      console.error('Save error:', error);
      Alert.alert('Erro', error.message || 'Falha ao guardar');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const transportModes = [
    { value: 'foot', label: 'A pé', emoji: '🚶' },
    { value: 'bike', label: 'Bicicleta', emoji: '🚴' },
    { value: 'moto', label: 'Moto', emoji: '🏍️' },
    { value: 'car', label: 'Carro', emoji: '🚗' },
  ] as const;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Configurar Estafeta</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {partnerStatus && (
          <View
            style={[
              styles.statusBadge,
              partnerStatus === 'approved' && styles.statusApproved,
              partnerStatus === 'pending' && styles.statusPending,
            ]}>
            <Text style={styles.statusText}>
              Estado: {partnerStatus === 'approved' ? 'Aprovado' : 'Pendente'}
            </Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Complete o perfil de estafeta</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nome Completo *</Text>
            <TextInput
              style={styles.input}
              placeholder="João Silva"
              value={fullName}
              onChangeText={setFullName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Telefone *</Text>
            <TextInput
              style={styles.input}
              placeholder="+238 900 0000"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Modo de Transporte *</Text>
            <View style={styles.transportGrid}>
              {transportModes.map((mode) => (
                <TouchableOpacity
                  key={mode.value}
                  onPress={() => setTransportMode(mode.value)}
                  style={[
                    styles.transportButton,
                    transportMode === mode.value && styles.transportButtonActive,
                  ]}>
                  <Text style={styles.transportEmoji}>{mode.emoji}</Text>
                  <Text
                    style={[
                      styles.transportLabel,
                      transportMode === mode.value && styles.transportLabelActive,
                    ]}>
                    {mode.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TouchableOpacity
            style={[styles.saveButton, saving && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={saving}>
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.saveButtonText}>Guardar e Continuar</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomColor: '#e5e7eb',
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  content: {
    flex: 1,
  },
  statusBadge: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  statusApproved: {
    backgroundColor: '#d1fae5',
  },
  statusPending: {
    backgroundColor: '#fef3c7',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  section: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 20,
    borderRadius: 12,
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f9fafb',
    borderColor: '#d1d5db',
    borderWidth: 1,
    borderRadius: 10,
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
  saveButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
