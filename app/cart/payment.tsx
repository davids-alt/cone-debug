import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/services/supabase';
import { ChevronLeft, Copy, ExternalLink } from 'lucide-react-native';
import { formatCVE } from '@/utils/currency';

function getParam(params: Record<string, any>, key: string): string {
  const val = params[key];
  return Array.isArray(val) ? String(val[0]) : String(val ?? '');
}

type OrderDetails = {
  order_id: string;
  reference: string;
  amount_cve: number;
  iban: string;
  account_name: string | null;
  qr_payload: string | null;
};

export default function PaymentScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    order_id?: string;
    // we’ll accept both shapes
    reference?: string;
    ref?: string;
    amount_cve?: string;
    amt?: string;
    iban?: string;
    account_name?: string;
    qr_payload?: string;
  }>();

  // Read base params (support both ref/amt and reference/amount_cve)
  const orderId = useMemo(() => getParam(params as any, 'order_id'), [params]);

  const referenceParam =
    getParam(params as any, 'reference') || getParam(params as any, 'ref');

  const amountParam =
    getParam(params as any, 'amount_cve') || getParam(params as any, 'amt');

  const ibanParam = getParam(params as any, 'iban');
  const accountNameParam = getParam(params as any, 'account_name');
  const qrPayloadParam = getParam(params as any, 'qr_payload');

  const [uploading, setUploading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<string>('unpaid');

  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [details, setDetails] = useState<OrderDetails | null>(null);

  // Build initial state from params if present
  useEffect(() => {
    if (!orderId) return;

    // If all essential fields are present, set them directly.
    const amountNum = Number.parseInt(amountParam || '0', 10);

    if (referenceParam && amountNum > 0 && ibanParam) {
      setDetails({
        order_id: orderId,
        reference: referenceParam,
        amount_cve: amountNum,
        iban: ibanParam,
        account_name: accountNameParam || 'Coné Serviços',
        qr_payload: qrPayloadParam || null,
      });
    } else {
      // Fallback: fetch from DB
      void fetchFromDB();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const fetchFromDB = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setLoadErr(null);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('id, reference, total_cve, pay_to_iban, payment_status')
        .eq('id', orderId)
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error('Pedido não encontrado');

      setPaymentStatus(data.payment_status || 'unpaid');

      setDetails({
        order_id: data.id,
        reference: data.reference,
        amount_cve: Number(data.total_cve || 0),
        iban: data.pay_to_iban || 'CV64 0001 0000 0000 0000 0000', // default
        account_name: accountNameParam || 'Coné Serviços', // default
        qr_payload:
          qrPayloadParam ||
          `${data.pay_to_iban || 'CV64 0001 0000 0000 0000 0000'}|${Number(
            data.total_cve || 0
          )}|${data.reference}|${accountNameParam || 'Coné Serviços'}`,
      });
    } catch (e: any) {
      setLoadErr(e?.message ?? 'Falha ao carregar os dados do pagamento');
    } finally {
      setLoading(false);
    }
  }, [orderId, accountNameParam, qrPayloadParam]);

  // Realtime payment status
  useEffect(() => {
    if (!orderId) return;
    const channel = supabase
      .channel(`order-${orderId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` },
        (payload) => {
          const status = payload?.new?.payment_status as string | undefined;
          if (status) {
            setPaymentStatus(status);
            if (status === 'paid_verified') {
              router.replace(`/orders/${orderId}`);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId, router]);

  async function copyToClipboard(text: string, label: string) {
    try {
      await Clipboard.setStringAsync(text);
      Alert.alert('Copiado', `${label} copiado para a área de transferência`);
    } catch {
      Alert.alert('Erro', 'Não foi possível copiar');
    }
  }

  async function handleUploadReceipt() {
    if (!orderId) {
      Alert.alert('Erro', 'ID do pedido não encontrado');
      return;
    }
    setUploading(true);
    try {
      const { error } = await supabase.rpc('attach_payment_proof', {
        p_order: orderId,
        p_url: 'mock://comprovativo',
      });
      if (error) throw error;
      Alert.alert('Comprovativo Enviado', 'Aguarde a confirmação do pagamento.');
    } catch (e: any) {
      Alert.alert('Erro', e?.message ?? 'Não foi possível enviar o comprovativo');
    } finally {
      setUploading(false);
    }
  }

  function handleOpenBank() {
    Alert.alert('Abrir App do Banco', 'Use os dados abaixo no seu banco.', [{ text: 'OK' }]);
  }

  const ibanToShow = details?.iban || ibanParam || 'CV64 0001 0000 0000 0000 0000';
  const refToShow = details?.reference || referenceParam || '';
  const amtToShow =
    details?.amount_cve ??
    Number.parseInt(amountParam || '0', 10) ??
    0;
  const accToShow = details?.account_name || accountNameParam || 'Coné Serviços';
  const qrToShow = details?.qr_payload || qrPayloadParam || '';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Dados de Pagamento</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator />
          <Text style={{ marginTop: 12, color: '#6b7280' }}>A carregar…</Text>
        </View>
      ) : (
        <ScrollView style={styles.content}>
          {!!loadErr && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{loadErr}</Text>
              <TouchableOpacity onPress={fetchFromDB} style={styles.tryAgain}>
                <Text style={styles.tryAgainText}>Tentar novamente</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.statusCard}>
            <Text style={styles.statusEmoji}>{paymentStatus === 'paid_verified' ? '✅' : '⏳'}</Text>
            <Text style={styles.statusTitle}>
              {paymentStatus === 'paid_verified' ? 'Pagamento Confirmado' : 'Aguardando Pagamento'}
            </Text>
            <Text style={styles.statusSubtitle}>
              {paymentStatus === 'paid_verified'
                ? 'Obrigado! Estamos a preparar o seu pedido.'
                : 'Faça a transferência bancária usando os dados abaixo'}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Dados Bancários</Text>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>IBAN</Text>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldValue}>{ibanToShow}</Text>
                <TouchableOpacity style={styles.copyButton} onPress={() => copyToClipboard(ibanToShow, 'IBAN')}>
                  <Copy size={18} color="#2563eb" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Titular</Text>
              <Text style={styles.fieldValue}>{accToShow}</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Montante</Text>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldValueAmount}>{formatCVE(amtToShow || 0)}</Text>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Referência</Text>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldValueRef}>{refToShow}</Text>
                <TouchableOpacity
                  style={styles.copyButton}
                  onPress={() => copyToClipboard(refToShow, 'Referência')}
                >
                  <Copy size={18} color="#2563eb" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>QR Code (Pagamento)</Text>
            <View style={styles.qrPlaceholder}>
              <Text style={styles.qrText}>
                {qrToShow ? `QR: ${qrToShow.slice(0, 40)}...` : 'Sem QR disponível'}
              </Text>
              <Text style={styles.qrNote}>
                Escaneie no app do seu banco para preencher automaticamente
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.actionButton} onPress={handleOpenBank}>
            <ExternalLink size={20} color="#ffffff" />
            <Text style={styles.actionButtonText}>Abrir App do Banco</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.actionButtonSecondary]}
            onPress={handleUploadReceipt}
            disabled={uploading}
          >
            <Text style={styles.actionButtonTextSecondary}>
              {uploading ? 'A Enviar…' : 'Enviar Comprovativo'}
            </Text>
          </TouchableOpacity>

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>💡 Próximos Passos</Text>
            <Text style={styles.infoText}>
              1. Copie o IBAN e a Referência{'\n'}
              2. Abra o app do seu banco{'\n'}
              3. Faça a transferência{'\n'}
              4. Aguarde a confirmação (normalmente em minutos)
            </Text>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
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

  errorBanner: {
    backgroundColor: '#fee2e2',
    borderColor: '#fecaca',
    borderWidth: 1,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
  },
  errorText: { color: '#991b1b', fontSize: 13, marginBottom: 8 },
  tryAgain: { alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6, backgroundColor: '#fff' },
  tryAgainText: { color: '#2563eb', fontWeight: '600', fontSize: 13 },

  statusCard: {
    backgroundColor: '#fef3c7', marginHorizontal: 16, marginTop: 16, padding: 20,
    borderRadius: 12, alignItems: 'center',
  },
  statusEmoji: { fontSize: 48, marginBottom: 12 },
  statusTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 8 },
  statusSubtitle: { fontSize: 14, color: '#6b7280', textAlign: 'center' },

  card: {
    backgroundColor: '#ffffff', marginHorizontal: 16, marginTop: 16, padding: 20,
    borderRadius: 12, borderColor: '#e5e7eb', borderWidth: 1,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 16 },
  field: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#6b7280', marginBottom: 6 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fieldValue: { fontSize: 15, color: '#111827', flex: 1 },
  fieldValueAmount: { fontSize: 24, fontWeight: '700', color: '#2563eb' },
  fieldValueRef: { fontSize: 18, fontWeight: '600', color: '#111827', fontFamily: 'monospace' },
  copyButton: { padding: 8 },

  qrPlaceholder: {
    backgroundColor: '#f9fafb', padding: 20, borderRadius: 8, alignItems: 'center',
    borderColor: '#e5e7eb', borderWidth: 1,
  },
  qrText: { fontSize: 12, color: '#6b7280', marginBottom: 8, textAlign: 'center' },
  qrNote: { fontSize: 12, color: '#9ca3af', textAlign: 'center' },

  actionButton: {
    backgroundColor: '#2563eb', marginHorizontal: 16, marginTop: 16, padding: 16,
    borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  actionButtonSecondary: { backgroundColor: '#ffffff', borderColor: '#2563eb', borderWidth: 2 },
  actionButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  actionButtonTextSecondary: { color: '#2563eb', fontSize: 16, fontWeight: '600' },

  infoCard: {
    backgroundColor: '#eff6ff', marginHorizontal: 16, marginTop: 16, padding: 16,
    borderRadius: 12, borderColor: '#bfdbfe', borderWidth: 1,
  },
  infoTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 8 },
  infoText: { fontSize: 13, color: '#374151', lineHeight: 20 },
});
