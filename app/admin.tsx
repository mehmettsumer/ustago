import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { collection, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    Alert,
    Image,
    Linking,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../constants/firebase';

export default function AdminApprovalScreen() {
  const router = useRouter();
  const [masters, setMasters] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState<'pending' | 'approved' | 'rejected'>('pending');

  useEffect(() => {
    const q = query(collection(db, 'users'), where('role', '==', 'master'));
    const unsub = onSnapshot(q, (snap) => {
      setMasters(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const handleDecision = async (masterId: string, shopName: string, decision: 'approved' | 'rejected') => {
    await updateDoc(doc(db, 'users', masterId), {
      approvalStatus: decision,
    });
    Alert.alert(
      decision === 'approved' ? 'Dükkan Onaylandı!' : 'Başvuru Reddedildi',
      decision === 'approved'
        ? `${shopName} onaylandı. Usta artık giriş yapabilir ve vitrinde müşterilere görünecek.`
        : `${shopName} başvurusu reddedildi.`
    );
  };

  const filteredList = masters.filter((m) => (m.approvalStatus || 'approved') === filterStatus);

  return (
    <LinearGradient colors={['#060913', '#0B1120', '#111827']} style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Yönetici Vergi Levhası Onayı</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.tabsRow}>
          {[
            { key: 'pending', label: `Bekleyenler (${masters.filter((m) => m.approvalStatus === 'pending').length})` },
            { key: 'approved', label: `Onaylılar (${masters.filter((m) => (m.approvalStatus || 'approved') === 'approved').length})` },
            { key: 'rejected', label: `Reddedilenler` },
          ].map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabBtn, filterStatus === t.key && styles.tabBtnActive]}
              onPress={() => setFilterStatus(t.key as any)}
            >
              <Text style={[styles.tabText, filterStatus === t.key && styles.tabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {filteredList.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="checkmark-done-circle-outline" size={46} color="#64748B" />
              <Text style={styles.emptyText}>Bu kategoride kayıtlı başvuru bulunmuyor.</Text>
            </View>
          ) : (
            filteredList.map((m) => (
              <View key={m.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.shopName}>{m.shopName || m.fullName}</Text>
                  <Text style={styles.profBadge}>{m.profession}</Text>
                </View>

                <Text style={styles.infoLine}>Yetkili: {m.fullName} • Tel: {m.phone}</Text>
                <Text style={styles.infoLine}>Konum: {m.neighborhood}, {m.district} / {m.city}</Text>

                <View style={styles.taxBox}>
                  <Text style={styles.taxHeader}>RESMİ VERGİ BİLGİLERİ</Text>
                  <Text style={styles.taxDetail}>Vergi / T.C. No: <Text style={{ color: '#FFF', fontWeight: '800' }}>{m.taxNumber || 'Belirtilmedi'}</Text></Text>
                  <Text style={styles.taxDetail}>Vergi Dairesi: <Text style={{ color: '#FFF', fontWeight: '800' }}>{m.taxOffice || 'Belirtilmedi'}</Text></Text>
                  {m.accountantInfo ? (
                    <Text style={styles.taxDetail}>Mali Müşavir: {m.accountantInfo}</Text>
                  ) : null}

                  {m.taxPlateUri && m.taxPlateType === 'image' && (
                    <Image source={{ uri: m.taxPlateUri }} style={styles.taxImg} />
                  )}

                  {m.taxPlateUri && m.taxPlateType === 'pdf' && (
                    <TouchableOpacity
                      style={styles.pdfOpenBtn}
                      onPress={() => Linking.openURL(m.taxPlateUri)}
                    >
                      <Ionicons name="document-text" size={18} color="#38BDF8" />
                      <Text style={styles.pdfOpenText}>Yüklenen PDF Belgesini Aç ({m.taxPlateName})</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.actionsRow}>
                  {filterStatus !== 'approved' && (
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => handleDecision(m.id, m.shopName || m.fullName, 'approved')}
                    >
                      <Ionicons name="checkmark-circle" size={18} color="#FFF" />
                      <Text style={styles.btnText}>Onayla & Dükkanı Aç</Text>
                    </TouchableOpacity>
                  )}
                  {filterStatus !== 'rejected' && (
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => handleDecision(m.id, m.shopName || m.fullName, 'rejected')}
                    >
                      <Ionicons name="close-circle" size={18} color="#FFF" />
                      <Text style={styles.btnText}>Reddet</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#131C31',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topTitle: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  tabsRow: { flexDirection: 'row', padding: 12, gap: 8 },
  tabBtn: {
    flex: 1,
    backgroundColor: '#131C31',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  tabBtnActive: { backgroundColor: '#F97316', borderColor: '#F97316' },
  tabText: { fontSize: 11, fontWeight: '700', color: '#94A3B8' },
  tabTextActive: { color: '#FFF', fontWeight: '800' },
  scroll: { padding: 16, paddingBottom: 30 },
  emptyBox: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  emptyText: { color: '#94A3B8', fontSize: 13, marginTop: 10 },
  card: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.3)',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  shopName: { fontSize: 16, fontWeight: '800', color: '#FFF', flex: 1 },
  profBadge: {
    backgroundColor: 'rgba(56,189,248,0.18)',
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  infoLine: { fontSize: 12, color: '#94A3B8', marginBottom: 3 },
  taxBox: {
    backgroundColor: '#090D16',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  taxHeader: { fontSize: 10, fontWeight: '900', color: '#F97316', marginBottom: 6, letterSpacing: 0.6 },
  taxDetail: { fontSize: 12, color: '#CBD5E1', marginBottom: 3 },
  taxImg: { width: '100%', height: 180, borderRadius: 10, marginTop: 10 },
  pdfOpenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(56,189,248,0.14)',
    padding: 10,
    borderRadius: 10,
    gap: 8,
    marginTop: 8,
  },
  pdfOpenText: { color: '#38BDF8', fontSize: 12, fontWeight: '700', flex: 1 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  approveBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    height: 46,
    borderRadius: 12,
    gap: 6,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    height: 46,
    borderRadius: 12,
    gap: 6,
  },
  btnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
});