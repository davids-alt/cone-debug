import { useState } from 'react';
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
import { useCart } from '@/utils/cart';
import { useAuth } from '@/utils/context';
import { ChevronLeft } from 'lucide-react-native';
import { formatCVE } from '@/utils/currency';

export default function CheckoutScreen() {
  const router = useRouter();
  const { items, vendorSlug, clearCart, getTotal } = useCart();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);

  const [deliveryType, setDeliveryType] = useState<'delivery' | 'pickup'>('delivery');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const deliveryFee = deliveryType === 'delivery' ? 100 : 0;
  const subtotal = getTotal();
  const total = subtotal + deliveryFee;

  async function handleCheckout() {
    if (!user) {
      Alert.alert('Erro', 'Faça login para continuar');
      router.push('/auth');
      return;
    }
    if (items.length === 0) {
      Alert.alert('Erro', 'Carrinho vazio');
      return;
    }
    if (!vendorSlug) {
      Alert.alert('Erro', 'Restaurante não encontrado');
      return;
    }
    if (deliveryType === 'delivery' && !address.trim()) {
      Alert.alert('Erro', 'Preencha a morada de entrega');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        p_vendor_slug: vendorSlug,
        p_items: items.map((item) => ({
          menu_item_id: item.id,
          qty: item.quantity,
        })),
        p_delivery_type: deliveryType,
        p_address: deliveryType === 'delivery' ? address.trim() : null,
        p_notes: notes.trim() || null,
      };

      const { data, error } = await supabase
        .rpc('create_order_bank_transfer', payload)
        .single();

      if (error) throw error;
      if (!data) throw new Error('Falha ao criar pedido');

      const orderData: any = data;

      // clear cart and go to payment screen
      clearCart();
      router.replace({
        pathname: '/cart/payment',
        params: {
          order_id: String(orderData.order_id),
          reference: String(orderData.reference),
          amount_cve: String(orderData.amount_cve),
          iban: String(orderData.iban),
          account_name: String(orderData.account_name),
          qr_payload: String(orderData.qr_payload),
        },
      });
    } catch (e: any) {
      console.error('Checkout error', e);
      Alert.alert('Falha no checkout', e?.message ?? 'Tente novamente');
    } finally {
      setBusy(false);
    }
  }

  if (items.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ChevronLeft size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Checkout</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Carrinho vazio</Text>
          <TouchableOpacity style={styles.browseButton} onPress={() => router.push('/')}>
            <Text style={styles.browseButtonText}>Ver Restaurantes</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tipo de Entrega</Text>
          <View style={styles.deliveryOptions}>
            <TouchableOpacity
              style={[
                styles.deliveryOption,
                deliveryType === 'delivery' && styles.deliveryOptionActive,
              ]}
              onPress={() => setDeliveryType('delivery')}
            >
              <Text
                style={[
                  styles.deliveryOptionText,
                  deliveryType === 'delivery' && styles.deliveryOptionTextActive,
                ]}
              >
                🚚 Entrega (+{formatCVE(100)})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.deliveryOption,
                deliveryType === 'pickup' && styles.deliveryOptionActive,
              ]}
              onPress={() => setDeliveryType('pickup')}
            >
              <Text
                style={[
                  styles.deliveryOptionText,
                  deliveryType === 'pickup' && styles.deliveryOptionTextActive,
                ]}
              >
                🏪 Pickup (Grátis)
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {deliveryType === 'delivery' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Morada de Entrega</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Ex: Rua Principal, Casa 123, São Nicolau"
              value={address}
              onChangeText={setAddress}
              multiline
              numberOfLines={3}
            />
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notas (Opcional)</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Ex: Sem cebola, extra molho..."
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={2}
          />
        </View>

        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>Resumo</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{formatCVE(subtotal)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Taxa de Entrega</Text>
            <Text style={styles.summaryValue}>{formatCVE(deliveryFee)}</Text>
          </View>
          <View style={[styles.summaryRow, styles.summaryTotal]}>
            <Text style={styles.summaryTotalLabel}>Total</Text>
            <Text style={styles.summaryTotalValue}>{formatCVE(total)}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.checkoutButton, busy && styles.buttonDisabled]}
          onPress={handleCheckout}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.checkoutButtonText}>Continuar para Pagamento</Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#ffffff',
    borderBottomColor: '#e5e7eb', borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#111827' },
  content: { flex: 1 },
  section: {
    backgroundColor: '#ffffff', marginHorizontal: 16, marginTop: 16, padding: 16,
    borderRadius: 12, borderColor: '#e5e7eb', borderWidth: 1,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 12 },
  deliveryOptions: { flexDirection: 'row', gap: 12 },
  deliveryOption: {
    flex: 1, backgroundColor: '#f9fafb', borderColor: '#d1d5db', borderWidth: 1,
    borderRadius: 10, padding: 14, alignItems: 'center',
  },
  deliveryOptionActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  deliveryOptionText: { fontSize: 14, fontWeight: '600', color: '#374151' },
  deliveryOptionTextActive: { color: '#ffffff' },
  textArea: {
    backgroundColor: '#f9fafb', borderColor: '#d1d5db', borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#111827', textAlignVertical: 'top',
  },
  summary: {
    backgroundColor: '#ffffff', marginHorizontal: 16, marginTop: 16, padding: 16,
    borderRadius: 12, borderColor: '#e5e7eb', borderWidth: 1,
  },
  summaryTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { fontSize: 14, color: '#6b7280' },
  summaryValue: { fontSize: 14, fontWeight: '600', color: '#111827' },
  summaryTotal: { marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  summaryTotalLabel: { fontSize: 16, fontWeight: '700', color: '#111827' },
  summaryTotalValue: { fontSize: 16, fontWeight: '700', color: '#2563eb' },
  checkoutButton: {
    backgroundColor: '#2563eb', marginHorizontal: 16, marginTop: 16, padding: 16,
    borderRadius: 12, alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  checkoutButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 20 },
  browseButton: { backgroundColor: '#2563eb', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12 },
  browseButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
