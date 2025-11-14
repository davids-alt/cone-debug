import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/utils/context';
import { ChevronLeft, Package, MapPin } from 'lucide-react-native';
import { formatCVE } from '@/utils/currency';

export default function CourierDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const [courier, setCourier] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCourierData();
  }, [user]);

  async function fetchCourierData() {
    if (!user) return;

    try {
      setLoading(true);

      const { data: courierData } = await supabase
        .from('couriers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      setCourier(courierData);

      if (courierData) {
        const { data: ordersData } = await supabase
          .from('orders')
          .select('*')
          .in('status', ['pending', 'confirmed', 'preparing', 'ready'])
          .is('courier_id', null)
          .order('created_at', { ascending: false })
          .limit(10);

        setOrders(ordersData || []);
      }
    } catch (error) {
      console.error('Error fetching courier data:', error);
    } finally {
      setLoading(false);
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ready':
        return '#10b981';
      case 'preparing':
        return '#f59e0b';
      default:
        return '#6b7280';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!courier) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ChevronLeft size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Estafeta não encontrado</Text>
          <Text style={styles.emptySubtitle}>
            Aguarde a aprovação do seu pedido de parceria.
          </Text>
        </View>
      </View>
    );
  }

  const isIncomplete = !courier.full_name || !courier.phone_number || !courier.transport_mode;

  if (isIncomplete) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ChevronLeft size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Complete o perfil de estafeta</Text>
          <Text style={styles.emptySubtitle}>
            Preencha as informações necessárias para começar a entregar.
          </Text>
          <TouchableOpacity
            style={styles.setupButton}
            onPress={() => router.push('/courier/setup')}>
            <Text style={styles.setupButtonText}>Completar Perfil</Text>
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
        <Text style={styles.headerTitle}>Dashboard</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.courierCard}>
          <Text style={styles.courierName}>
            {courier.full_name || user?.full_name || 'Estafeta'}
          </Text>
          <View style={styles.courierInfo}>
            <Text style={styles.courierTransport}>
              🚴 {courier.transport_mode || 'foot'}
            </Text>
            {courier.verified && (
              <Text style={styles.verifiedBadge}>✓ Verificado</Text>
            )}
          </View>
        </View>

        <View style={styles.statsCard}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{courier.total_deliveries || 0}</Text>
            <Text style={styles.statLabel}>Entregas</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              {formatCVE(courier.total_earnings_cve || 0)}
            </Text>
            <Text style={styles.statLabel}>Ganhos</Text>
          </View>
        </View>

        <View style={styles.ordersSection}>
          <Text style={styles.sectionTitle}>Pedidos Disponíveis</Text>

          {orders.length === 0 ? (
            <View style={styles.emptyOrders}>
              <Package size={48} color="#9ca3af" />
              <Text style={styles.emptyOrdersTitle}>Nenhum pedido disponível</Text>
              <Text style={styles.emptyOrdersSubtitle}>
                Novos pedidos aparecerão aqui
              </Text>
            </View>
          ) : (
            orders.map((order) => (
              <View key={order.id} style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <Text style={styles.orderId}>#{order.id.slice(0, 8)}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(order.status) + '20' },
                    ]}>
                    <Text
                      style={[styles.statusText, { color: getStatusColor(order.status) }]}>
                      {order.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.orderDetails}>
                  <MapPin size={14} color="#6b7280" />
                  <Text style={styles.orderAddress} numberOfLines={1}>
                    {order.delivery_address || 'Pickup'}
                  </Text>
                </View>

                <View style={styles.orderFooter}>
                  <Text style={styles.orderTotal}>{formatCVE(order.total_cve)}</Text>
                  <Text style={styles.orderType}>
                    {order.order_type === 'delivery' ? '🚚 Entrega' : '🏪 Pickup'}
                  </Text>
                </View>
              </View>
            ))
          )}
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
  courierCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  courierName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  courierInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  courierTransport: {
    fontSize: 14,
    color: '#6b7280',
    textTransform: 'capitalize',
  },
  verifiedBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10b981',
  },
  statsCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    borderColor: '#e5e7eb',
    borderWidth: 1,
    flexDirection: 'row',
    padding: 20,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#e5e7eb',
    marginHorizontal: 16,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2563eb',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  ordersSection: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  emptyOrders: {
    backgroundColor: '#ffffff',
    padding: 48,
    borderRadius: 12,
    alignItems: 'center',
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  emptyOrdersTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyOrdersSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  orderCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderId: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  orderDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  orderAddress: {
    fontSize: 13,
    color: '#6b7280',
    flex: 1,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563eb',
  },
  orderType: {
    fontSize: 13,
    color: '#6b7280',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  setupButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 20,
  },
  setupButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
