import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../../constants/firebase';

export default function MasterShopDashboard() {
  const uid = auth.currentUser?.uid;
  const [shopData, setShopData] = useState<any>(null);
  const [interactions, setInteractions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'stats' | 'messages' | 'portfolio' | 'catalog' | 'settings'>('stats');

  // Dükkan Ayarları
  const [shopName, setShopName] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [bio, setBio] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [saving, setSaving] = useState(false);

  // Portföy Fotoğraf Ekleme
  const [workTitle, setWorkTitle] = useState('');
  const [workPhoto, setWorkPhoto] = useState<string | null>(null);
  const [uploadingWork, setUploadingWork] = useState(false);

  // Hizmet & Fiyat Kataloğu Ekleme
  const [srvName, setSrvName] = useState('');
  const [srvPrice, setSrvPrice] = useState('');

  // Müşteriye Yanıt Modalı
  const [replyModalItem, setReplyModalItem] = useState<any>(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    if (!uid) return;

    const unsubShop = onSnapshot(doc(db, 'users', uid), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setShopData(d);
        setShopName(d.shopName || `${d.fullName} ${d.profession || 'Hizmetleri'}`);
        setNeighborhood(d.neighborhood || `${d.district || 'Merkez'} Mah.`);
        setBio(d.bio || '');
        setIsAvailable(d.isAvailable !== false);
      }
    });

    const q = query(collection(db, 'shop_interactions'), where('shopId', '==', uid));
    const unsubInter = onSnapshot(q, (snap) => {
      setInteractions(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubShop();
      unsubInter();
    };
  }, [uid]);

  const handleToggleShopOpen = async (val: boolean) => {
    setIsAvailable(val);
    if (!uid) return;
    await updateDoc(doc(db, 'users', uid), { isAvailable: val });
  };

  const handleSaveShopSettings = async () => {
    if (!uid) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', uid), {
        shopName: shopName.trim(),
        neighborhood: neighborhood.trim(),
        bio: bio.trim(),
      });
      Alert.alert('Dükkan Güncellendi', 'Vitrin bilgileriniz müşterilere anında yansıtıldı.');
    } catch {
      Alert.alert('Hata', 'Bilgiler güncellenemedi.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddServicePrice = async () => {
    if (!srvName.trim() || !srvPrice.trim() || !uid) {
      Alert.alert('Eksik Bilgi', 'Lütfen hizmet adını ve ortalama fiyatını yazın.');
      return;
    }
    const formattedPrice = srvPrice.includes('₺') ? srvPrice.trim() : `${srvPrice.trim()}₺`;
    await updateDoc(doc(db, 'users', uid), {
      serviceCatalog: arrayUnion({
        id: Date.now().toString(),
        name: srvName.trim(),
        price: formattedPrice,
      }),
    });
    setSrvName('');
    setSrvPrice('');
    Alert.alert('Fiyat Listesine Eklendi', 'Hizmet ve ücreti dükkan kataloğunuzda yayına alındı.');
  };

  const pickPortfolioImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('İzin Gerekli', 'Yaptığınız işlerin fotoğrafını yüklemek için galeri izni verin.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.4,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.base64) {
      setWorkPhoto(`data:image/jpeg;base64,${res.assets[0].base64}`);
    }
  };

  const handleAddPortfolioWork = async () => {
    if (!workTitle.trim() || !workPhoto || !uid) {
      Alert.alert('Eksik Bilgi', 'Lütfen yaptığınız işin fotoğrafını seçin ve kısa bir başlık yazın.');
      return;
    }
    setUploadingWork(true);
    try {
      await updateDoc(doc(db, 'users', uid), {
        portfolio: arrayUnion({
          id: Date.now().toString(),
          title: workTitle.trim(),
          imageUrl: workPhoto,
          date: new Date().toLocaleDateString('tr-TR'),
        }),
      });
      setWorkTitle('');
      setWorkPhoto(null);
      Alert.alert('Portföye Eklendi!', 'Fotoğraf dükkan vitrininizde müşterilere gösterilmeye başlandı.');
    } catch {
      Alert.alert('Hata', 'Fotoğraf yüklenirken sorun oluştu.');
    } finally {
      setUploadingWork(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !replyModalItem) return;
    try {
      await updateDoc(doc(db, 'shop_interactions', replyModalItem.id), {
        masterReply: replyText.trim(),
        status: 'replied',
      });
      setReplyModalItem(null);
      setReplyText('');
      Alert.alert('Yanıt İletildi', 'Mesajınız doğrudan müşterinin ekranına düştü.');
    } catch {
      Alert.alert('Hata', 'Yanıt gönderilemedi.');
    }
  };

  const handleApproveAppointment = async (item: any) => {
    await updateDoc(doc(db, 'shop_interactions', item.id), {
      status: 'confirmed',
      masterReply: `${item.appointmentDate} tarihli randevunuz onaylandı. Belirtilen günde adresinizde olacağım.`,
    });
    Alert.alert('Randevu Onaylandı', 'Müşteriye randevu onayı bildirildi.');
  };

  const viewsCount = shopData?.views || 0;
  const callsCount = shopData?.calls || 0;
  const messagesCount = shopData?.messages || 0;
  const appointmentsCount = shopData?.appointments || 0;
  const portfolioList: any[] = shopData?.portfolio || [];
  const catalogList: any[] = shopData?.serviceCatalog || [];

  return (
    <LinearGradient colors={['#060913', '#0B1120', '#111827']} style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <LinearGradient
            colors={['rgba(56,189,248,0.18)', 'rgba(30,41,59,0.95)']}
            style={styles.headerCard}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.badge}>✦ ESNAF DÜKKAN PANELİ</Text>
              <Text style={styles.shopTitle}>{shopName || 'Dükkanım'}</Text>
              <Text style={styles.shopSub}>
                {shopData?.profession} • {neighborhood}, {shopData?.district}/{shopData?.city}
              </Text>
            </View>

            <View style={styles.switchBox}>
              <Switch
                value={isAvailable}
                onValueChange={handleToggleShopOpen}
                trackColor={{ false: '#334155', true: '#10B981' }}
                thumbColor="#FFF"
              />
              <Text style={[styles.switchLabel, { color: isAvailable ? '#34D399' : '#F87171' }]}>
                {isAvailable ? 'DÜKKAN AÇIK' : 'KAPALI'}
              </Text>
            </View>
          </LinearGradient>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            <View style={styles.tabBar}>
              {[
                { key: 'stats', label: 'İstatistikler' },
                { key: 'messages', label: `Mesaj & Randevu (${interactions.length})` },
                { key: 'catalog', label: `Fiyat Listem (${catalogList.length})` },
                { key: 'portfolio', label: `Yaptığım İşler (${portfolioList.length})` },
                { key: 'settings', label: 'Dükkan Ayarları' },
              ].map((t) => (
                <TouchableOpacity
                  key={t.key}
                  style={[styles.tabBtn, activeTab === t.key && styles.tabBtnActive]}
                  onPress={() => setActiveTab(t.key as any)}
                >
                  <Text style={[styles.tabText, activeTab === t.key && styles.tabTextActive]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {activeTab === 'stats' && (
            <>
              <Text style={styles.sectionTitle}>Canlı Dükkan Performansı</Text>
              <View style={styles.statsGrid}>
                <TouchableOpacity
                  style={styles.statCard}
                  onPress={() => Alert.alert('Dükkan Tıklanma', `Müşteriler dükkanınızı toplam ${viewsCount} kez inceledi.`)}
                >
                  <View style={[styles.statIcon, { backgroundColor: 'rgba(56,189,248,0.16)' }]}>
                    <Ionicons name="eye" size={22} color="#38BDF8" />
                  </View>
                  <Text style={styles.statNumber}>{viewsCount}</Text>
                  <Text style={styles.statLabel}>Dükkan Tıklanma</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.statCard}
                  onPress={() => Alert.alert('Telefonla Aranma', `Dükkanınızdaki "Hemen Ara" butonuna ${callsCount} kez basıldı.`)}
                >
                  <View style={[styles.statIcon, { backgroundColor: 'rgba(16,185,129,0.16)' }]}>
                    <Ionicons name="call" size={22} color="#34D399" />
                  </View>
                  <Text style={styles.statNumber}>{callsCount}</Text>
                  <Text style={styles.statLabel}>Telefonla Aranma</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.statCard} onPress={() => setActiveTab('messages')}>
                  <View style={[styles.statIcon, { backgroundColor: 'rgba(249,115,22,0.16)' }]}>
                    <Ionicons name="chatbubbles" size={22} color="#F97316" />
                  </View>
                  <Text style={styles.statNumber}>{messagesCount}</Text>
                  <Text style={styles.statLabel}>Gelen Mesaj →</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.statCard} onPress={() => setActiveTab('messages')}>
                  <View style={[styles.statIcon, { backgroundColor: 'rgba(168,85,247,0.16)' }]}>
                    <Ionicons name="calendar" size={22} color="#C084FC" />
                  </View>
                  <Text style={styles.statNumber}>{appointmentsCount}</Text>
                  <Text style={styles.statLabel}>Alınan Randevu →</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.trustQuoteCard}>
                <Ionicons name="shield-checkmark" size={24} color="#38BDF8" />
                <Text style={styles.trustQuoteText}>
                  "Güven en büyük sermayedir." Fiyat listenizi ve yaptığınız işlerin fotoğraflarını güncel tutarak müşteri dönüşlerini artırabilirsiniz.
                </Text>
              </View>
            </>
          )}

          {activeTab === 'messages' && (
            <>
              {interactions.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="mail-open-outline" size={44} color="#64748B" />
                  <Text style={styles.emptyTitle}>Henüz mesaj veya randevu yok</Text>
                </View>
              ) : (
                interactions.map((item) => (
                  <View key={item.id} style={styles.msgCard}>
                    <View style={styles.msgTop}>
                      <View
                        style={[
                          styles.typeBadge,
                          {
                            backgroundColor:
                              item.type === 'appointment'
                                ? 'rgba(168,85,247,0.2)'
                                : 'rgba(249,115,22,0.2)',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.typeText,
                            { color: item.type === 'appointment' ? '#C084FC' : '#FB923C' },
                          ]}
                        >
                          {item.type === 'appointment'
                            ? `RANDEVU: ${item.appointmentDate}`
                            : 'DOĞRUDAN MESAJ'}
                        </Text>
                      </View>
                      {item.status === 'confirmed' && (
                        <View style={styles.confirmedTag}>
                          <Text style={styles.confirmedTagText}>ONAYLANDI</Text>
                        </View>
                      )}
                    </View>

                    <Text style={styles.customerTitle}>Müşteri: {item.customerName}</Text>
                    <Text style={styles.msgBody}>{item.message}</Text>

                    {item.imageUrl && (
                      <Image source={{ uri: item.imageUrl }} style={styles.attachedPhoto} />
                    )}

                    {item.masterReply && (
                      <View style={styles.replyPreviewBox}>
                        <Text style={styles.replyPreviewLabel}>Sizin Yanıtınız:</Text>
                        <Text style={styles.replyPreviewText}>{item.masterReply}</Text>
                      </View>
                    )}

                    <View style={styles.actionButtonsRow}>
                      {item.customerPhone && (
                        <TouchableOpacity
                          style={styles.miniCallBtn}
                          onPress={() => Linking.openURL(`tel:${item.customerPhone}`)}
                        >
                          <Ionicons name="call" size={14} color="#FFF" />
                          <Text style={styles.miniBtnText}>Ara</Text>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        style={styles.miniReplyBtn}
                        onPress={() => {
                          setReplyModalItem(item);
                          setReplyText(item.masterReply || '');
                        }}
                      >
                        <Ionicons name="chatbubble-outline" size={14} color="#090D16" />
                        <Text style={[styles.miniBtnText, { color: '#090D16' }]}>Yanıt Yaz</Text>
                      </TouchableOpacity>

                      {item.type === 'appointment' && item.status !== 'confirmed' && (
                        <TouchableOpacity
                          style={styles.miniConfirmBtn}
                          onPress={() => handleApproveAppointment(item)}
                        >
                          <Ionicons name="checkmark-circle" size={14} color="#FFF" />
                          <Text style={styles.miniBtnText}>Onayla</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))
              )}
            </>
          )}

          {/* HİZMET & FİYAT KATALOĞU YÖNETİMİ */}
          {activeTab === 'catalog' && (
            <>
              <View style={styles.settingsCard}>
                <Text style={styles.sectionTitle}>Dükkan Fiyat Kataloğuna Hizmet Ekle</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Hizmet Adı (Örn: Sigorta Panosu Değişimi)"
                  placeholderTextColor="#64748B"
                  value={srvName}
                  onChangeText={setSrvName}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Ortalama Ücret (Örn: 850₺)"
                  placeholderTextColor="#64748B"
                  value={srvPrice}
                  onChangeText={setSrvPrice}
                />
                <TouchableOpacity style={styles.saveBtn} onPress={handleAddServicePrice}>
                  <Text style={styles.saveBtnText}>Fiyat Listesine Ekle</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Aktif Hizmet & Fiyatlarınız</Text>
              {catalogList.map((srv: any) => (
                <View key={srv.id} style={styles.catalogCardRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>{srv.name}</Text>
                    <Text style={{ color: '#34D399', fontWeight: '800', fontSize: 13, marginTop: 2 }}>
                      {srv.price}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      uid && updateDoc(doc(db, 'users', uid), { serviceCatalog: arrayRemove(srv) })
                    }
                  >
                    <Ionicons name="trash-outline" size={20} color="#F87171" />
                  </TouchableOpacity>
                </View>
              ))}
            </>
          )}

          {/* PORTFÖY GALERİSİ */}
          {activeTab === 'portfolio' && (
            <>
              <View style={styles.settingsCard}>
                <Text style={styles.sectionTitle}>Dükkan Vitrinine İş Fotoğrafı Ekle</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Yapılan iş başlığı (Örn: Kombi Bakımı & Tesisat)"
                  placeholderTextColor="#64748B"
                  value={workTitle}
                  onChangeText={setWorkTitle}
                />

                <TouchableOpacity style={styles.photoPickerBtn} onPress={pickPortfolioImage}>
                  <Ionicons name="camera" size={20} color="#38BDF8" />
                  <Text style={styles.photoPickerText}>
                    {workPhoto ? 'Fotoğraf Seçildi (Değiştir)' : 'Galeriden İş Fotoğrafı Seç'}
                  </Text>
                </TouchableOpacity>

                {workPhoto && <Image source={{ uri: workPhoto }} style={styles.previewImg} />}

                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={handleAddPortfolioWork}
                  disabled={uploadingWork}
                >
                  <Text style={styles.saveBtnText}>
                    {uploadingWork ? 'Yükleniyor...' : 'Portföyüme Ekle & Yayınla'}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.sectionTitle, { marginTop: 16 }]}>
                Müşterilerin Gördüğü Portföyünüz ({portfolioList.length})
              </Text>
              {portfolioList.map((work: any) => (
                <View key={work.id} style={styles.portfolioItemCard}>
                  <Image source={{ uri: work.imageUrl }} style={styles.portfolioImg} />
                  <View style={{ padding: 12 }}>
                    <Text style={styles.portfolioItemTitle}>{work.title}</Text>
                    <Text style={styles.portfolioItemDate}>Yayınlanma: {work.date}</Text>
                  </View>
                </View>
              ))}
            </>
          )}

          {activeTab === 'settings' && (
            <View style={styles.settingsCard}>
              <Text style={styles.label}>Dükkan / İşletme Adı</Text>
              <TextInput style={styles.input} value={shopName} onChangeText={setShopName} />

              <Text style={styles.label}>Bulunduğunuz Mahalle</Text>
              <TextInput style={styles.input} value={neighborhood} onChangeText={setNeighborhood} />

              <Text style={styles.label}>Dükkan Tanıtım & Hizmet Açıklaması</Text>
              <TextInput
                style={[styles.input, { height: 90, textAlignVertical: 'top', paddingTop: 12 }]}
                value={bio}
                onChangeText={setBio}
                multiline
              />

              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveShopSettings} disabled={saving}>
                <Text style={styles.saveBtnText}>
                  {saving ? 'Kaydediliyor...' : 'Dükkan Vitrinini Güncelle'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        <Modal visible={replyModalItem !== null} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {replyModalItem?.customerName} Adlı Müşteriye Yanıt Ver
                </Text>
                <TouchableOpacity onPress={() => setReplyModalItem(null)}>
                  <Ionicons name="close" size={24} color="#FFF" />
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.replyInput}
                placeholder="Yanıtınızı yazın..."
                placeholderTextColor="#64748B"
                multiline
                value={replyText}
                onChangeText={setReplyText}
              />
              <TouchableOpacity style={styles.saveBtn} onPress={handleSendReply}>
                <Text style={styles.saveBtnText}>Yanıtı Müşteriye Gönder</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 18, paddingBottom: 34 },
  headerCard: {
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    marginTop: 4,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.35)',
  },
  badge: { color: '#38BDF8', fontSize: 10, fontWeight: '800', letterSpacing: 0.7, marginBottom: 4 },
  shopTitle: { color: '#FFF', fontSize: 19, fontWeight: '900' },
  shopSub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  switchBox: { alignItems: 'center', backgroundColor: '#090D16', padding: 8, borderRadius: 14, borderWidth: 1, borderColor: '#1E293B' },
  switchLabel: { fontSize: 9, fontWeight: '800', marginTop: 2 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#131C31',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 4,
  },
  tabBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#F97316' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#94A3B8' },
  tabTextActive: { color: '#FFF', fontWeight: '800' },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#FFF', marginBottom: 12 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 12 },
  statCard: {
    width: '48.2%',
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 12,
  },
  statIcon: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  statNumber: { fontSize: 24, fontWeight: '900', color: '#FFF' },
  statLabel: { fontSize: 12, fontWeight: '700', color: '#94A3B8', marginTop: 2 },
  trustQuoteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(56,189,248,0.12)',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.3)',
    gap: 10,
  },
  trustQuoteText: { flex: 1, fontSize: 12, color: '#E0F2FE', lineHeight: 18 },
  emptyBox: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#FFF', marginTop: 10 },
  msgCard: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  msgTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  typeText: { fontSize: 10, fontWeight: '800' },
  confirmedTag: { backgroundColor: 'rgba(16,185,129,0.2)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  confirmedTagText: { fontSize: 10, fontWeight: '800', color: '#34D399' },
  customerTitle: { fontSize: 15, fontWeight: '800', color: '#FFF', marginBottom: 4 },
  msgBody: { fontSize: 13, color: '#CBD5E1', lineHeight: 19, marginBottom: 8 },
  attachedPhoto: { width: '100%', height: 170, borderRadius: 12, marginBottom: 10 },
  replyPreviewBox: {
    backgroundColor: '#090D16',
    padding: 10,
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#38BDF8',
    marginBottom: 10,
  },
  replyPreviewLabel: { fontSize: 11, fontWeight: '700', color: '#38BDF8' },
  replyPreviewText: { fontSize: 12, color: '#FFF', marginTop: 2 },
  actionButtonsRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  miniCallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 5,
  },
  miniReplyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#38BDF8',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 5,
  },
  miniConfirmBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F97316',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 5,
  },
  miniBtnText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  settingsCard: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  label: { fontSize: 13, fontWeight: '700', color: '#CBD5E1', marginBottom: 6, marginTop: 6 },
  input: {
    backgroundColor: '#090D16',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: '#FFF',
    marginBottom: 10,
  },
  catalogCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131C31',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 8,
  },
  photoPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(56,189,248,0.12)',
    borderWidth: 1,
    borderColor: '#38BDF8',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
    marginBottom: 10,
  },
  photoPickerText: { fontSize: 13, fontWeight: '700', color: '#38BDF8' },
  previewImg: { width: '100%', height: 160, borderRadius: 12, marginBottom: 10 },
  saveBtn: {
    backgroundColor: '#F97316',
    height: 50,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  saveBtnText: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  portfolioItemCard: {
    backgroundColor: '#131C31',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 12,
  },
  portfolioImg: { width: '100%', height: 180 },
  portfolioItemTitle: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  portfolioItemDate: { fontSize: 11, color: '#94A3B8', marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(6,9,19,0.82)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#131C31', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#1E293B' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#FFF', flex: 1 },
  replyInput: {
    backgroundColor: '#090D16',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 14,
    height: 100,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#FFF',
    marginBottom: 12,
  },
});