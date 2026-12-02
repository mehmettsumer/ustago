import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  collection,
  doc,
  getDoc,
  increment,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db } from '../../constants/firebase';
import { Categories } from '../../constants/Theme';
import { TURKEY_CITIES } from '../../constants/TurkeyLocations';

const DEMO_SHOPS = [
  {
    id: 'shop_1',
    shopName: 'Yılmaz Elektrik & Otomasyon',
    fullName: 'Ahmet Yılmaz',
    profession: 'Elektrikçi',
    city: 'Ankara',
    district: 'Çankaya',
    neighborhood: 'İlkbahar Mah.',
    distanceKm: 0.7,
    rating: '4.9',
    reviews: 142,
    isAvailable: true,
    isUrgentReady: true,
    phone: '0532 000 00 01',
    bio: '7/24 acil elektrik arıza, sigorta panosu, avize montajı ve akıllı ev sistemleri.',
    views: 348,
    calls: 92,
    messages: 64,
    isLive: false,
    busyDates: [],
    pastWorks: [
      { title: '3+1 Daire Komple Sigorta Panosu Yenileme', customer: 'Selin K.', date: '3 gün önce', price: '1.450₺', comment: 'Tertemiz işçilik, 1 saatte sorunu çözdü.' },
    ],
  },
  {
    id: 'shop_2',
    shopName: 'Kaya Sıhhi Tesisat & Kaçak Tespit',
    fullName: 'Mustafa Kaya',
    profession: 'Su Tesisatı',
    city: 'Ankara',
    district: 'Çankaya',
    neighborhood: 'Yıldız Mah.',
    distanceKm: 1.3,
    rating: '4.9',
    reviews: 118,
    isAvailable: true,
    isUrgentReady: true,
    phone: '0532 000 00 02',
    bio: 'Termal kamera ile kırmadan su kaçağı tespiti, robotla tıkanıklık açma ve batarya tamiri.',
    views: 412,
    calls: 115,
    messages: 78,
    isLive: false,
    busyDates: [],
    pastWorks: [
      { title: 'Banyo Alt Kata Su Sızıntısı Termal Tespit', customer: 'Mert A.', date: '2 gün önce', price: '1.200₺', comment: 'Fayans kırmadan tek noktadan buldu.' },
    ],
  },
  {
    id: 'shop_3',
    shopName: 'Demir Kombi & Klima Teknik Servis',
    fullName: 'Serkan Demir',
    profession: 'Kombi & Klima',
    city: 'Ankara',
    district: 'Çankaya',
    neighborhood: 'Bahçelievler Mah.',
    distanceKm: 2.1,
    rating: '5.0',
    reviews: 215,
    isAvailable: true,
    isUrgentReady: false,
    phone: '0532 000 00 03',
    bio: 'Yetkili servis sertifikalı kombi bakımı, anakart onarımı ve makineli ilaçlı petek temizliği.',
    views: 520,
    calls: 160,
    messages: 95,
    isLive: false,
    busyDates: [],
    pastWorks: [
      { title: 'Vaillant Kombi Bakım & 7 Petek Temizliği', customer: 'Hakan Y.', date: 'Dün', price: '1.100₺', comment: 'Peteklerin altı hiç ısınmıyordu, şimdi hamam gibi.' },
    ],
  },
  {
    id: 'shop_4',
    shopName: 'Öztürk 7/24 Anahtarcı & Çilingir',
    fullName: 'Hakan Öztürk',
    profession: 'Çilingir',
    city: 'Ankara',
    district: 'Çankaya',
    neighborhood: 'Kızılay Mah.',
    distanceKm: 0.4,
    rating: '4.9',
    reviews: 190,
    isAvailable: true,
    isUrgentReady: true,
    phone: '0532 000 00 04',
    bio: '15 dakikada kapınızda. Kapıya zarar vermeden çelik kapı açma, kilit ve göbek değişimi.',
    views: 610,
    calls: 240,
    messages: 51,
    isLive: false,
    busyDates: [],
    pastWorks: [
      { title: 'Çelik Kapı Kilit Göbeği Montajı', customer: 'Caner S.', date: '4 gün önce', price: '500₺', comment: '12 dakikada geldi, kapıya zarar vermedi.' },
    ],
  },
];

const RECOMMENDED_JOBS = [
  { id: 'r1', title: 'Kombi Yıllık Bakım & Petek Temizliği', cat: 'Kombi & Klima', price: '850₺ - 1.200₺', tag: 'En Çok Tercih Edilen', color: '#F87171', icon: 'thermometer' },
  { id: 'r2', title: 'Kameralı Su Kaçağı Tespiti', cat: 'Su Tesisatı', price: '750₺ - 1.500₺', tag: 'Kırmadan Tespit', color: '#38BDF8', icon: 'water' },
  { id: 'r3', title: 'Avize, Priz & Sigorta Panosu', cat: 'Elektrikçi', price: '400₺ - 950₺', tag: 'Aynı Gün Servis', color: '#FBBF24', icon: 'flash' },
  { id: 'r4', title: '7/24 Acil Çelik Kapı & Kilit', cat: 'Çilingir', price: '350₺ - 800₺', tag: '15 Dk Kapında', color: '#34D399', icon: 'key' },
];

const DAILY_GIGS = [
  { id: 'g1', title: 'Detaylı 2+1 / 3+1 Ev Temizliği', duration: 'Tam Gün (8 Saat)', price: '1.800₺', cat: 'Ev & Ofis Temizliği', badge: 'Sigortalı Personel' },
  { id: 'g2', title: 'IKEA / Gardırop & TV Ünitesi Kurulumu', duration: '2 - 4 Saat', price: '650₺', cat: 'Mobilya & Marangoz', badge: 'Ekipmanlı Usta' },
  { id: 'g3', title: 'Parça Eşya & Koli Taşıma (Doblo / Panelvan)', duration: 'Sefer Başı', price: '1.100₺', cat: 'Nakliyat & Taşıma', badge: 'Hızlı Teslimat' },
  { id: 'g4', title: 'Bahçe Çim Biçme & Ağaç Budama', duration: 'Yarım Gün', price: '1.250₺', cat: 'Bahçe & Peyzaj', badge: 'Malzemeli' },
];

