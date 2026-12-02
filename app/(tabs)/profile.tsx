import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../../constants/firebase';

const ADMIN_EMAILS = [
  'mehmetsumer.dev@gmail.com',
];

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [pendingCount, setPendingCount] = useState<number>(0);

  const currentEmail = (auth.currentUser?.email || '').toLowerCase();
  const isAdmin = ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(currentEmail) || profile?.role === 'admin';

  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      getDoc(doc(db, 'users', user.uid)).then((snap) => {
        if (snap.exists()) setProfile(snap.data());
      });
    }

    if (isAdmin) {
      const q = query(
        collection(db, 'users'),
        where('role', '==', 'master'),
        where('approvalStatus', '==', 'pending')
      );
      const unsub = onSnapshot(q, (snap) => {
        setPendingCount(snap.size);
      });
      return () => unsub();
    }
  }, [isAdmin]);

  const handleLogout = async () => {
    Alert.alert('Çıkış Yap', 'Hesabınızdan çıkış yapmak istediğinize emin misiniz?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış Yap',
        style: 'destructive',
        onPress: async () => {
          await signOut(auth);
          router.replace('/welcome' as any);
        },
      },
    ]);
  };

  const isMaster = profile?.role === 'master';

  return (
    <LinearGradient colors={['#060913', '#0B1120', '#111827']} style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.headerTitle}>Hesap & Profil</Text>

          <LinearGradient
            colors={['rgba(56,189,248,0.16)', 'rgba(19,28,49,0.95)']}
            style={styles.userCard}
          >
            <LinearGradient colors={['#F97316', '#EA580C']} style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(profile?.fullName || auth.currentUser?.displayName || 'U').charAt(0).toUpperCase()}
              </Text>
            </LinearGradient>

            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>
                {isMaster ? profile?.shopName || profile?.fullName : profile?.fullName || 'Mehmet Sümer'}
              </Text>
              <Text style={styles.userEmail}>{profile?.email || auth.currentUser?.email}</Text>
              <View style={styles.roleTag}>
                <Text style={styles.roleTagText}>
                  {isAdmin
                    ? '★ Sistem Yöneticisi (Onay Yetkili)'
                    : isMaster
                    ? `Vergi Levhalı Onaylı Esnaf • ${profile?.profession}`
                    : 'Doğrulanmış Müşteri'}
                </Text>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <Ionicons name="call-outline" size={20} color="#38BDF8" />
              <Text style={styles.infoLabel}>Telefon</Text>
              <Text style={styles.infoValue}>{profile?.phone || '-'}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={20} color="#F97316" />
              <Text style={styles.infoLabel}>Konum</Text>
              <Text style={styles.infoValue}>
                {profile?.district || 'Çankaya'} / {profile?.city || 'Ankara'}
              </Text>
            </View>
            {isMaster && profile?.taxNumber && (
              <>
                <View style={styles.divider} />
                <View style={styles.infoRow}>
                  <Ionicons name="document-text-outline" size={20} color="#FBBF24" />
                  <Text style={styles.infoLabel}>Vergi No</Text>
                  <Text style={styles.infoValue}>{profile.taxNumber}</Text>
                </View>
              </>
            )}
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#34D399" />
              <Text style={styles.infoLabel}>KVKK & Güvenlik</Text>
              <Text style={[styles.infoValue, { color: '#34D399' }]}>Doğrulandı</Text>
            </View>
          </View>

          {isAdmin && (
            <TouchableOpacity
              style={styles.adminBtn}
              onPress={() => router.push('/admin' as any)}
            >
              <Ionicons name="shield-checkmark" size={20} color="#090D16" />
              <Text style={styles.adminBtnText}>
                Yönetici Vergi Levhası Onay Paneli {pendingCount > 0 ? `(${pendingCount} Bekleyen)` : ''}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#F87171" />
            <Text style={styles.logoutText}>Hesaptan Çıkış Yap</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 18 },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#FFF', marginTop: 6, marginBottom: 18 },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.3)',
    gap: 14,
    marginBottom: 18,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#FFF', fontSize: 24, fontWeight: '900' },
  userName: { fontSize: 18, fontWeight: '800', color: '#FFF' },
  userEmail: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  roleTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(56,189,248,0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 6,
  },
  roleTagText: { fontSize: 11, fontWeight: '800', color: '#38BDF8' },
  infoBox: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10 },
  infoLabel: { flex: 1, fontSize: 14, color: '#94A3B8', fontWeight: '600' },
  infoValue: { fontSize: 14, color: '#FFF', fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#1E293B' },
  adminBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#38BDF8',
    height: 54,
    borderRadius: 16,
    gap: 8,
    marginBottom: 12,
  },
  adminBtnText: { color: '#090D16', fontSize: 14, fontWeight: '900' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239,68,68,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    height: 52,
    borderRadius: 16,
    gap: 8,
  },
  logoutText: { color: '#F87171', fontSize: 15, fontWeight: '800' },
});