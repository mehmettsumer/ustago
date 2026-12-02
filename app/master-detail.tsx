import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../constants/firebase';
import { Categories } from '../constants/Theme';

const WEEK_DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const MONTHS_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

export default function MasterDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const initialShop = params.masterData ? JSON.parse(params.masterData as string) : null;
  const [shop, setShop] = useState<any>(initialShop);
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [isFavorite, setIsFavorite] = useState(false);

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDateStr, setSelectedDateStr] = useState<string>('');

  const [actionModal, setActionModal] = useState<'message' | 'appointment' | null>(null);
  const [messageText, setMessageText] = useState('');
  const [attachedPhoto, setAttachedPhoto] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Yıldız & Yorum Modalı
  const [reviewModal, setReviewModal] = useState(false);
  const [starCount, setStarCount] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (initialShop?.isLive && initialShop?.id) {
      getDoc(doc(db, 'users', initialShop.id)).then((snap) => {
        if (snap.exists()) {
          setShop((prev: any) => ({ ...prev, ...snap.data() }));
        }
      });
    }
    const uid = auth.currentUser?.uid;
    if (uid) {
      getDoc(doc(db, 'users', uid)).then((snap) => {
        if (snap.exists()) {
          if (snap.data().phone) setCustomerPhone(snap.data().phone);
          const favs: any[] = snap.data().favorites || [];
          if (favs.some((f) => f.id === initialShop?.id)) {
            setIsFavorite(true);
          }
        }
      });
    }
  }, []);

  if (!shop) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={{ padding: 20, color: '#FFF' }}>Dükkan bilgisi bulunamadı.</Text>
      </SafeAreaView>
    );
  }

  const matchedCat = Categories.find((c) => c.name === shop.profession) || Categories[0];

  // Hizmet & Fiyat Kataloğu
  const serviceCatalog: { id: string; name: string; price: string }[] =
    shop.serviceCatalog && shop.serviceCatalog.length > 0
      ? shop.serviceCatalog
      : matchedCat.subServices.map((srv, i) => ({
          id: `def_${i}`,
          name: srv,
          price: `${(i + 1) * 350}₺`,
        }));

  // Favori Ekle / Çıkar
  const handleToggleFavorite = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const favObj = {
      id: shop.id,
      shopName: shop.shopName,
      fullName: shop.fullName,
      profession: shop.profession,
      district: shop.district,
      city: shop.city,
      rating: shop.rating,
    };

    try {
      if (isFavorite) {
        setIsFavorite(false);
        await updateDoc(doc(db, 'users', uid), { favorites: arrayRemove(favObj) });
      } else {
        setIsFavorite(true);
        await updateDoc(doc(db, 'users', uid), { favorites: arrayUnion(favObj) });
        Alert.alert('Favorilere Eklendi', `${shop.shopName} favori dükkanlarınıza kaydedildi.`);
      }
    } catch {
      Alert.alert('Bilgi', 'Favori listesi güncellendi.');
    }
  };

  // Gerçek Müşteri Yıldız & Yorum Kaydı
  const handleSubmitReview = async () => {
    if (!reviewComment.trim()) {
      Alert.alert('Yorum Eksik', 'Lütfen deneyiminizi kısaca yazın.');
      return;
    }
    const user = auth.currentUser;
    if (!user) return;

    setSubmittingReview(true);
    const newReview = {
      id: Date.now().toString(),
      customer: user.displayName || 'Doğrulanmış Müşteri',
      stars: starCount,
      comment: reviewComment.trim(),
      date: new Date().toLocaleDateString('tr-TR'),
    };

    try {
      const currentReviewsCount = Number(shop.reviews || 0);
      const currentRatingNum = parseFloat(shop.rating || '5.0');
      const newCount = currentReviewsCount + 1;
      const newAvg = ((currentRatingNum * currentReviewsCount + starCount) / newCount).toFixed(1);

      if (shop.isLive && shop.id) {
        await updateDoc(doc(db, 'users', shop.id), {
          reviews: newCount,
          rating: newAvg,
          reviewsList: arrayUnion(newReview),
        });
      }

      setShop((prev: any) => ({
        ...prev,
        reviews: newCount,
        rating: newAvg,
        reviewsList: [newReview, ...(prev.reviewsList || [])],
      }));

      setReviewModal(false);
      setReviewComment('');
      Alert.alert('Değerlendirme Yayınlandı', 'Yorumunuz ve puanınız dükkan vitrinine eklendi.');
    } catch {
      Alert.alert('Hata', 'Yorum kaydedilirken sorun oluştu.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);

  const busyDates: string[] = shop.busyDates || [];

  const formatDateKey = (year: number, month: number, day: number) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
  };

  const formatReadableDate = (dateKey: string) => {
    if (!dateKey) return '';
    const [y, m, d] = dateKey.split('-');
    return `${Number(d)} ${MONTHS_TR[Number(m) - 1]} ${y}`;
  };

  const isPastDay = (day: number) => {
    const checkDate = new Date(currentYear, currentMonth, day);
    const todayZero = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return checkDate < todayZero;
  };

  const pickCustomerPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('İzin Gerekli', 'Arıza fotoğrafı göndermek için galeri izni verin.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.4,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.base64) {
      setAttachedPhoto(`data:image/jpeg;base64,${res.assets[0].base64}`);
    }
  };

  const handleCallMaster = async () => {
    if (shop.isLive && shop.id) {
      try {
        await updateDoc(doc(db, 'users', shop.id), { calls: increment(1) });
      } catch {}
    }
    const cleanPhone = (shop.phone || '05320000000').replace(/\s+/g, '');
    Linking.openURL(`tel:${cleanPhone}`);
  };

  const handleSendDirectAction = async () => {
    if (!messageText.trim()) {
      Alert.alert('Eksik Bilgi', 'Lütfen ustaya iletilecek mesajınızı veya notunuzu yazın.');
      return;
    }

    const user = auth.currentUser;
    if (!user) return;

    setSending(true);
    try {
      await addDoc(collection(db, 'shop_interactions'), {
        type: actionModal,
        shopId: shop.id,
        shopName: shop.shopName,
        masterName: shop.fullName,
        masterPhone: shop.phone || '',
        profession: shop.profession,
        customerId: user.uid,
        customerName: user.displayName || 'Müşteri',
        customerPhone,
        appointmentDate: actionModal === 'appointment' ? formatReadableDate(selectedDateStr) : null,
        message: messageText.trim(),
        imageUrl: attachedPhoto || null,
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      if (shop.isLive && shop.id) {
        await updateDoc(doc(db, 'users', shop.id), {
          [actionModal === 'appointment' ? 'appointments' : 'messages']: increment(1),
        });
      }

      setActionModal(null);
      setMessageText('');
      setAttachedPhoto(null);
      Alert.alert(
        actionModal === 'appointment' ? 'Randevu İletildi!' : 'Mesajınız İletildi!',
        `${shop.shopName} dükkanına detaylarınızla birlikte ulaştırıldı.`
      );
    } catch {
      Alert.alert('Hata', 'İşlem sırasında bir sorun oluştu.');
    } finally {
      setSending(false);
    }
  };

  const portfolioItems: any[] = shop.portfolio || [];
  const allReviews = [
    ...(shop.reviewsList || []),
    ...(shop.pastWorks || []).map((w: any, idx: number) => ({
      id: `pw_${idx}`,
      customer: w.customer,
      stars: 5,
      comment: w.comment,
      date: w.date,
    })),
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          {shop.shopName}
        </Text>
        <TouchableOpacity style={styles.backBtn} onPress={handleToggleFavorite}>
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={22}
            color={isFavorite ? '#F87171' : '#FFF'}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={[styles.shopIconBig, { backgroundColor: matchedCat.color + '20' }]}>
              <Ionicons name={matchedCat.icon as any} size={32} color={matchedCat.color} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={styles.shopTitle}>{shop.shopName}</Text>
                <Ionicons name="checkmark-circle" size={18} color="#34D399" />
              </View>
              <Text style={styles.ownerSubtitle}>
                Usta: {shop.fullName} • {shop.profession}
              </Text>
              <Text style={styles.locationSubtitle}>
                <Ionicons name="location" size={13} color="#38BDF8" />{' '}
                {shop.neighborhood || shop.district}, {shop.district} / {shop.city}
              </Text>
            </View>
          </View>

          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <Text style={[styles.metricVal, { color: '#FBBF24' }]}>{shop.rating} ★</Text>
              <Text style={styles.metricLbl}>{shop.reviews} Yorum</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={[styles.metricVal, { color: shop.isAvailable !== false ? '#34D399' : '#F87171' }]}>
                {shop.isAvailable !== false ? 'Açık' : 'Meşgul'}
              </Text>
              <Text style={styles.metricLbl}>Dükkan Durumu</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={[styles.metricVal, { color: '#38BDF8' }]}>Onaylı</Text>
              <Text style={styles.metricLbl}>Güvenli Esnaf</Text>
            </View>
          </View>

          <Text style={styles.bio}>{shop.bio}</Text>

          <View style={styles.directButtonsRow}>
            <TouchableOpacity style={styles.callNowBtn} onPress={handleCallMaster}>
              <Ionicons name="call" size={18} color="#FFF" />
              <Text style={styles.callNowText}>Hemen Ara</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.msgNowBtn}
              onPress={() => {
                setAttachedPhoto(null);
                setMessageText('');
                setActionModal('message');
              }}
            >
              <Ionicons name="camera" size={18} color="#090D16" />
              <Text style={styles.msgNowText}>Fotoğraf & Mesaj At</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* USTANIN YAPTIĞI İŞLER (PORTFÖY GALERİSİ) */}
        {portfolioItems.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Ustanın Yaptığı İşler (Portföy Galerisi)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {portfolioItems.map((p: any) => (
                <View key={p.id} style={styles.portfolioCard}>
                  <Image source={{ uri: p.imageUrl }} style={styles.portfolioImage} />
                  <View style={{ padding: 10 }}>
                    <Text style={styles.portfolioTitle} numberOfLines={1}>
                      {p.title}
                    </Text>
                    <Text style={styles.portfolioDate}>{p.date}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* DÜKKAN HİZMET & FİYAT KATALOĞU */}
        <Text style={styles.sectionTitle}>Hizmet & Fiyat Kataloğu (Seç & Talep Et)</Text>
        <View style={styles.servicesBox}>
          {serviceCatalog.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.catalogRow}
              onPress={() => {
                setAttachedPhoto(null);
                setMessageText(`Merhaba, "${item.name}" (${item.price}) hizmeti için bilgi/randevu almak istiyorum.`);
                setActionModal('message');
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.serviceTagText}>{item.name}</Text>
                <Text style={styles.catalogSub}>Ortalama İşlem Ücreti</Text>
              </View>
              <View style={styles.pricePill}>
                <Text style={styles.pricePillText}>{item.price}</Text>
              </View>
              <Ionicons name="add-circle" size={22} color="#F97316" />
            </TouchableOpacity>
          ))}
        </View>

        {/* DÜKKAN MÜSAİTLİK TAKVİMİ */}
        <Text style={styles.sectionTitle}>Dükkan Müsaitlik Takvimi</Text>
        <View style={styles.calendarCard}>
          <View style={styles.calHeader}>
            <TouchableOpacity
              style={styles.calNavBtn}
              onPress={() => {
                if (currentMonth === 0) {
                  setCurrentMonth(11);
                  setCurrentYear(currentYear - 1);
                } else {
                  setCurrentMonth(currentMonth - 1);
                }
              }}
            >
              <Ionicons name="chevron-back" size={20} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.calMonthTitle}>
              {MONTHS_TR[currentMonth]} {currentYear}
            </Text>
            <TouchableOpacity
              style={styles.calNavBtn}
              onPress={() => {
                if (currentMonth === 11) {
                  setCurrentMonth(0);
                  setCurrentYear(currentYear + 1);
                } else {
                  setCurrentMonth(currentMonth + 1);
                }
              }}
            >
              <Ionicons name="chevron-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
              <Text style={styles.legendText}>Müsait</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
              <Text style={styles.legendText}>Dolu</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#F97316' }]} />
              <Text style={styles.legendText}>Seçili Gün</Text>
            </View>
          </View>

          <View style={styles.weekHeaderRow}>
            {WEEK_DAYS.map((wd) => (
              <Text key={wd} style={styles.weekDayLabel}>
                {wd}
              </Text>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {calendarCells.map((day, index) => {
              if (day === null) return <View key={`e-${index}`} style={styles.dayCellEmpty} />;
              const dateKey = formatDateKey(currentYear, currentMonth, day);
              const past = isPastDay(day);
              const busy = busyDates.includes(dateKey);
              const disabled = past || busy;
              const isSelected = selectedDateStr === dateKey;

              return (
                <View key={dateKey} style={styles.dayCellWrapper}>
                  <TouchableOpacity
                    disabled={disabled}
                    onPress={() => setSelectedDateStr(dateKey)}
                    style={[
                      styles.dayCell,
                      !disabled && styles.dayCellAvailable,
                      busy && styles.dayCellBusy,
                      past && styles.dayCellPast,
                      isSelected && styles.dayCellSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayCellText,
                        !disabled && { color: '#34D399' },
                        busy && { color: '#F87171', textDecorationLine: 'line-through' },
                        past && { color: '#475569' },
                        isSelected && { color: '#FFF', fontWeight: '900' },
                      ]}
                    >
                      {day}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>

          <TouchableOpacity
            style={styles.bookBtn}
            onPress={() => {
              if (!selectedDateStr) {
                Alert.alert('Gün Seçin', 'Randevu oluşturmak için önce takvimden müsait bir gün seçin.');
                return;
              }
              setAttachedPhoto(null);
              setMessageText('');
              setActionModal('appointment');
            }}
          >
            <Ionicons name="calendar" size={18} color="#FFF" />
            <Text style={styles.bookBtnText}>
              {selectedDateStr
                ? `${formatReadableDate(selectedDateStr)} İçin Randevu Oluştur`
                : 'Takvimden Gün Seçip Randevu Al'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* MÜŞTERİ DEĞERLENDİRMELERİ & YILDIZ VERME */}
        <View style={styles.reviewHeaderRow}>
          <Text style={styles.sectionTitle}>Müşteri Yorumları ({allReviews.length})</Text>
          <TouchableOpacity style={styles.addReviewBtn} onPress={() => setReviewModal(true)}>
            <Ionicons name="star" size={14} color="#090D16" />
            <Text style={styles.addReviewText}>Yorum Yaz</Text>
          </TouchableOpacity>
        </View>

        {allReviews.map((rev: any) => (
          <View key={rev.id} style={styles.reviewCard}>
            <View style={styles.reviewTop}>
              <Text style={styles.reviewAuthor}>{rev.customer}</Text>
              <Text style={styles.reviewStars}>{'★'.repeat(rev.stars || 5)}</Text>
            </View>
            <Text style={styles.reviewComment}>"{rev.comment}"</Text>
            <Text style={styles.reviewDate}>{rev.date}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Fotoğraflı Mesaj / Randevu Modalı */}
      <Modal visible={actionModal !== null} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {actionModal === 'appointment'
                  ? `${formatReadableDate(selectedDateStr)} Randevusu`
                  : `${shop.shopName} - Mesaj & Fotoğraf`}
              </Text>
              <TouchableOpacity onPress={() => setActionModal(null)}>
                <Ionicons name="close" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.msgInput}
              placeholder="Sorunu, yapılacak işi ve mahalle/adres bilginizi yazın..."
              placeholderTextColor="#64748B"
              multiline
              value={messageText}
              onChangeText={setMessageText}
            />

            <TouchableOpacity style={styles.attachBtn} onPress={pickCustomerPhoto}>
              <Ionicons name="image-outline" size={18} color="#38BDF8" />
              <Text style={styles.attachBtnText}>
                {attachedPhoto ? 'Arıza Fotoğrafı Eklendi (Değiştir)' : 'Arıza / İş Fotoğrafı Ekle (İsteğe Bağlı)'}
              </Text>
            </TouchableOpacity>

            {attachedPhoto && <Image source={{ uri: attachedPhoto }} style={styles.previewAttachImg} />}

            <TouchableOpacity style={styles.submitBtn} onPress={handleSendDirectAction} disabled={sending}>
              {sending ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitBtnText}>Doğrudan Ustaya İlet</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Yıldız & Yorum Ekleme Modalı */}
      <Modal visible={reviewModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Dükkanı Değerlendir</Text>
              <TouchableOpacity onPress={() => setReviewModal(false)}>
                <Ionicons name="close" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.starsSelectorRow}>
              {[1, 2, 3, 4, 5].map((num) => (
                <TouchableOpacity key={num} onPress={() => setStarCount(num)}>
                  <Ionicons
                    name={num <= starCount ? 'star' : 'star-outline'}
                    size={36}
                    color="#FBBF24"
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.msgInput}
              placeholder="Ustanın işçiliği, zamanlaması ve iletişimi nasıldı?"
              placeholderTextColor="#64748B"
              multiline
              value={reviewComment}
              onChangeText={setReviewComment}
            />

            <TouchableOpacity style={styles.submitBtn} onPress={handleSubmitReview} disabled={submittingReview}>
              {submittingReview ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitBtnText}>Değerlendirmeyi Yayınla</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1120' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#090D16',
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
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  topBarTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '800', color: '#FFF', marginHorizontal: 8 },
  scroll: { padding: 16, paddingBottom: 40 },
  heroCard: {
    backgroundColor: '#131C31',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  shopIconBig: { width: 64, height: 64, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  shopTitle: { fontSize: 18, fontWeight: '800', color: '#FFF', flexShrink: 1 },
  ownerSubtitle: { fontSize: 13, color: '#94A3B8', marginTop: 2 },
  locationSubtitle: { fontSize: 12, color: '#38BDF8', fontWeight: '600', marginTop: 4 },
  metricsRow: {
    flexDirection: 'row',
    backgroundColor: '#090D16',
    borderRadius: 14,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  metricItem: { flex: 1, alignItems: 'center' },
  metricVal: { fontSize: 15, fontWeight: '800', color: '#FFF' },
  metricLbl: { fontSize: 11, color: '#94A3B8', marginTop: 2 },
  metricDivider: { width: 1, backgroundColor: '#1E293B' },
  bio: { fontSize: 13, color: '#CBD5E1', lineHeight: 19, marginBottom: 14 },
  directButtonsRow: { flexDirection: 'row', gap: 10 },
  callNowBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    height: 48,
    borderRadius: 14,
    gap: 6,
  },
  callNowText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  msgNowBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#38BDF8',
    height: 48,
    borderRadius: 14,
    gap: 6,
  },
  msgNowText: { color: '#090D16', fontSize: 13, fontWeight: '900' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#FFF', marginBottom: 10 },
  portfolioCard: {
    width: 210,
    backgroundColor: '#131C31',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginRight: 12,
  },
  portfolioImage: { width: '100%', height: 130 },
  portfolioTitle: { fontSize: 13, fontWeight: '700', color: '#FFF' },
  portfolioDate: { fontSize: 11, color: '#94A3B8', marginTop: 2 },
  servicesBox: {
    backgroundColor: '#131C31',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 8,
    marginBottom: 16,
  },
  catalogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#090D16',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 10,
  },
  serviceTagText: { fontSize: 13, fontWeight: '700', color: '#FFF' },
  catalogSub: { fontSize: 11, color: '#64748B', marginTop: 2 },
  pricePill: {
    backgroundColor: 'rgba(16,185,129,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  pricePillText: { color: '#34D399', fontSize: 12, fontWeight: '800' },
  calendarCard: {
    backgroundColor: '#131C31',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.25)',
    marginBottom: 18,
  },
  calHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  calNavBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#090D16', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#1E293B' },
  calMonthTitle: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  legendRow: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginBottom: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: '#94A3B8', fontWeight: '600' },
  weekHeaderRow: { flexDirection: 'row', marginBottom: 8 },
  weekDayLabel: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '700', color: '#94A3B8' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14 },
  dayCellEmpty: { width: '14.28%', height: 42 },
  dayCellWrapper: { width: '14.28%', padding: 2 },
  dayCell: { height: 38, justifyContent: 'center', alignItems: 'center', borderRadius: 10 },
  dayCellAvailable: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
  },
  dayCellBusy: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  dayCellPast: { backgroundColor: 'transparent' },
  dayCellSelected: { backgroundColor: '#F97316', borderColor: '#FB923C' },
  dayCellText: { fontSize: 13, fontWeight: '700', color: '#FFF' },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F97316',
    height: 48,
    borderRadius: 14,
    gap: 8,
  },
  bookBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  reviewHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  addReviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBBF24',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 5,
  },
  addReviewText: { color: '#090D16', fontSize: 12, fontWeight: '900' },
  reviewCard: {
    backgroundColor: '#131C31',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  reviewAuthor: { fontSize: 13, fontWeight: '800', color: '#FFF' },
  reviewStars: { fontSize: 13, color: '#FBBF24', fontWeight: '800' },
  reviewComment: { fontSize: 13, color: '#CBD5E1', fontStyle: 'italic', marginBottom: 4 },
  reviewDate: { fontSize: 11, color: '#64748B' },
  starsSelectorRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginVertical: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(6,9,19,0.82)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#131C31', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#1E293B' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#FFF', flex: 1 },
  msgInput: {
    backgroundColor: '#090D16',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 14,
    height: 95,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#FFF',
    marginBottom: 10,
  },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(56,189,248,0.12)',
    borderWidth: 1,
    borderColor: '#38BDF8',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 11,
    gap: 8,
    marginBottom: 10,
  },
  attachBtnText: { fontSize: 12, fontWeight: '700', color: '#38BDF8' },
  previewAttachImg: { width: '100%', height: 140, borderRadius: 12, marginBottom: 12 },
  submitBtn: { backgroundColor: '#F97316', height: 50, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  submitBtnText: { color: '#FFF', fontSize: 14, fontWeight: '800' },
});