const WORKER_LISTINGS = [
  { id: 'w1', roleTitle: 'Elektrik Tesisat Ustası & Kalfa', shop: 'Yılmaz Elektrik & Otomasyon', district: 'Çankaya / Ankara', type: 'Tam Zamanlı / Proje Bazlı', wage: 'Günlük 2.200₺ + Yemek', phone: '05320000001' },
  { id: 'w2', roleTitle: 'İç Cephe Boya & Alçıpan Ekibi', shop: 'Anadolu Yapı Dekorasyon', district: 'Yenimahalle / Ankara', type: 'Gündelik / Yevmiye', wage: 'Günlük 2.500₺', phone: '05320000002' },
  { id: 'w3', roleTitle: 'Sıhhi Tesisat & Kombi Montaj Teknisyeni', shop: 'Kaya Teknik Tesisat', district: 'Keçiören / Ankara', type: 'Sürekli / Sigortalı', wage: 'Aylık 42.000₺ + Prim', phone: '05320000003' },
];

export default function HomeScreen() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<'vitrin' | 'dukkanlar' | 'gundelik' | 'isciler'>('vitrin');

  const [selectedCity, setSelectedCity] = useState('Ankara');
  const [selectedDistrict, setSelectedDistrict] = useState('Çankaya');
  const [neighborhoodFilter, setNeighborhoodFilter] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tümü');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [assistantPrompt, setAssistantPrompt] = useState('');
  const [supportModal, setSupportModal] = useState(false);
  const [supportInput, setSupportInput] = useState('');
  const [supportMessages, setSupportMessages] = useState<
    { id: string; sender: 'bot' | 'user'; text: string; actionCategory?: string }[]
  >([
    {
      id: '1',
      sender: 'bot',
      text: 'Merhaba! UstaGo 7/24 Canlı Destek hattına hoş geldiniz. Yaşadığınız arızayı, fiyat bilgisini veya merak ettiğiniz konuyu yazabilirsiniz.',
    },
  ]);

  const [liveShops, setLiveShops] = useState<any[]>([]);
  const [pickerType, setPickerType] = useState<'city' | 'district' | null>(null);
  const [locationSearch, setLocationSearch] = useState('');

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (uid) {
      getDoc(doc(db, 'users', uid)).then((snap) => {
        if (snap.exists()) {
          if (snap.data().city) setSelectedCity(snap.data().city);
          if (snap.data().district) setSelectedDistrict(snap.data().district);
        }
      });
    }

    const q = query(collection(db, 'users'), where('role', '==', 'master'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map((d, idx) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          shopName: data.shopName || `${data.fullName} ${data.profession || 'Hizmetleri'}`,
          neighborhood: data.neighborhood || `${data.district || 'Merkez'} Mah.`,
          distanceKm: Number((0.5 + idx * 0.4).toFixed(1)),
          rating: data.rating || '5.0',
          reviews: data.reviews || 14,
          isUrgentReady: true,
          isLive: true,
          bio:
            data.bio ||
            `${data.city || 'Türkiye'} / ${data.district || ''} bölgesinde profesyonel ${data.profession} hizmetleri.`,
          pastWorks: [
            {
              title: `${data.profession} Bakım, Onarım & Kurulum Hizmeti`,
              customer: 'Doğrulanmış Müşteri',
              date: 'Yeni Tamamlandı',
              price: '650₺',
              comment: 'Hızlı geri dönüş ve temiz işçilik, teşekkürler.',
            },
          ],
        };
      });
      setLiveShops(list);
    });

    return () => unsubscribe();
  }, []);

  const currentCityObj = TURKEY_CITIES.find((c) => c.name === selectedCity) || TURKEY_CITIES[5];
  const pickerData =
    pickerType === 'city'
      ? TURKEY_CITIES.map((c) => c.name).filter((n) =>
          n.toLocaleLowerCase('tr').includes(locationSearch.toLocaleLowerCase('tr'))
        )
      : currentCityObj.districts.filter((d) =>
          d.toLocaleLowerCase('tr').includes(locationSearch.toLocaleLowerCase('tr'))
        );

  const handleOpenShop = async (shop: any) => {
    if (shop.isLive && shop.id) {
      try {
        await updateDoc(doc(db, 'users', shop.id), {
          views: increment(1),
        });
      } catch {}
    }

    router.push({
      pathname: '/master-detail' as any,
      params: { masterData: JSON.stringify(shop) },
    });
  };

  const handleSmartSearchSubmit = (rawInput?: string) => {
    const text = (rawInput !== undefined ? rawInput : searchQuery).trim();

    if (!text) {
      Alert.alert(
        'Arama Bilgisi Gerekli',
        'Lütfen aramak istediğiniz hizmeti veya usta adını yazın (Örn: Tesisatçı, Kombi, Elektrik).'
      );
      return;
    }

    const hasLetter = /[a-zA-ZçğıöşüÇĞİÖŞÜ]{2,}/.test(text);
    const isGibberish = /(.)\1{3,}/.test(text) || /^[^aeıioöuüAEIİOÖUÜ]+$/.test(text);

    if (!hasLetter || isGibberish) {
      Alert.alert(
        'Geçersiz Arama İfadesi',
        `"${text}" anlamsız bir arama ifadesi gibi görünüyor. Lütfen geçerli bir hizmet adı yazın veya kategorilerden seçin.`
      );
      return;
    }

    const q = text.toLocaleLowerCase('tr');
    let matchedCat = 'Tümü';

    if (q.includes('su') || q.includes('musluk') || q.includes('tesisat') || q.includes('gider') || q.includes('tıkan')) {
      matchedCat = 'Su Tesisatı';
    } else if (q.includes('elektrik') || q.includes('priz') || q.includes('avize') || q.includes('sigorta')) {
      matchedCat = 'Elektrikçi';
    } else if (q.includes('kombi') || q.includes('klima') || q.includes('petek') || q.includes('ısın')) {
      matchedCat = 'Kombi & Klima';
    } else if (q.includes('kapı') || q.includes('kilit') || q.includes('anahtar') || q.includes('çilingir')) {
      matchedCat = 'Çilingir';
    } else if (q.includes('boya') || q.includes('badana') || q.includes('duvar')) {
      matchedCat = 'Boya & Badana';
    } else if (q.includes('mobilya') || q.includes('dolap') || q.includes('kurulum') || q.includes('marangoz')) {
      matchedCat = 'Mobilya & Marangoz';
    } else if (q.includes('nakliyat') || q.includes('taşın')) {
      matchedCat = 'Nakliyat & Taşıma';
    } else if (q.includes('temizlik') || q.includes('koltuk')) {
      matchedCat = 'Ev & Ofis Temizliği';
    }

    const allShops = [...liveShops, ...DEMO_SHOPS];
    const hasAnyMatch = allShops.some(
      (s) =>
        (!s.isLive || (s.approvalStatus !== 'pending' && s.approvalStatus !== 'rejected')) &&
        ((matchedCat !== 'Tümü' && s.profession === matchedCat) ||
          (s.shopName || '').toLocaleLowerCase('tr').includes(q) ||
          (s.fullName || '').toLocaleLowerCase('tr').includes(q) ||
          (s.profession || '').toLocaleLowerCase('tr').includes(q))
    );

    if (!hasAnyMatch) {
      Alert.alert(
        'Sonuç Bulunamadı',
        `"${text}" aramasıyla eşleşen onaylı bir usta dükkanı bulunamadı. Tüm Dükkanlar sekmesinden meslek dallarını inceleyebilirsiniz.`,
        [
          { text: 'Vazgeç', style: 'cancel' },
          {
            text: 'Tüm Dükkanları Gör',
            onPress: () => {
              setSearchQuery('');
              setSelectedCategory('Tümü');
              setActiveSection('dukkanlar');
            },
          },
        ]
      );
      return;
    }

    if (matchedCat !== 'Tümü') {
      setSelectedCategory(matchedCat);
      setSearchQuery('');
    }
    setUrgentOnly(false);
    setActiveSection('dukkanlar');
  };

  const handleSendSupportMessage = () => {
    if (!supportInput.trim()) return;
    const rawText = supportInput.trim();
    const q = rawText.toLocaleLowerCase('tr');

    setSupportMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), sender: 'user', text: rawText },
    ]);
    setSupportInput('');

    setTimeout(() => {
      let reply = '';
      let detectedCat: string | undefined = undefined;

      if (q.includes('su') || q.includes('musluk') || q.includes('tesisat') || q.includes('gider') || q.includes('tıkan')) {
        detectedCat = 'Su Tesisatı';
        reply = `Su tesisatı arızaları için ${selectedDistrict} bölgesindeki kameralı kaçak tespit ve sıhhi tesisat dükkanlarını sizin için hazırladım:`;
      } else if (q.includes('elektrik') || q.includes('priz') || q.includes('avize') || q.includes('sigorta')) {
        detectedCat = 'Elektrikçi';
        reply = `Elektrik arızası ve montaj işlemleri için ${selectedDistrict} bölgesindeki onaylı elektrikçi dükkanlarına hemen ulaşabilirsiniz:`;
      } else if (q.includes('kombi') || q.includes('klima') || q.includes('petek')) {
        detectedCat = 'Kombi & Klima';
        reply = `Kombi bakımı ve petek temizliği için ${selectedDistrict} bölgesindeki yetkili servis dükkanlarını aşağıdan inceleyebilirsiniz:`;
      } else if (q.includes('kapı') || q.includes('kilit') || q.includes('çilingir') || q.includes('kaldım')) {
        detectedCat = 'Çilingir';
        reply = `Kapıda mı kaldınız? ${selectedDistrict} bölgesindeki 7/24 nöbetçi çilingir dükkanlarını hemen listeledim:`;
      } else if (q.includes('ücret') || q.includes('fiyat') || q.includes('komisyon')) {
        reply = 'UstaGo müşteriler için tamamen ücretsizdir ve komisyon alınmaz. Dükkanların içine girerek ustayı doğrudan arayabilir veya fotoğraf atabilirsiniz.';
      } else if (q.includes('güven') || q.includes('garanti') || q.includes('vergi')) {
        reply = 'UstaGo’da "Güven en büyük sermayedir" ilkesiyle çalışıyoruz. Tüm esnaflarımız Vergi Levhası doğrulamasından geçerek vitrine alınır.';
      } else {
        reply = `"${rawText}" talebinizi aldım. Yukarıdaki sekmelerden Dükkanlar, Gündelik İşler veya İşçi İlanları bölümlerine geçerek doğrudan iletişim kurabilirsiniz.`;
      }

      setSupportMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'bot',
          text: reply,
          actionCategory: detectedCat,
        },
      ]);
    }, 400);
  };

  const allShops = [...liveShops, ...DEMO_SHOPS];

  const filteredShops = allShops.filter((shop) => {
    const approvedMatch =
      !shop.isLive ||
      (shop.approvalStatus !== 'pending' && shop.approvalStatus !== 'rejected');
    const cityMatch = !shop.isLive || !shop.city || shop.city === selectedCity;
    const catMatch = selectedCategory === 'Tümü' || shop.profession === selectedCategory;
    const urgentMatch = !urgentOnly || shop.isUrgentReady === true;
    const neighMatch =
      !neighborhoodFilter.trim() ||
      (shop.neighborhood || '').toLocaleLowerCase('tr').includes(neighborhoodFilter.toLocaleLowerCase('tr')) ||
      (shop.district || '').toLocaleLowerCase('tr').includes(neighborhoodFilter.toLocaleLowerCase('tr'));
    const searchMatch =
      !searchQuery.trim() ||
      (shop.shopName || '').toLocaleLowerCase('tr').includes(searchQuery.toLocaleLowerCase('tr')) ||
      (shop.fullName || '').toLocaleLowerCase('tr').includes(searchQuery.toLocaleLowerCase('tr')) ||
      (shop.profession || '').toLocaleLowerCase('tr').includes(searchQuery.toLocaleLowerCase('tr'));

    return approvedMatch && cityMatch && catMatch && urgentMatch && neighMatch && searchMatch;
  });

  const approvedTotalCount = allShops.filter(
    (s) => !s.isLive || (s.approvalStatus !== 'pending' && s.approvalStatus !== 'rejected')
  ).length;

  return (
    <LinearGradient colors={['#060913', '#0B1120', '#111827']} style={styles.gradientPage}>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />

        {/* PARLAYAN HOLOGRAM NAVBAR */}
        <View style={styles.navbar}>
          <View style={styles.brandRow}>
            <LinearGradient
              colors={['#38BDF8', '#A855F7', '#F97316']}
              style={styles.brandIcon}
            >
              <Ionicons name="shield-checkmark" size={18} color="#FFF" />
            </LinearGradient>
            <Text style={styles.brandTitle}>
              Usta<Text style={{ color: '#F97316' }}>Go</Text>
            </Text>
          </View>

          <View style={styles.navRight}>
            <TouchableOpacity
              style={styles.navLocPill}
              onPress={() => {
                setLocationSearch('');
                setPickerType('city');
              }}
            >
              <Ionicons name="location" size={14} color="#38BDF8" />
              <Text style={styles.navLocText}>{selectedCity}</Text>
              <Ionicons name="chevron-down" size={13} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setSupportModal(true)}>
              <LinearGradient
                colors={['#F97316', '#EA580C']}
                style={styles.liveHelpBtn}
              >
                <Ionicons name="headset" size={15} color="#FFF" />
                <Text style={styles.liveHelpText}>Canlı Destek</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        {/* 4'LÜ NEON SEKMELİ KATEGORİZASYON MENÜSÜ */}
        <View style={styles.topTabsWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.topTabsRow}>
            {[
              { key: 'vitrin', label: 'Vitrin & Önerilenler', icon: 'sparkles' },
              { key: 'dukkanlar', label: 'Usta Dükkanları', icon: 'storefront' },
              { key: 'gundelik', label: 'Gündelik İşler', icon: 'flash' },
              { key: 'isciler', label: 'Usta & İşçi İlanları', icon: 'people' },
            ].map((tab) => {
              const active = activeSection === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setActiveSection(tab.key as any)}
                >
                  <LinearGradient
                    colors={
                      active
                        ? ['#F97316', '#EA580C']
                        : ['rgba(30,41,59,0.8)', 'rgba(15,23,42,0.9)']
                    }
                    style={[styles.topTab, active && styles.topTabActive]}
                  >
                    <Ionicons
                      name={tab.icon as any}
                      size={15}
                      color={active ? '#FFF' : '#38BDF8'}
                    />
                    <Text style={[styles.topTabText, active && styles.topTabTextActive]}>
                      {tab.label}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* 1. SEKME: VİTRİN & ÖNERİLEN İŞLER */}
          {activeSection === 'vitrin' && (
            <>
              <LinearGradient
                colors={['rgba(30,41,59,0.9)', 'rgba(15,23,42,0.95)']}
                style={styles.heroSection}
              >
                <View style={styles.heroGlowPill}>
                  <Ionicons name="diamond" size={12} color="#38BDF8" />
                  <Text style={styles.heroGlowPillText}>VERGİ LEVHASI ONAYLI ESNAF VİTRİNİ</Text>
                </View>

                <Text style={styles.heroMainTitle}>
                  Evin İçin <Text style={{ color: '#F97316' }}>Doğru Ustayı Bul</Text>
                </Text>
                <Text style={styles.heroSubtitle}>
                  İşlerinizi güvenle yapıyoruz; güven en büyük sermayedir.
                </Text>

                <View style={styles.unifiedSearchBox}>
                  <View style={styles.uSearchRow}>
                    <Ionicons name="search" size={19} color="#38BDF8" />
                    <TextInput
                      style={styles.uInput}
                      placeholder="Örn. Kombi bakımı, elektrikçi, çilingir..."
                      placeholderTextColor="#64748B"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      onSubmitEditing={() => handleSmartSearchSubmit()}
                    />
                    {searchQuery.length > 0 && (
                      <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={18} color="#94A3B8" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={styles.uDivider} />

                  <View style={styles.uBottomRow}>
                    <TouchableOpacity
                      style={styles.uDistrictSelect}
                      onPress={() => {
                        setLocationSearch('');
                        setPickerType('district');
                      }}
                    >
                      <Ionicons name="navigate" size={14} color="#38BDF8" />
                      <Text style={styles.uDistrictText} numberOfLines={1}>
                        {selectedDistrict}
                      </Text>
                      <Ionicons name="chevron-down" size={13} color="#94A3B8" />
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => handleSmartSearchSubmit()}>
                      <LinearGradient
                        colors={['#F97316', '#EA580C']}
                        style={styles.uFindBtn}
                      >
                        <Ionicons name="search" size={15} color="#FFF" />
                        <Text style={styles.uFindBtnText}>Usta Bul</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.trustBadgesRow}>
                  <View style={styles.trustBadgeItem}>
                    <Ionicons name="checkmark-circle" size={14} color="#34D399" />
                    <Text style={styles.trustBadgeText}>Ücretsiz Üyelik</Text>
                  </View>
                  <View style={styles.trustBadgeItem}>
                    <Ionicons name="sparkles" size={14} color="#FBBF24" />
                    <Text style={styles.trustBadgeText}>Komisyonsuz</Text>
                  </View>
                  <View style={styles.trustBadgeItem}>
                    <Ionicons name="call" size={14} color="#38BDF8" />
                    <Text style={styles.trustBadgeText}>Doğrudan İletişim</Text>
                  </View>
                </View>
              </LinearGradient>

              {/* PARLAYAN ACİL USTA ÇAĞIR KARTI */}
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => {
                  setSelectedCategory('Tümü');
                  setUrgentOnly(true);
                  setActiveSection('dukkanlar');
                }}
              >
                <LinearGradient
                  colors={['rgba(220,38,38,0.28)', 'rgba(153,27,27,0.45)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.urgentBanner}
                >
                  <View style={styles.urgentIconCircle}>
                    <Ionicons name="flash" size={24} color="#FFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.urgentBadge}>
                      <Text style={styles.urgentBadgeText}>7/24 NÖBETÇİ ESNAF • 30 DK</Text>
                    </View>
                    <Text style={styles.urgentTitle}>Acil Usta mı Lazım?</Text>
                    <Text style={styles.urgentSub}>
                      {selectedDistrict} bölgesinde şu an acil müdahaleye hazır dükkanları hemen listele →
                    </Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              {/* ÖNERİLEN POPÜLER İŞLER */}
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Önerilen Popüler İşler</Text>
                <TouchableOpacity onPress={() => setActiveSection('dukkanlar')}>
                  <Text style={styles.seeAllLink}>Tüm Dükkanlar →</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.recGrid}>
                {RECOMMENDED_JOBS.map((job) => (
                  <TouchableOpacity
                    key={job.id}
                    style={[styles.recCard, { borderColor: job.color + '45' }]}
                    activeOpacity={0.85}
                    onPress={() => {
                      setSelectedCategory(job.cat);
                      setUrgentOnly(false);
                      setActiveSection('dukkanlar');
                    }}
                  >
                    <View style={[styles.recTag, { backgroundColor: job.color + '22' }]}>
                      <Text style={[styles.recTagText, { color: job.color }]}>{job.tag}</Text>
                    </View>
                    <View style={[styles.recIconBox, { backgroundColor: job.color + '20' }]}>
                      <Ionicons name={job.icon as any} size={22} color={job.color} />
                    </View>
                    <Text style={styles.recTitle} numberOfLines={2}>
                      {job.title}
                    </Text>
                    <Text style={[styles.recPrice, { color: job.color }]}>{job.price}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* HOLOGRAM ASİSTAN ŞERİDİ */}
              <LinearGradient
                colors={['rgba(56,189,248,0.18)', 'rgba(168,85,247,0.18)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.assistantBar}
              >
                <Text style={styles.assistantTitle}>✦ UstaGo Asistanına Yaz, Yardımcı Olsun</Text>
                <View style={styles.assistantInputRow}>
                  <TextInput
                    style={styles.assistantInput}
                    placeholder="Örn: Musluk su damlatıyor, priz bozuk..."
                    placeholderTextColor="#64748B"
                    value={assistantPrompt}
                    onChangeText={setAssistantPrompt}
                  />
                  <TouchableOpacity
                    style={styles.assistantAskBtn}
                    onPress={() => handleSmartSearchSubmit(assistantPrompt)}
                  >
                    <Text style={styles.assistantAskText}>Sor →</Text>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </>
          )}

          {/* 2. SEKME: USTA DÜKKANLARI */}
          {activeSection === 'dukkanlar' && (
            <>
              <View style={styles.filterBox}>
                <View style={styles.filterTopRow}>
                  <TouchableOpacity
                    style={styles.districtChip}
                    onPress={() => {
                      setLocationSearch('');
                      setPickerType('district');
                    }}
                  >
                    <Ionicons name="location" size={14} color="#38BDF8" />
                    <Text style={styles.districtChipText}>{selectedDistrict}</Text>
                    <Ionicons name="chevron-down" size={13} color="#94A3B8" />
                  </TouchableOpacity>

                  <TextInput
                    style={styles.neighInput}
                    placeholder="Mahalle ara (Örn: Yıldız)..."
                    placeholderTextColor="#64748B"
                    value={neighborhoodFilter}
                    onChangeText={setNeighborhoodFilter}
                  />

                  <TouchableOpacity
                    style={[styles.urgentFilterBtn, urgentOnly && styles.urgentFilterBtnActive]}
                    onPress={() => setUrgentOnly(!urgentOnly)}
                  >
                    <Ionicons name="flash" size={14} color={urgentOnly ? '#FFF' : '#F87171'} />
                    <Text style={[styles.urgentFilterText, urgentOnly && { color: '#FFF' }]}>Acil</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                  <TouchableOpacity
                    style={[styles.catPill, selectedCategory === 'Tümü' && styles.catPillActive]}
                    onPress={() => setSelectedCategory('Tümü')}
                  >
                    <Text style={[styles.catPillText, selectedCategory === 'Tümü' && styles.catPillTextActive]}>
                      Tümü ({approvedTotalCount})
                    </Text>
                  </TouchableOpacity>

                  {Categories.map((cat) => {
                    const active = selectedCategory === cat.name;
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        style={[styles.catPill, active && styles.catPillActive]}
                        onPress={() => setSelectedCategory(cat.name)}
                      >
                        <Ionicons name={cat.icon as any} size={14} color={active ? '#FFF' : cat.color} />
                        <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <Text style={styles.sectionTitle}>
                {urgentOnly ? '7/24 Acil Müdahale Dükkanları' : `${selectedCategory} Dükkanları`} ({filteredShops.length})
              </Text>

              {filteredShops.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="storefront-outline" size={44} color="#64748B" />
                  <Text style={styles.emptyTitle}>Bu filtreye uygun dükkan bulunamadı</Text>
                  <TouchableOpacity
                    style={styles.resetFilterBtn}
                    onPress={() => {
                      setSelectedCategory('Tümü');
                      setUrgentOnly(false);
                      setNeighborhoodFilter('');
                      setSearchQuery('');
                    }}
                  >
                    <Text style={styles.resetFilterText}>Tüm Filtreleri Temizle</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                filteredShops.map((shop) => {
                  const catObj = Categories.find((c) => c.name === shop.profession) || Categories[0];
                  const isOpen = shop.isAvailable !== false;

                  return (
                    <TouchableOpacity
                      key={shop.id}
                      style={styles.shopCard}
                      activeOpacity={0.88}
                      onPress={() => handleOpenShop(shop)}
                    >
                      <View style={styles.shopTopRow}>
                        <View style={[styles.shopLogoBox, { backgroundColor: catObj.color + '20' }]}>
                          <Ionicons name={catObj.icon as any} size={26} color={catObj.color} />
                          {shop.isLive && (
                            <View style={styles.liveDotBadge}>
                              <Text style={styles.liveDotText}>ONAYLI</Text>
                            </View>
                          )}
                        </View>

                        <View style={{ flex: 1 }}>
                          <View style={styles.shopTitleRow}>
                            <Text style={styles.shopName} numberOfLines={1}>
                              {shop.shopName}
                            </Text>
                            <Ionicons name="checkmark-circle" size={16} color="#34D399" />
                          </View>

                          <Text style={styles.shopOwnerText}>
                            {shop.fullName} • {shop.profession}
                          </Text>

                          <View style={styles.shopMetaRow}>
                            <View style={styles.ratingPill}>
                              <Ionicons name="star" size={12} color="#090D16" />
                              <Text style={styles.ratingPillText}>{shop.rating}</Text>
                            </View>
                            <Text style={styles.metaInfoText}>({shop.reviews} yorum)</Text>
                            <Text style={styles.metaDot}>•</Text>
                            <Ionicons name="location" size={13} color="#38BDF8" />
                            <Text style={styles.distanceStrong}>{shop.distanceKm} km</Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.shopBottomBar}>
                        <Text style={styles.neighborhoodText}>
                          {shop.neighborhood || shop.district}, {shop.district}
                        </Text>

                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <View
                            style={[
                              styles.openBadge,
                              { backgroundColor: isOpen ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)' },
                            ]}
                          >
                            <Text
                              style={[
                                styles.openBadgeText,
                                { color: isOpen ? '#34D399' : '#F87171' },
                              ]}
                            >
                              {isOpen ? 'Dükkan Açık' : 'Meşgul'}
                            </Text>
                          </View>

                          <View style={styles.enterShopBtn}>
                            <Text style={styles.enterShopText}>Dükkanı Gör →</Text>
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </>
          )}

          {/* 3. SEKME: GÜNDELİK İŞLER */}
          {activeSection === 'gundelik' && (
            <>
              <Text style={styles.sectionTitle}>Gündelik & Saatlik İş Paketleri</Text>
              <Text style={styles.sectionDesc}>
                Temizlik, eşya taşıma, mobilya kurulumu ve bahçe işleri için sabit fiyatlı gündelik uzmanlara hemen ulaşın.
              </Text>

              {DAILY_GIGS.map((gig) => (
                <TouchableOpacity
                  key={gig.id}
                  style={styles.gigCard}
                  onPress={() => {
                    setSelectedCategory(gig.cat);
                    setUrgentOnly(false);
                    setActiveSection('dukkanlar');
                  }}
                >
                  <View style={styles.gigTop}>
                    <View style={styles.gigBadge}>
                      <Text style={styles.gigBadgeText}>{gig.badge}</Text>
                    </View>
                    <Text style={styles.gigPrice}>{gig.price}</Text>
                  </View>
                  <Text style={styles.gigTitle}>{gig.title}</Text>
                  <View style={styles.gigBottom}>
                    <Text style={styles.gigDuration}>
                      <Ionicons name="time-outline" size={13} color="#94A3B8" /> {gig.duration}
                    </Text>
                    <Text style={styles.gigAction}>Uzmanları Gör →</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </>
          )}

          {/* 4. SEKME: USTA & İŞÇİ İLANLARI */}
          {activeSection === 'isciler' && (
            <>
              <Text style={styles.sectionTitle}>Usta, Kalfa & İşçi İlanları</Text>
              <Text style={styles.sectionDesc}>
                Bölgedeki esnaf dükkanlarının aktif usta, kalfa ve gündelik işçi arayışlarına doğrudan başvurun.
              </Text>

              {WORKER_LISTINGS.map((item) => (
                <View key={item.id} style={styles.workerCard}>
                  <View style={styles.workerTop}>
                    <Text style={styles.workerTypeBadge}>{item.type}</Text>
                    <Text style={styles.workerWage}>{item.wage}</Text>
                  </View>
                  <Text style={styles.workerTitle}>{item.roleTitle}</Text>
                  <Text style={styles.workerShop}>
                    {item.shop} • {item.district}
                  </Text>
                  <TouchableOpacity
                    style={styles.workerApplyBtn}
                    onPress={() =>
                      Alert.alert(
                        'Başvuru & İletişim',
                        `${item.shop} yetkilisiyle görüşmek için telefon numarası: ${item.phone}`
                      )
                    }
                  >
                    <Ionicons name="call" size={15} color="#FFF" />
                    <Text style={styles.workerApplyText}>İşverenle İletişime Geç</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </>
          )}
        </ScrollView>

        {/* CANLI DESTEK PENCERESİ */}
        <Modal visible={supportModal} animationType="slide" transparent>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalOverlay}
          >
            <View style={[styles.modalCard, { maxHeight: '80%' }]}>
              <View style={styles.modalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={styles.supportAvatar}>
                    <Ionicons name="headset" size={18} color="#FFF" />
                  </View>
                  <View>
                    <Text style={styles.modalTitle}>UstaGo 7/24 Canlı Destek</Text>
                    <Text style={{ fontSize: 11, color: '#34D399', fontWeight: '700' }}>
                      ● Çevrimiçi • Ortalama Yanıt 1 Dk
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setSupportModal(false)}>
                  <Ionicons name="close" size={24} color="#FFF" />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 280, marginVertical: 10 }}>
                {supportMessages.map((m) => (
                  <View
                    key={m.id}
                    style={[
                      styles.chatBubble,
                      m.sender === 'user' ? styles.chatBubbleUser : styles.chatBubbleBot,
                    ]}
                  >
                    <Text style={styles.chatText}>{m.text}</Text>
                    {m.actionCategory && (
                      <TouchableOpacity
                        style={styles.chatActionBtn}
                        onPress={() => {
                          setSelectedCategory(m.actionCategory!);
                          setSupportModal(false);
                          setActiveSection('dukkanlar');
                        }}
                      >
                        <Text style={styles.chatActionBtnText}>
                          {m.actionCategory} Dükkanlarını Gör →
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </ScrollView>

              <View style={styles.chatInputRow}>
                <TextInput
                  style={styles.chatInput}
                  placeholder="Destek ekibine mesajınızı yazın..."
                  placeholderTextColor="#64748B"
                  value={supportInput}
                  onChangeText={setSupportInput}
                />
                <TouchableOpacity style={styles.chatSendBtn} onPress={handleSendSupportMessage}>
                  <Ionicons name="send" size={18} color="#FFF" />
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* 81 İL / İLÇE SEÇİCİ */}
        <Modal visible={pickerType !== null} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { maxHeight: '75%' }]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {pickerType === 'city' ? 'İl Seçin (81 İl)' : `${selectedCity} İlçeleri`}
                </Text>
                <TouchableOpacity onPress={() => setPickerType(null)}>
                  <Ionicons name="close" size={24} color="#FFF" />
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.modalInput}
                placeholder={pickerType === 'city' ? 'İl ara...' : 'İlçe ara...'}
                placeholderTextColor="#64748B"
                value={locationSearch}
                onChangeText={setLocationSearch}
              />
              <FlatList
                data={pickerData}
                keyExtractor={(item) => item}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.pickerItem}
                    onPress={() => {
                      if (pickerType === 'city') {
                        setSelectedCity(item);
                        const found = TURKEY_CITIES.find((c) => c.name === item);
                        if (found && found.districts.length > 0) setSelectedDistrict(found.districts[0]);
                      } else {
                        setSelectedDistrict(item);
                      }
                      setPickerType(null);
                    }}
                  >
                    <Text style={styles.pickerItemText}>{item}</Text>
                    <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              />
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientPage: { flex: 1 },
  container: { flex: 1 },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'rgba(9,13,22,0.85)',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitle: { fontSize: 22, fontWeight: '900', color: '#FFF' },
  navRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navLocPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131C31',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.35)',
    gap: 4,
  },
  navLocText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
  liveHelpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    gap: 5,
  },
  liveHelpText: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  topTabsWrapper: {
    backgroundColor: 'rgba(9,13,22,0.65)',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  topTabsRow: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  topTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 6,
  },
  topTabActive: { borderColor: '#FB923C' },
  topTabText: { fontSize: 12, fontWeight: '700', color: '#94A3B8' },
  topTabTextActive: { color: '#FFF' },
  scrollContent: { padding: 16, paddingBottom: 36 },
  heroSection: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.3)',
    marginBottom: 14,
  },
  heroGlowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(56,189,248,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 5,
    marginBottom: 10,
  },
  heroGlowPillText: { color: '#38BDF8', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  heroMainTitle: { fontSize: 26, fontWeight: '900', color: '#FFF', textAlign: 'center' },
  heroSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 14,
    fontWeight: '600',
  },
  unifiedSearchBox: {
    backgroundColor: '#090D16',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(249,115,22,0.55)',
    padding: 10,
    marginBottom: 12,
  },
  uSearchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40 },
  uInput: { flex: 1, fontSize: 13, color: '#FFF' },
  uDivider: { height: 1, backgroundColor: '#1E293B', marginVertical: 6 },
  uBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  uDistrictSelect: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131C31',
    paddingHorizontal: 10,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 6,
  },
  uDistrictText: { fontSize: 13, fontWeight: '700', color: '#FFF', flex: 1 },
  uFindBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 10,
    gap: 6,
  },
  uFindBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  trustBadgesRow: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 6 },
  trustBadgeItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  trustBadgeText: { fontSize: 11, fontWeight: '700', color: '#CBD5E1' },
  urgentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(248,113,113,0.5)',
    borderRadius: 18,
    padding: 14,
    marginBottom: 18,
    gap: 12,
  },
  urgentIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  urgentBadge: {
    backgroundColor: '#EF4444',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  urgentBadgeText: { color: '#FFF', fontSize: 9, fontWeight: '900' },
  urgentTitle: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  urgentSub: { fontSize: 12, color: '#FECACA', marginTop: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#FFF', marginBottom: 8 },
  sectionDesc: { fontSize: 12, color: '#94A3B8', marginBottom: 14, lineHeight: 18 },
  seeAllLink: { fontSize: 12, fontWeight: '700', color: '#38BDF8' },
  recGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 14 },
  recCard: {
    width: '48.3%',
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  recTag: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: 10 },
  recTagText: { fontSize: 9, fontWeight: '800' },
  recIconBox: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  recTitle: { fontSize: 13, fontWeight: '800', color: '#FFF', marginBottom: 4, lineHeight: 18 },
  recPrice: { fontSize: 12, fontWeight: '800' },
  assistantBar: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.35)',
  },
  assistantTitle: { color: '#38BDF8', fontSize: 13, fontWeight: '800', marginBottom: 8 },
  assistantInputRow: { flexDirection: 'row', gap: 8 },
  assistantInput: {
    flex: 1,
    backgroundColor: '#090D16',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13,
    color: '#FFF',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  assistantAskBtn: { backgroundColor: '#F97316', paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center' },
  assistantAskText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  filterBox: {
    backgroundColor: '#131C31',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  filterTopRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  districtChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#090D16',
    paddingHorizontal: 8,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 4,
  },
  districtChipText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
  neighInput: {
    flex: 1,
    backgroundColor: '#090D16',
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 10,
    fontSize: 12,
    color: '#FFF',
  },
  urgentFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239,68,68,0.18)',
    borderWidth: 1,
    borderColor: '#EF4444',
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 4,
  },
  urgentFilterBtnActive: { backgroundColor: '#DC2626' },
  urgentFilterText: { fontSize: 11, fontWeight: '800', color: '#F87171' },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#090D16',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginRight: 8,
    gap: 5,
  },
  catPillActive: { backgroundColor: '#F97316', borderColor: '#F97316' },
  catPillText: { fontSize: 12, fontWeight: '700', color: '#CBD5E1' },
  catPillTextActive: { color: '#FFF' },
  emptyBox: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#FFF', marginTop: 10, marginBottom: 10 },
  resetFilterBtn: { backgroundColor: '#F97316', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  resetFilterText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  shopCard: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.2)',
  },
  shopTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  shopLogoBox: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  liveDotBadge: { position: 'absolute', bottom: -5, backgroundColor: '#10B981', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6 },
  liveDotText: { color: '#FFF', fontSize: 8, fontWeight: '900' },
  shopTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  shopName: { fontSize: 15, fontWeight: '800', color: '#FFF', flexShrink: 1 },
  shopOwnerText: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  shopMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 5 },
  ratingPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FBBF24', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, gap: 3 },
  ratingPillText: { color: '#090D16', fontSize: 11, fontWeight: '900' },
  metaInfoText: { fontSize: 11, color: '#94A3B8' },
  metaDot: { color: '#64748B' },
  distanceStrong: { fontSize: 12, fontWeight: '800', color: '#38BDF8' },
  shopBottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    paddingTop: 10,
  },
  neighborhoodText: { fontSize: 11, fontWeight: '600', color: '#94A3B8' },
  openBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  openBadgeText: { fontSize: 10, fontWeight: '800' },
  enterShopBtn: { backgroundColor: '#F97316', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  enterShopText: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  gigCard: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  gigTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  gigBadge: { backgroundColor: 'rgba(56,189,248,0.15)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  gigBadgeText: { fontSize: 10, fontWeight: '800', color: '#38BDF8' },
  gigPrice: { fontSize: 16, fontWeight: '900', color: '#34D399' },
  gigTitle: { fontSize: 15, fontWeight: '800', color: '#FFF', marginBottom: 10 },
  gigBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#1E293B', paddingTop: 10 },
  gigDuration: { fontSize: 12, color: '#94A3B8', fontWeight: '600' },
  gigAction: { fontSize: 12, fontWeight: '800', color: '#F97316' },
  workerCard: {
    backgroundColor: '#131C31',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  workerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  workerTypeBadge: { backgroundColor: 'rgba(168,85,247,0.2)', color: '#C084FC', fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  workerWage: { fontSize: 13, fontWeight: '800', color: '#34D399' },
  workerTitle: { fontSize: 16, fontWeight: '800', color: '#FFF', marginBottom: 4 },
  workerShop: { fontSize: 12, color: '#94A3B8', marginBottom: 12 },
  workerApplyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F97316',
    paddingVertical: 11,
    borderRadius: 12,
    gap: 6,
  },
  workerApplyText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(6,9,19,0.8)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: '#131C31', borderRadius: 22, padding: 20, borderWidth: 1, borderColor: '#1E293B' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  supportAvatar: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#F97316', justifyContent: 'center', alignItems: 'center' },
  chatBubble: { padding: 12, borderRadius: 14, marginBottom: 8, maxWidth: '85%' },
  chatBubbleBot: { backgroundColor: '#090D16', alignSelf: 'flex-start', borderWidth: 1, borderColor: '#1E293B' },
  chatBubbleUser: { backgroundColor: '#F97316', alignSelf: 'flex-end' },
  chatText: { fontSize: 13, color: '#FFF', lineHeight: 19 },
  chatActionBtn: {
    backgroundColor: '#38BDF8',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  chatActionBtnText: { color: '#090D16', fontSize: 12, fontWeight: '900' },
  chatInputRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  chatInput: { flex: 1, backgroundColor: '#090D16', borderRadius: 12, borderWidth: 1, borderColor: '#1E293B', paddingHorizontal: 12, height: 44, fontSize: 13, color: '#FFF' },
  chatSendBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F97316', justifyContent: 'center', alignItems: 'center' },
  modalInput: { backgroundColor: '#090D16', borderRadius: 12, borderWidth: 1, borderColor: '#1E293B', paddingHorizontal: 14, height: 44, fontSize: 14, color: '#FFF', marginBottom: 10 },
  pickerItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  pickerItemText: { fontSize: 15, fontWeight: '600', color: '#FFF' },
});