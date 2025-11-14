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
import { ChevronLeft, Plus, Trash2 } from 'lucide-react-native';
import { formatCVE } from '@/utils/currency';

export default function VendorMenu() {
  const router = useRouter();
  const { user } = useAuth();
  const [vendor, setVendor] = useState<any>(null);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');

  useEffect(() => {
    fetchMenuData();
  }, [user]);

  async function fetchMenuData() {
    if (!user) return;

    try {
      setLoading(true);

      const { data: vendorData } = await supabase
        .from('vendors')
        .select('*')
        .eq('owner_user_id', user.id)
        .maybeSingle();

      setVendor(vendorData);

      if (vendorData) {
        const { data: itemsData } = await supabase
          .from('menu_items')
          .select('*')
          .eq('vendor_id', vendorData.id)
          .order('created_at', { ascending: false });

        setMenuItems(itemsData || []);
      }
    } catch (error) {
      console.error('Error fetching menu data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddItem() {
    if (!newItemName.trim() || !newItemPrice.trim()) {
      Alert.alert('Erro', 'Preencha nome e preço');
      return;
    }

    const price = parseFloat(newItemPrice);
    if (isNaN(price) || price <= 0) {
      Alert.alert('Erro', 'Preço inválido');
      return;
    }

    if (!vendor) {
      Alert.alert('Erro', 'Restaurante não encontrado');
      return;
    }

    setAdding(true);
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .insert({
          vendor_id: vendor.id,
          name: newItemName.trim(),
          price_cve: price,
          is_available: true,
        })
        .select()
        .single();

      if (error) throw error;

      setMenuItems([data, ...menuItems]);
      setNewItemName('');
      setNewItemPrice('');
      Alert.alert('Sucesso', 'Item adicionado ao menu');
    } catch (error: any) {
      console.error('Error adding item:', error);
      Alert.alert('Erro', error.message || 'Falha ao adicionar item');
    } finally {
      setAdding(false);
    }
  }

  async function handleDeleteItem(itemId: string) {
    Alert.alert('Confirmar', 'Remover este item do menu?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          try {
            const { error } = await supabase.from('menu_items').delete().eq('id', itemId);

            if (error) throw error;

            setMenuItems(menuItems.filter((item) => item.id !== itemId));
            Alert.alert('Sucesso', 'Item removido');
          } catch (error: any) {
            console.error('Error deleting item:', error);
            Alert.alert('Erro', error.message || 'Falha ao remover item');
          }
        },
      },
    ]);
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!vendor) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ChevronLeft size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Menu</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Restaurante não encontrado</Text>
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
        <Text style={styles.headerTitle}>Gerir Menu</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.addSection}>
          <Text style={styles.sectionTitle}>Adicionar Item</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nome do Prato</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Cachupa Rica"
              value={newItemName}
              onChangeText={setNewItemName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Preço (CVE)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: 500"
              value={newItemPrice}
              onChangeText={setNewItemPrice}
              keyboardType="numeric"
            />
          </View>

          <TouchableOpacity
            style={[styles.addButton, adding && styles.buttonDisabled]}
            onPress={handleAddItem}
            disabled={adding}>
            {adding ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Plus size={20} color="#ffffff" />
                <Text style={styles.addButtonText}>Adicionar ao Menu</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>Menu ({menuItems.length})</Text>

          {menuItems.length === 0 ? (
            <View style={styles.emptyMenu}>
              <Text style={styles.emptyMenuText}>
                Nenhum item no menu. Adicione o primeiro!
              </Text>
            </View>
          ) : (
            menuItems.map((item) => (
              <View key={item.id} style={styles.menuItem}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemPrice}>{formatCVE(item.price_cve)}</Text>
                </View>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteItem(item.id)}>
                  <Trash2 size={20} color="#dc2626" />
                </TouchableOpacity>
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
  addSection: {
    backgroundColor: '#ffffff',
    padding: 20,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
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
  addButton: {
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  menuSection: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  emptyMenu: {
    backgroundColor: '#ffffff',
    padding: 32,
    borderRadius: 12,
    alignItems: 'center',
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  emptyMenuText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  menuItem: {
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderColor: '#e5e7eb',
    borderWidth: 1,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  deleteButton: {
    padding: 8,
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
    textAlign: 'center',
  },
});
