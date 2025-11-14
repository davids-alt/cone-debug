import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/utils/context';
import { ChevronLeft, MapPin } from 'lucide-react-native';
import { formatCVE } from '@/utils/currency';

type Tab = 'available' | 'active' | 'earnings';

export default function CourierDashboardNew() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [courier, setCourier] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<Tab>('available');
  const [isOnline, setIsOnline] = useState(false);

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
      setIsOnline(courierData?.is_active || false);

      const isIncomplete =
        !courierData?.full_name || !courierData?.phone_number || !courierData?.transport_mode;

      if (isIncomplete) {
        router.replace('/courier/setup');
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  async function toggleOnline(value: boolean) {
    try {
      const { error } = await supabase
        .from('couriers')
        .update({ is_active: value })
        .eq('user_id', user?.id);

      if (error) throw error;
      setIsOnline(value);
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    }
  }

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
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Estafeta não encontrado</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/')}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{courier.full_name || 'Estafeta'}</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.onlineToggle}>
        <Text style={styles.onlineLabel}>{isOnline ? '🟢 Online' : '🔴 Offline'}</Text>
        <Switch value={isOnline} onValueChange={toggleOnline} />
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'available' && styles.tabActive]}
          onPress={() => setActiveTab('available')}>
          <Text style={[styles.tabText, activeTab === 'available' && styles.tabTextActive]}>
            Disponíveis
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'active' && styles.tabActive]}
          onPress={() => setActiveTab('active')}>
          <Text style={[styles.tabText, activeTab === 'active' && styles.tabTextActive]}>
            Ativo
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'earnings' && styles.tabActive]}
          onPress={() => setActiveTab('earnings')}>
          <Text style={[styles.tabText, activeTab === 'earnings' && styles.tabTextActive]}>
            Ganhos
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'available' && <AvailableTab courier={courier} isOnline={isOnline} />}
      {activeTab === 'active' && <ActiveTab courier={courier} />}
      {activeTab === 'earnings' && <EarningsTab courier={courier} />}
    </View>
  );
}

