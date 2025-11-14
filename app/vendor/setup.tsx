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

const DEFAULT_HOURS = {
  mon: { open: '12:00', close: '22:00' },
  tue: { open: '12:00', close: '22:00' },
  wed: { open: '12:00', close: '22:00' },
  thu: { open: '12:00', close: '22:00' },
  fri: { open: '12:00', close: '22:00' },
  sat: { open: '12:00', close: '22:00' },
  sun: { open: '12:00', close: '21:00' },
};

export default function VendorSetup() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [partnerStatus, setPartnerStatus] = useState<string | null>(null);

  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [deliveryRadius, setDeliveryRadius] = useState('5');

  useEffect(() => {
    fetchVendorData();
  }, [user]);

  async function fetchVendorData() {
    if (!user) return;

    try {
      setLoading(true);

      const { data: vendor } = await supabase
        .from('vendors')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (vendor) {
        const isComplete =
          vendor.business_name &&
          vendor.phone &&
          vendor.address &&
          vendor.latitude &&
          vendor.longitude &&
          vendor.delivery_radius_km;

        if (isComplete) {
          router.replace('/vendor/dashboard');
          return;
        }

        setBusinessName(vendor.business_name || '');
        setPhone(vendor.phone || '');
        setAddress(vendor.address || '');
        setLatitude(vendor.latitude?.toString() || '');
        setLongitude(vendor.longitude?.toString() || '');
        setDeliveryRadius(vendor.delivery_radius_km?.toString() || '5');
      }

      const { data: pr } = await supabase
        .from('partner_requests')
        .select('status')
        .eq('user_id', user.id)
        .eq('role', 'vendor')
        .maybeSingle();

      setPartnerStatus(pr?.status || null);
    } catch (error) {
      console.error('Error fetching vendor data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!businessName.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Erro', 'Preencha nome do negócio, telefone e morada');
      return;
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const radius = parseFloat(deliveryRadius);

    if (isNaN(lat) || isNaN(lng)) {
      Alert.alert('Erro', 'Latitude e longitude devem ser números válidos');
      return;
    }

    if (isNaN(radius) || radius <= 0) {
      Alert.alert('Erro', 'Raio de entrega inválido');
      return;
    }

    if (!user) {
      Alert.alert('Erro', 'Utilizador não encontrado');
      return;
    }

    setSaving(true);
    try {
      const slug = businessName
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^\w-]/g, '')
        .replace(/^-+|-+$/g, '');

      if (!slug) {
        Alert.alert('Erro', 'Nome do negócio inválido para criar identificador único');
        setSaving(false);
        return;
      }

      const { error: updateError } = await supabase
        .from('vendors')
        .update({
          business_name: businessName.trim(),
          name: businessName.trim(),
          slug,
          phone: phone.trim(),
          phone_number: phone.trim(),
          address: address.trim(),
          delivery_radius_km: radius,
          operating_hours: DEFAULT_HOURS,
          is_active: true,
        })
        .eq('user_id', user.id);

      if (updateError) {
        if (updateError.message?.includes('unique') || updateError.code === '23505') {
          const uniqueSlug = `${slug}-${Math.random().toString(36).substr(2, 4)}`;
          const { error: retryError } = await supabase
            .from('vendors')
            .update({
              business_name: businessName.trim(),
              name: businessName.trim(),
              slug: uniqueSlug,
              phone: phone.trim(),
              phone_number: phone.trim(),
              address: address.trim(),
              delivery_radius_km: radius,
              operating_hours: DEFAULT_HOURS,
              is_active: true,
            })
            .eq('user_id', user.id);

          if (retryError) throw retryError;
        } else {
          throw updateError;
        }
      }

      const { error: locationError } = await supabase.rpc('set_vendor_location', {
        p_user: user.id,
        p_lat: lat,
        p_lng: lng,
      });

      if (locationError) {
        console.error('Location update error:', locationError);
        Alert.alert('Aviso', 'Perfil guardado mas localização não foi atualizada');
      }

      router.replace('/vendor/dashboard');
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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Configurar Restaurante</Text>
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
          <Text style={styles.sectionTitle}>Complete o perfil do restaurante</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nome do Restaurante *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Restaurante Sabor Crioulo"
              value={businessName}
              onChangeText={setBusinessName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Telefone *</Text>
            <TextInput
              style={styles.input}
              placeholder="+238 900 0000"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Morada *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Rua Principal, São Nicolau"
              value={address}
              onChangeText={setAddress}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.flex1]}>
              <Text style={styles.label}>Latitude *</Text>
              <TextInput
                style={styles.input}
                placeholder="16.6056"
                value={latitude}
                onChangeText={setLatitude}
                keyboardType="numeric"
              />
            </View>

            <View style={[styles.inputGroup, styles.flex1]}>
              <Text style={styles.label}>Longitude *</Text>
              <TextInput
                style={styles.input}
                placeholder="-24.2653"
                value={longitude}
                onChangeText={setLongitude}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Raio de Entrega (km) *</Text>
            <TextInput
              style={styles.input}
              placeholder="5"
              value={deliveryRadius}
              onChangeText={setDeliveryRadius}
              keyboardType="numeric"
            />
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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex1: {
    flex: 1,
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
