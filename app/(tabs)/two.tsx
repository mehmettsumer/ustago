import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Image, Linking, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../../constants/firebase';

export default function CustomerInteractionsScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [subTab, setSubTab] = useState<'messages' | 'favorites'>('messages');

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    const q = query(collection(db, 'shop_interactions'), where('customerId', '==', uid));
    const unsubInter = onSnapshot(q, (snap) => {
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const unsubUser = onSnapshot(doc(db, 'users', uid), (snap) => {
      if (snap.exists()) {
        setFavorites(snap.data().favorites || []);
      }
    });

    return () => {
      unsubInter();
      unsubUser();
    };
  }, []);

  return (
    <LinearGradient colors={['#060913', '#0B1120', '#111827']} style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.headerTitle}>Mesajlarım & Favoriler</Text>
          <Text style={styles.headerSub}>Usta yanıtları, randevu onayları ve kaydettiğiniz favori dükkanlar.</Text>

          <View style={styles.switchBar}>
            <TouchableOpacity
              style={[styles.switchBtn, subTab === 'messages' && styles.switchBtnActive]}
              onPress={() => setSubTab('messages')}
            >
              <Text style={[styles.switchText, subTab === 'messages' && styles.switchTextActive]}>
                Mesaj & Randevu ({items.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.switchBtn, subTab === 'favorites' && styles.switchBtnActive]}
              onPress={() => setSubTab('favorites')}
            >
              <Text style={[styles.switchText, subTab === 'favorites' && styles.switchTextActive]}>
                Favori Dükkanlarım ({favorites.length})
              </Text>
            </TouchableOpacity>
          </View>

          {subTab === 'messages' ? (
            items.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="chatbubbles-outline" size={48} color="#64748B" />
                <Text style={styles.emptyTitle}>Henüz bir dükkanla iletişime geçmediniz</Text>
                <Text style={styles.emptyDesc}>
                  Keşfet ekranından mahallenize en yakın usta dükkanlarını inceleyip fotoğraf/mesaj atabilir veya randevu alabilirsiniz.
                </Text>
              </View>
            ) : (
              items.map((item) => (
                <View key={item.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <Text style={styles.shopName}>{item.shopName}</Text>
                    <View
                      style={[
                        styles.badge,
                        {
                          backgroundColor:
                            item.status === 'confirmed'
                              ? 'rgba(16,185,129,0.2)'
                              : 'rgba(249,115,22,0.2)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          { color: item.status === 'confirmed' ? '#34D399' : '#FB923C' },
                        ]}
                      >
                        {item.status === 'confirmed'
                          ? `ONAYLANDI: ${item.appointmentDate}`
                          : item.type === 'appointment'
                          ? `Randevu: ${item.appointmentDate}`
                          : 'Mesaj İletildi'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.profText}>
                    {item.masterName} • {item.profession}
                  </Text>
                  <Text style={styles.msgText}>{item.message}</Text>

                  {item.imageUrl && <Image source={{ uri: item.imageUrl }} style={styles.photo} />}

                  {item.masterReply && (
                    <View style={styles.replyBox}>
                      <Text style={styles.replyHeader}>Ustanın Yanıtı:</Text>
                      <Text style={styles.replyContent}>{item.masterReply}</Text>
                    </View>
                  )}

                  {item.masterPhone && (
                    <TouchableOpacity
                      style={styles.callBtn}
                      onPress={() => Linking.openURL(`tel:${item.masterPhone}`)}
                    >
                      <Ionicons name="call" size={14} color="#FFF" />
                      <Text style={styles.callBtnText}>Ustayı Telefonla Ara</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))
            )
          ) : favorites.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="heart-outline" size={48} color="#64748B" />
              <Text style={styles.emptyTitle}>Henüz favori dükkanınız yok</Text>
              <Text style={styles.emptyDesc}>
                Beğendiğiniz usta dükkanlarının sağ üst köşesindeki kalp ikonuna dokunarak buraya kaydedebilirsiniz.
              </Text>
            </View>
          ) : (
            favorites.map((fav: any) => (
              <View key={fav.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.shopName}>{fav.shopName}</Text>
                  <Text style={{ color: '#FBBF24', fontWeight: '800' }}>{fav.rating} ★</Text>
                </View>
                <Text style={styles.profText}>
                  {fav.fullName} • {fav.profession} • {fav.district}/{fav.city}
                </Text>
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
  scroll: { padding: 18, paddingBottom: 30 },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#FFF', marginTop: 6 },
  headerSub: { fontSize: 13, color: '#94A3B8', marginTop: 4, marginBottom: 16 },
  switchBar: {
    flexDirection: 'row',
    backgroundColor: '#131C31',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  switchBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  switchBtnActive: { backgroundColor: '#F97316' },
  switchText: { fontSize: 12, fontWeight: '700', color: '#94A3B8' },
  switchTextActive: { color: '#FFF', fontWeight: '800' },
  emptyBox: {
    backgroundColor: '#131C31',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginTop: 10,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#FFF', marginTop: 12 },
  emptyDesc: { fontSize: 13, color: '#94A3B8', textAlign: 'center', marginTop: 6, lineHeight: 19 },
  card: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 8 },
  shopName: { fontSize: 15, fontWeight: '800', color: '#FFF', flex: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: '800' },
  profText: { fontSize: 12, color: '#94A3B8', marginBottom: 8 },
  msgText: { fontSize: 13, color: '#E2E8F0', backgroundColor: '#090D16', padding: 10, borderRadius: 10 },
  photo: { width: '100%', height: 160, borderRadius: 12, marginTop: 10 },
  replyBox: {
    backgroundColor: 'rgba(16,185,129,0.14)',
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#34D399',
    marginTop: 10,
  },
  replyHeader: { fontSize: 11, fontWeight: '800', color: '#34D399' },
  replyContent: { fontSize: 13, color: '#FFF', marginTop: 2 },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#38BDF8',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
    marginTop: 10,
  },
  callBtnText: { color: '#090D16', fontSize: 12, fontWeight: '900' },
});