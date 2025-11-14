import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/services/supabase';
import { ChevronLeft, Package, Truck, CheckCircle } from 'lucide-react-native';
import { formatCVE } from '@/utils/currency';

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchOrder();
      subscribeToOrder();
    }
  }, [id]);

  async function fetchOrder() {
    try {
      setLoading(true);

      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (orderError) throw orderError;
      setOrder(orderData);

      if (orderData) {
        const { data: itemsData } = await supabase
          .from('order_items')
          .select('*, menu_items:menu_item_id(name, price_cve)')
          .eq('order_id', orderData.id);

        setItems(itemsData || []);
      }
    } catch (error) {
      console.error('Error fetching order:', error);
    } finally {
      setLoading(false);
    }
  }

  function subscribeToOrder() {
    const channel = supabase
      .channel(`order-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${id}`,
        },
        (payload) => {
          setOrder(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }

  const getStatusInfo = (status: string, paymentStatus: string) => {
    if (paymentStatus !== 'paid_verified') {
      return {
        icon: '⏳',
        text: 'Aguardando Pagamento',
        color: '#f59e0b',
      };
    }

    switch (status) {
      case 'unpaid':
      case 'paid_verified':
        return { icon: '✅', text: 'Pagamento Confirmado', color: '#10b981' };
      case 'accepted':
        return { icon: '👨‍🍳', text: 'Restaurante Aceitou', color: '#3b82f6' };
      case 'preparing':
        return { icon: '🔥', text: 'A Preparar', color: '#f59e0b' };
      case 'ready':
        return { icon: '📦', text: 'Pronto para Entrega', color: '#10b981' };
      case 'in_delivery':
        return { icon: '🚴', text: 'Em Entrega', color: '#3b82f6' };
      case 'completed':
        return { icon: '🎉', text: 'Entregue', color: '#10b981' };
      case 'cancelled':
        return { icon: '❌', text: 'Cancelado', color: '#dc2626' };
      default:
        return { icon: '📋', text: status, color: '#6b7280' };
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ChevronLeft size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Pedido</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Pedido não encontrado</Text>
        </View>
      </View>
    );
  }

  const statusInfo = getStatusInfo(order.status, order.payment_status);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pedido #{order.reference || order.id.slice(0, 8)}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={[styles.statusCard, { backgroundColor: statusInfo.color + '20' }]}>
          <Text style={styles.statusEmoji}>{statusInfo.icon}</Text>
          <Text style={[styles.statusText, { color: statusInfo.color }]}>
            {statusInfo.text}
          </Text>
        </View>

        {order.reference && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Referência de Pagamento</Text>
            <Text style={styles.referenceText}>{order.reference}</Text>
            {order.payment_status === 'unpaid' && (
              <Text style={styles.referenceNote}>
                Use esta referência para fazer a transferência bancária
              </Text>
            )}
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Itens do Pedido</Text>
          {items.map((item, index) => (
            <View key={index} style={styles.orderItem}>
              <View style={styles.orderItemInfo}>
                <Text style={styles.orderItemName}>
                  {item.quantity}x {item.menu_items?.name || 'Item'}
                </Text>
                <Text style={styles.orderItemPrice}>
                  {formatCVE(item.price_cve * item.quantity)}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Resumo</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{formatCVE(order.subtotal_cve)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Taxa de Entrega</Text>
            <Text style={styles.summaryValue}>{formatCVE(order.delivery_fee_cve)}</Text>
          </View>
          <View style={[styles.summaryRow, styles.summaryTotal]}>
            <Text style={styles.summaryTotalLabel}>Total</Text>
            <Text style={styles.summaryTotalValue}>{formatCVE(order.total_cve)}</Text>
          </View>
        </View>

        {order.address && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Morada de Entrega</Text>
            <Text style={styles.addressText}>{order.address}</Text>
          </View>
        )}

        {order.notes && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Notas</Text>
            <Text style={styles.notesText}>{order.notes}</Text>
          </View>
        )}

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
  statusCard: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  statusEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 18,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  referenceText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2563eb',
    fontFamily: 'monospace',
    textAlign: 'center',
    marginBottom: 8,
  },
  referenceNote: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
  },
  orderItem: {
    marginBottom: 12,
  },
  orderItemInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderItemName: {
    fontSize: 15,
    color: '#111827',
    flex: 1,
  },
  orderItemPrice: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2563eb',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  summaryTotal: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  summaryTotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  summaryTotalValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563eb',
  },
  addressText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  notesText: {
    fontSize: 14,
    color: '#374151',
    fontStyle: 'italic',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
  },
});