function AvailableTab({ courier, isOnline }: { courier: any; isOnline: boolean }) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOnline) {
      fetchAvailableOrders();
      const interval = setInterval(fetchAvailableOrders, 10000);
      return () => clearInterval(interval);
    }
  }, [isOnline]);

  async function fetchAvailableOrders() {
    try {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .in('status', ['ready', 'paid_verified'])
        .is('courier_id', null)
        .order('created_at', { ascending: false })
        .limit(20);

      setOrders(data || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  async function acceptOrder(orderId: string) {
    try {
      const { error: jobError } = await supabase.from('courier_jobs').insert({
        courier_id: courier.user_id,
        order_id: orderId,
        status: 'assigned',
      });

      if (jobError) throw jobError;

      const { error: orderError } = await supabase
        .from('orders')
        .update({ status: 'in_delivery', courier_id: courier.user_id })
        .eq('id', orderId);

      if (orderError) throw orderError;

      Alert.alert('Sucesso', 'Pedido aceite!');
      fetchAvailableOrders();
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    }
  }

  if (!isOnline) {
    return (
      <View style={styles.tabEmpty}>
        <Text style={styles.tabEmptyText}>
          Active o modo Online para ver pedidos disponíveis
        </Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.tabLoading}>
        <ActivityIndicator color="#2563eb" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.tabContent}>
      {orders.length === 0 ? (
        <View style={styles.tabEmpty}>
          <Text style={styles.tabEmptyText}>Nenhum pedido disponível</Text>
        </View>
      ) : (
        orders.map((order) => (
          <View key={order.id} style={styles.orderCard}>
            <View style={styles.orderHeader}>
              <Text style={styles.orderRef}>#{order.reference || order.id.slice(0, 8)}</Text>
              <Text style={styles.orderTotal}>{formatCVE(order.total_cve)}</Text>
            </View>

            <View style={styles.orderDetail}>
              <MapPin size={14} color="#6b7280" />
              <Text style={styles.orderAddress} numberOfLines={1}>
                {order.address || 'Pickup no restaurante'}
              </Text>
            </View>

            <Text style={styles.orderType}>
              {order.delivery_type === 'delivery' ? '🚚 Entrega' : '🏪 Pickup'}
            </Text>

            <TouchableOpacity
              style={styles.acceptButton}
              onPress={() => acceptOrder(order.id)}>
              <Text style={styles.acceptButtonText}>Aceitar Pedido</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

function ActiveTab({ courier }: { courier: any }) {
  const [activeJob, setActiveJob] = useState<any>(null);
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActiveJob();
  }, [courier]);

  async function fetchActiveJob() {
    try {
      const { data: jobData } = await supabase
        .from('courier_jobs')
        .select('*, orders(*)')
        .eq('courier_id', courier.user_id)
        .in('status', ['assigned', 'picked_up'])
        .maybeSingle();

      setActiveJob(jobData);
      setOrder(jobData?.orders);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  async function updateJobStatus(newStatus: string) {
    try {
      const { error } = await supabase
        .from('courier_jobs')
        .update({ status: newStatus })
        .eq('id', activeJob.id);

      if (error) throw error;

      if (newStatus === 'completed') {
        await supabase.from('orders').update({ status: 'completed' }).eq('id', order.id);
      }

      Alert.alert('Sucesso', 'Estado atualizado');
      fetchActiveJob();
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    }
  }

  if (loading) {
    return (
      <View style={styles.tabLoading}>
        <ActivityIndicator color="#2563eb" />
      </View>
    );
  }

  if (!activeJob || !order) {
    return (
      <View style={styles.tabEmpty}>
        <Text style={styles.tabEmptyText}>Nenhuma entrega ativa</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.tabContent}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Pedido Atual</Text>
        <Text style={styles.cardRef}>#{order.reference || order.id.slice(0, 8)}</Text>
        <Text style={styles.cardTotal}>{formatCVE(order.total_cve)}</Text>

        {order.address && (
          <View style={styles.addressRow}>
            <MapPin size={16} color="#6b7280" />
            <Text style={styles.addressText}>{order.address}</Text>
          </View>
        )}

        {order.pickup_code && (
          <View style={styles.codeRow}>
            <Text style={styles.codeLabel}>Código Pickup:</Text>
            <Text style={styles.codeValue}>{order.pickup_code}</Text>
          </View>
        )}

        {order.delivery_code && (
          <View style={styles.codeRow}>
            <Text style={styles.codeLabel}>Código Entrega:</Text>
            <Text style={styles.codeValue}>{order.delivery_code}</Text>
          </View>
        )}

        {activeJob.status === 'assigned' && (
          <TouchableOpacity
            style={styles.statusButton}
            onPress={() => updateJobStatus('picked_up')}>
            <Text style={styles.statusButtonText}>Iniciar Entrega</Text>
          </TouchableOpacity>
        )}

        {activeJob.status === 'picked_up' && (
          <TouchableOpacity
            style={styles.statusButton}
            onPress={() => updateJobStatus('completed')}>
            <Text style={styles.statusButtonText}>Concluir Entrega</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

function EarningsTab({ courier }: { courier: any }) {
  const [stats, setStats] = useState({ total: 0, count: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEarnings();
  }, [courier]);

  async function fetchEarnings() {
    try {
      const { data } = await supabase
        .from('courier_jobs')
        .select('orders(total_cve)')
        .eq('courier_id', courier.user_id)
        .eq('status', 'completed');

      const total = (data || []).reduce((sum, job: any) => sum + (job.orders?.total_cve || 0), 0);
      const count = data?.length || 0;

      setStats({ total, count });
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.tabLoading}>
        <ActivityIndicator color="#2563eb" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.tabContent}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Ganhos Totais</Text>
        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Entregas completadas</Text>
          <Text style={styles.statValue}>{stats.count}</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Total de pedidos</Text>
          <Text style={styles.statValue}>{formatCVE(stats.total)}</Text>
        </View>
        <Text style={styles.noteText}>
          Nota: O total representa o valor dos pedidos entregues. A sua comissão será calculada
          pelo sistema de pagamentos.
        </Text>
      </View>
    </ScrollView>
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
  onlineToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomColor: '#e5e7eb',
    borderBottomWidth: 1,
  },
  onlineLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomColor: '#e5e7eb',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#2563eb',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#2563eb',
  },
  tabContent: {
    flex: 1,
  },
  tabLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabEmpty: {
    padding: 40,
    alignItems: 'center',
  },
  tabEmptyText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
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
  cardRef: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  cardTotal: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2563eb',
    marginBottom: 12,
  },
  orderCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  orderRef: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  orderTotal: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2563eb',
  },
  orderDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  orderAddress: {
    fontSize: 13,
    color: '#6b7280',
    flex: 1,
  },
  orderType: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 12,
  },
  acceptButton: {
    backgroundColor: '#10b981',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  acceptButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 12,
  },
  addressText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    backgroundColor: '#f9fafb',
    padding: 10,
    borderRadius: 8,
  },
  codeLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  codeValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    fontFamily: 'monospace',
  },
  statusButton: {
    backgroundColor: '#2563eb',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  statusButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563eb',
  },
  noteText: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 8,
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
