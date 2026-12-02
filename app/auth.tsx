import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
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
import { auth, db } from '../constants/firebase';
import { Categories } from '../constants/Theme';
import { TURKEY_CITIES } from '../constants/TurkeyLocations';

export default function AuthScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const role: 'customer' | 'master' = params.role === 'master' ? 'master' : 'customer';

  const [isLogin, setIsLogin] = useState(true);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Esnaf Dükkan & Vergi Doğrulama Bilgileri
  const [shopName, setShopName] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [shopBio, setShopBio] = useState('');
  const [profession, setProfession] = useState(Categories[0].name);
  const [taxNumber, setTaxNumber] = useState('');
  const [taxOffice, setTaxOffice] = useState('');
  const [accountantInfo, setAccountantInfo] = useState('');
  const [taxPlateUri, setTaxPlateUri] = useState<string | null>(null);
  const [taxPlateName, setTaxPlateName] = useState<string>('');
  const [taxPlateType, setTaxPlateType] = useState<'image' | 'pdf' | null>(null);

  // 81 İl & İlçe
  const [selectedCity, setSelectedCity] = useState('Ankara');
  const [selectedDistrict, setSelectedDistrict] = useState('Çankaya');
  const [pickerType, setPickerType] = useState<'city' | 'district' | null>(null);
  const [locationSearch, setLocationSearch] = useState('');

  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [kvkkModal, setKvkkModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const normalizePhone = (raw: string) => raw.replace(/\D/g, '');

  const currentCityObj = TURKEY_CITIES.find((c) => c.name === selectedCity) || TURKEY_CITIES[5];
  const pickerData =
    pickerType === 'city'
      ? TURKEY_CITIES.map((c) => c.name).filter((n) =>
          n.toLocaleLowerCase('tr').includes(locationSearch.toLocaleLowerCase('tr'))
        )
      : currentCityObj.districts.filter((d) =>
          d.toLocaleLowerCase('tr').includes(locationSearch.toLocaleLowerCase('tr'))
        );

  const handlePickTaxImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('İzin Gerekli', 'Vergi levhası fotoğrafı yüklemek için galeri izni verin.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.4,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.base64) {
      setTaxPlateUri(`data:image/jpeg;base64,${res.assets[0].base64}`);
      setTaxPlateName('Vergi_Levhasi_Gorsel.jpg');
      setTaxPlateType('image');
    }
  };

  const handlePickTaxPdf = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets && res.assets[0]) {
        const asset = res.assets[0];
        setTaxPlateUri(asset.uri);
        setTaxPlateName(asset.name || 'Vergi_Levhasi.pdf');
        setTaxPlateType(asset.mimeType?.includes('pdf') ? 'pdf' : 'image');
      }
    } catch {
      Alert.alert('Hata', 'Belge seçilirken bir sorun oluştu.');
    }
  };

  const handleAuth = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      Alert.alert('Eksik Bilgi', 'Lütfen e-posta adresinizi ve şifrenizi girin.');
      return;
    }

    if (isLogin) {
      setLoading(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const snap = await getDoc(doc(db, 'users', cred.user.uid));

        if (snap.exists()) {
          const userData = snap.data();
          if (userData.role === 'master') {
            if (userData.approvalStatus === 'pending') {
              await signOut(auth);
              Alert.alert(
                'Vergi Levhanız İnceleniyor',
                'Başvurunuz ve Vergi Levhanız yönetici onayına sunulmuştur. Onaylandığında giriş yapabilirsiniz.'
              );
              setLoading(false);
              return;
            }
            if (userData.approvalStatus === 'rejected') {
              await signOut(auth);
              Alert.alert(
                'Başvuru Onaylanmadı',
                'Vergi levhası doğrulamanız reddedildi. Bilgilerinizi kontrol ederek yeniden başvurunuz.'
              );
              setLoading(false);
              return;
            }
          }
        }

        router.replace('/(tabs)' as any);
      } catch {
        Alert.alert('Giriş Başarısız', 'E-posta adresiniz veya şifreniz hatalı.');
      } finally {
        setLoading(false);
      }
      return;
    }

    const cleanPhone = normalizePhone(phone);
    if (!fullName.trim() || cleanPhone.length < 10) {
      Alert.alert('Eksik Bilgi', 'Lütfen ad-soyad ve en az 10 haneli cep telefonu numarası girin.');
      return;
    }

    if (role === 'master') {
      if (!shopName.trim() || !neighborhood.trim()) {
        Alert.alert('Dükkan Bilgisi Eksik', 'Lütfen Dükkan Adını ve bulunduğunuz Mahalleyi girin.');
        return;
      }
      if (taxNumber.trim().length < 10 || !taxOffice.trim()) {
        Alert.alert('Vergi Bilgisi Eksik', 'Lütfen 10/11 haneli Vergi/T.C. numaranızı ve Vergi Dairesini girin.');
        return;
      }
      if (!taxPlateUri) {
        Alert.alert('Vergi Levhası Zorunlu', 'Lütfen Vergi Levhanızı fotoğraf veya PDF olarak yükleyin.');
        return;
      }
    }

    if (password.length < 6) {
      Alert.alert('Zayıf Şifre', 'Şifreniz en az 6 karakter olmalıdır.');
      return;
    }
    if (!kvkkAccepted) {
      Alert.alert('KVKK Onayı Gerekli', 'Devam etmek için KVKK Aydınlatma Metnini onaylamalısınız.');
      return;
    }

    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateProfile(cred.user, { displayName: fullName.trim() });

      const phoneQuery = query(collection(db, 'users'), where('phone', '==', cleanPhone));
      const phoneSnap = await getDocs(phoneQuery);
      if (!phoneSnap.empty) {
        Alert.alert('Kayıtlı Telefon', 'Bu telefon numarası ile daha önce oluşturulmuş bir hesap var.');
        setLoading(false);
        return;
      }

      const formattedNeighborhood = neighborhood.trim().toLowerCase().includes('mah')
        ? neighborhood.trim()
        : `${neighborhood.trim()} Mah.`;

      const matchedCat = Categories.find((c) => c.name === profession) || Categories[0];
      const defaultCatalog = matchedCat.subServices.map((srv, i) => ({
        id: `srv_${i + 1}`,
        name: srv,
        price: `${(i + 1) * 350}₺`,
      }));

      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        fullName: fullName.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        role,
        city: selectedCity,
        district: selectedDistrict,
        neighborhood: role === 'master' ? formattedNeighborhood : null,
        shopName: role === 'master' ? shopName.trim() : null,
        profession: role === 'master' ? profession : null,
        bio:
          role === 'master'
            ? shopBio.trim() ||
              `${selectedDistrict} / ${selectedCity} bölgesinde profesyonel ${profession} hizmetleri.`
            : null,
        approvalStatus: role === 'master' ? 'pending' : 'approved',
        taxNumber: role === 'master' ? taxNumber.trim() : null,
        taxOffice: role === 'master' ? taxOffice.trim() : null,
        accountantInfo: role === 'master' ? accountantInfo.trim() : null,
        taxPlateUri: role === 'master' ? taxPlateUri : null,
        taxPlateName: role === 'master' ? taxPlateName : null,
        taxPlateType: role === 'master' ? taxPlateType : null,
        isAvailable: true,
        views: 0,
        calls: 0,
        messages: 0,
        appointments: 0,
        rating: '5.0',
        reviews: 0,
        reviewsList: [],
        serviceCatalog: role === 'master' ? defaultCatalog : [],
        favorites: [],
        portfolio: [],
        busyDates: [],
        kvkkApproved: true,
        kvkkApprovedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });

      if (role === 'master') {
        await signOut(auth);
        setIsLogin(true);
        Alert.alert(
          'Başvurunuz Alındı!',
          'Dükkan kaydınız ve Vergi Levhanız yönetici onayına gönderildi. Onay verildiği an giriş yapıp dükkanınızı yönetebilirsiniz.'
        );
      } else {
        router.replace('/(tabs)' as any);
      }
    } catch (err: any) {
      if (err?.code === 'auth/email-already-in-use') {
        Alert.alert('E-posta Kullanımda', 'Bu e-posta adresi ile zaten kayıt olunmuş. Giriş yapın.');
      } else {
        Alert.alert('Kayıt Hatası', `${err?.code || err?.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      Alert.alert('E-posta Gerekli', 'Şifre sıfırlama bağlantısı için önce e-posta adresinizi yazın.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      Alert.alert('Bağlantı Gönderildi', `${cleanEmail} adresine şifre sıfırlama bağlantısı gönderildi.`);
    } catch {
      Alert.alert('Hata', 'Bu e-posta adresine kayıtlı kullanıcı bulunamadı.');
    }
  };

  return (
    <LinearGradient colors={['#060913', '#0B1120', '#111827']} style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color="#FFF" />
            </TouchableOpacity>

            <View style={styles.rolePill}>
              <Ionicons
                name={role === 'master' ? 'shield-checkmark' : 'person'}
                size={15}
                color={role === 'master' ? '#38BDF8' : '#F97316'}
              />
              <Text style={[styles.rolePillText, role === 'master' && { color: '#38BDF8' }]}>
                {role === 'master' ? 'Vergi Levhalı Esnaf Giriş & Başvuru' : 'UstaGo Güvenli Müşteri Girişi'}
              </Text>
            </View>

            <Text style={styles.title}>
              {isLogin
                ? role === 'master'
                  ? 'Dükkan Paneline Giriş'
                  : 'Hesabınıza Giriş Yapın'
                : role === 'master'
                ? 'Vergi Levhalı Dükkan Başvurusu'
                : 'Yeni Müşteri Hesabı'}
            </Text>
            <Text style={styles.subtitle}>
              İşlerinizi güvenle yapıyoruz; güven en büyük sermayedir.
            </Text>

            {!isLogin && (
              <>
                <Text style={styles.sectionDividerTitle}>1. KİŞİSEL & İŞLETME BİLGİLERİ</Text>

                <Text style={styles.label}>
                  {role === 'master' ? 'Yetkili Usta Ad Soyad *' : 'Ad Soyad *'}
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Örn: Ahmet Yılmaz"
                  placeholderTextColor="#64748B"
                  value={fullName}
                  onChangeText={setFullName}
                />

                {role === 'master' && (
                  <>
                    <Text style={styles.label}>Dükkan / Şirket Tabela Adı *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Örn: Yılmaz Elektrik & Otomasyon"
                      placeholderTextColor="#64748B"
                      value={shopName}
                      onChangeText={setShopName}
                    />
                  </>
                )}

                <Text style={styles.label}>Cep Telefonu *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="05XX XXX XX XX"
                  placeholderTextColor="#64748B"
                  keyboardType="phone-pad"
                  maxLength={11}
                  value={phone}
                  onChangeText={setPhone}
                />

                <Text style={styles.label}>İl ve İlçe (81 İl) *</Text>
                <View style={styles.locationRow}>
                  <TouchableOpacity
                    style={styles.selectBox}
                    onPress={() => {
                      setLocationSearch('');
                      setPickerType('city');
                    }}
                  >
                    <Ionicons name="map-outline" size={16} color="#38BDF8" />
                    <Text style={styles.selectText}>{selectedCity}</Text>
                    <Ionicons name="chevron-down" size={16} color="#94A3B8" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.selectBox}
                    onPress={() => {
                      setLocationSearch('');
                      setPickerType('district');
                    }}
                  >
                    <Ionicons name="location-outline" size={16} color="#38BDF8" />
                    <Text style={styles.selectText}>{selectedDistrict}</Text>
                    <Ionicons name="chevron-down" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                </View>

                {role === 'master' && (
                  <>
                    <Text style={styles.label}>Dükkanın Bulunduğu Mahalle *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Örn: İlkbahar Mah."
                      placeholderTextColor="#64748B"
                      value={neighborhood}
                      onChangeText={setNeighborhood}
                    />

                    <Text style={styles.label}>Uzmanlık Dalı *</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                      {Categories.map((cat) => (
                        <TouchableOpacity
                          key={cat.id}
                          style={[styles.profChip, profession === cat.name && styles.profChipActive]}
                          onPress={() => setProfession(cat.name)}
                        >
                          <Text
                            style={[
                              styles.profChipText,
                              profession === cat.name && styles.profChipTextActive,
                            ]}
                          >
                            {cat.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>

                    <Text style={styles.sectionDividerTitle}>2. VERGİ VE RESMİ DOĞRULAMA BİLGİLERİ</Text>

                    <Text style={styles.label}>Vergi Numarası / T.C. (Şahıs Şirketi) *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="10 veya 11 haneli numara"
                      placeholderTextColor="#64748B"
                      keyboardType="number-pad"
                      maxLength={11}
                      value={taxNumber}
                      onChangeText={setTaxNumber}
                    />

                    <Text style={styles.label}>Bağlı Olunan Vergi Dairesi *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Örn: Çankaya Vergi Dairesi"
                      placeholderTextColor="#64748B"
                      value={taxOffice}
                      onChangeText={setTaxOffice}
                    />

                    <Text style={styles.label}>Muhasebeci / Mali Müşavir Bilgisi (İsteğe Bağlı)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Mali Müşavir Adı Soyadı ve İletişim No"
                      placeholderTextColor="#64748B"
                      value={accountantInfo}
                      onChangeText={setAccountantInfo}
                    />

                    <View style={styles.taxUploadBox}>
                      <Text style={styles.taxUploadTitle}>Vergi Levhası Yükle (Fotoğraf veya PDF) *</Text>
                      <Text style={styles.taxUploadSub}>
                        Onay süreci için güncel barkodlu Vergi Levhanızı yüklemeniz zorunludur.
                      </Text>

                      <View style={styles.uploadBtnsRow}>
                        <TouchableOpacity style={styles.uploadOptionBtn} onPress={handlePickTaxImage}>
                          <Ionicons name="image" size={18} color="#38BDF8" />
                          <Text style={styles.uploadOptionText}>Galeriden Görsel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.uploadOptionBtn} onPress={handlePickTaxPdf}>
                          <Ionicons name="document-attach" size={18} color="#F97316" />
                          <Text style={[styles.uploadOptionText, { color: '#F97316' }]}>PDF / Dosya Seç</Text>
                        </TouchableOpacity>
                      </View>

                      {taxPlateUri && (
                        <View style={styles.uploadedFileBar}>
                          <Ionicons name="checkmark-circle" size={18} color="#34D399" />
                          <Text style={styles.uploadedFileName} numberOfLines={1}>
                            {taxPlateName}
                          </Text>
                        </View>
                      )}

                      {taxPlateType === 'image' && taxPlateUri && (
                        <Image source={{ uri: taxPlateUri }} style={styles.taxPreviewImg} />
                      )}
                    </View>

                    <Text style={styles.label}>Dükkan Tanıtım Yazısı</Text>
                    <TextInput
                      style={[styles.input, { height: 68, textAlignVertical: 'top', paddingTop: 12 }]}
                      placeholder="Verdiğiniz hizmetler ve tecrübeniz..."
                      placeholderTextColor="#64748B"
                      multiline
                      value={shopBio}
                      onChangeText={setShopBio}
                    />
                  </>
                )}

                <Text style={styles.sectionDividerTitle}>3. UYGULAMA HESAP BİLGİLERİNİZ</Text>
              </>
            )}

            <Text style={styles.label}>E-posta Adresi</Text>
            <TextInput
              style={styles.input}
              placeholder="ornek@email.com"
              placeholderTextColor="#64748B"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Şifre</Text>
            <TextInput
              style={styles.input}
              placeholder="En az 6 karakter"
              placeholderTextColor="#64748B"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            {isLogin && (
              <TouchableOpacity style={styles.forgotBtn} onPress={handleForgotPassword}>
                <Text style={styles.forgotText}>Şifremi Unuttum</Text>
              </TouchableOpacity>
            )}

            {!isLogin && (
              <View style={styles.kvkkRow}>
                <TouchableOpacity
                  style={[styles.checkbox, kvkkAccepted && styles.checkboxChecked]}
                  onPress={() => setKvkkAccepted(!kvkkAccepted)}
                >
                  {kvkkAccepted && <Ionicons name="checkmark" size={16} color="#FFF" />}
                </TouchableOpacity>
                <Text style={styles.kvkkText}>
                  <Text style={styles.kvkkLink} onPress={() => setKvkkModal(true)}>
                    KVKK Aydınlatma Metni
                  </Text>
                  'ni okudum, kişisel verilerimin ve vergi doğrulama belgelerimin işlenmesine onay veriyorum.
                </Text>
              </View>
            )}

            <TouchableOpacity onPress={handleAuth} disabled={loading} activeOpacity={0.9}>
              <LinearGradient
                colors={role === 'master' ? ['#38BDF8', '#0284C7'] : ['#F97316', '#EA580C']}
                style={styles.mainBtn}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.mainBtnText}>
                    {isLogin
                      ? 'Giriş Yap'
                      : role === 'master'
                      ? 'Başvuruyu ve Vergi Levhasını Onaya Gönder'
                      : 'Hesap Oluştur ve Devam Et'}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity style={styles.switchRow} onPress={() => setIsLogin(!isLogin)}>
              <Text style={styles.switchText}>
                {isLogin
                  ? role === 'master'
                    ? 'Henüz dükkan başvurunuz yok mu? '
                    : 'Hesabınız yok mu? '
                  : 'Zaten hesabınız var mı? '}
                <Text style={styles.switchLink}>
                  {isLogin ? 'Hemen başvuru / kayıt oluşturun' : 'Giriş Yapın'}
                </Text>
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>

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
                style={styles.searchBox}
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
                        if (found && found.districts.length > 0) {
                          setSelectedDistrict(found.districts[0]);
                        }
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

        <Modal visible={kvkkModal} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>KVKK Aydınlatma Metni</Text>
                <TouchableOpacity onPress={() => setKvkkModal(false)}>
                  <Ionicons name="close" size={24} color="#FFF" />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 320 }}>
                <Text style={styles.modalBody}>
                  6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca, UstaGo platformuna
                  kayıt olurken paylaştığınız kimlik, iletişim ve vergi levhası doğrulama belgeleriniz
                  yalnızca platform güvenliği ve esnaf onayı amacıyla işlenmektedir.
                </Text>
              </ScrollView>
              <TouchableOpacity
                style={[styles.mainBtn, { backgroundColor: '#F97316', marginTop: 14 }]}
                onPress={() => {
                  setKvkkAccepted(true);
                  setKvkkModal(false);
                }}
              >
                <Text style={styles.mainBtnText}>Okudum, Onaylıyorum</Text>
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
  scroll: { padding: 22, paddingBottom: 40 },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#131C31',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 18,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(249,115,22,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 6,
    marginBottom: 10,
  },
  rolePillText: { fontSize: 12, fontWeight: '800', color: '#F97316' },
  title: { fontSize: 25, fontWeight: '900', color: '#FFF' },
  subtitle: { fontSize: 13, color: '#38BDF8', fontWeight: '600', marginTop: 4, marginBottom: 16 },
  sectionDividerTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#F97316',
    letterSpacing: 0.6,
    marginTop: 14,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    paddingBottom: 6,
  },
  label: { fontSize: 13, fontWeight: '700', color: '#CBD5E1', marginBottom: 6, marginTop: 4 },
  input: {
    backgroundColor: '#131C31',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
    color: '#FFF',
    marginBottom: 10,
  },
  locationRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  selectBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#131C31',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 12,
    height: 48,
  },
  selectText: { fontSize: 14, fontWeight: '700', color: '#FFF' },
  profChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#131C31',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginRight: 8,
  },
  profChipActive: { backgroundColor: '#38BDF8', borderColor: '#38BDF8' },
  profChipText: { fontSize: 12, fontWeight: '700', color: '#CBD5E1' },
  profChipTextActive: { color: '#090D16', fontWeight: '900' },
  taxUploadBox: {
    backgroundColor: '#131C31',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#F97316',
    borderStyle: 'dashed',
    marginVertical: 10,
  },
  taxUploadTitle: { fontSize: 14, fontWeight: '800', color: '#FFF', marginBottom: 4 },
  taxUploadSub: { fontSize: 12, color: '#94A3B8', marginBottom: 12, lineHeight: 17 },
  uploadBtnsRow: { flexDirection: 'row', gap: 10 },
  uploadOptionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#090D16',
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 6,
  },
  uploadOptionText: { fontSize: 12, fontWeight: '800', color: '#38BDF8' },
  uploadedFileBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16,185,129,0.16)',
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
    gap: 8,
  },
  uploadedFileName: { color: '#34D399', fontSize: 12, fontWeight: '700', flex: 1 },
  taxPreviewImg: { width: '100%', height: 150, borderRadius: 10, marginTop: 10 },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 16 },
  forgotText: { fontSize: 13, fontWeight: '700', color: '#38BDF8' },
  kvkkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginVertical: 14 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#F97316',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxChecked: { backgroundColor: '#F97316' },
  kvkkText: { flex: 1, fontSize: 12, color: '#94A3B8', lineHeight: 18 },
  kvkkLink: { color: '#38BDF8', fontWeight: '700', textDecorationLine: 'underline' },
  mainBtn: {
    height: 52,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  mainBtnText: { color: '#FFF', fontSize: 14, fontWeight: '900' },
  switchRow: { alignItems: 'center', marginTop: 22, paddingVertical: 8 },
  switchText: { fontSize: 13, color: '#94A3B8' },
  switchLink: { color: '#F97316', fontWeight: '800', textDecorationLine: 'underline' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(6,9,19,0.82)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#131C31', borderRadius: 22, padding: 20, borderWidth: 1, borderColor: '#1E293B' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#FFF' },
  searchBox: {
    backgroundColor: '#090D16',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 14,
    height: 44,
    fontSize: 14,
    color: '#FFF',
    marginBottom: 10,
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  pickerItemText: { fontSize: 15, fontWeight: '600', color: '#FFF' },
  modalBody: { fontSize: 13, color: '#CBD5E1', lineHeight: 20 },
});