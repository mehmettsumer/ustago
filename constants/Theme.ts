export const Colors = {
  primary: '#F97316',      // Parlak Bakır Turuncu
  primaryGlow: '#FB923C',  // Neon Turuncu Parıltı
  accentCyan: '#38BDF8',   // Hologram Buz Mavisi
  accentPurple: '#A855F7', // Hologram Moru
  secondary: '#090D16',    // Derin Obsidyen Lacivert
  background: '#0B1120',   // Ana Koyu Zemin
  card: '#131C31',         // Cam Efektli Koyu Kart
  cardLight: '#1E293B',    // Vurgulu İkincil Kart
  text: '#F8FAFC',         // Parlak Beyaz Metin
  textSecondary: '#94A3B8',// Gümüş Gri Alt Metin
  border: '#1E293B',       // İnce Parlak Kenarlık
  success: '#10B981',      // Zümrüt Yeşili
  warning: '#FBBF24',      // Altın Sarısı
};

export interface CategoryItem {
  id: string;
  name: string;
  icon: string;
  color: string;
  priceRange: string;
  badge?: string;
  subServices: string[];
}

export const Categories: CategoryItem[] = [
  {
    id: '1',
    name: 'Elektrikçi',
    icon: 'flash',
    color: '#FBBF24',
    priceRange: '350₺ - 1.500₺',
    badge: '7/24 Acil',
    subServices: ['Avize & LED Aydınlatma Montajı', 'Sigorta & Pano Arızası', 'Priz & Anahtar Değişimi', 'İnternet & Uydu Hattı Çekimi', 'Kaçak Akım Rölesi & Topraklama'],
  },
  {
    id: '2',
    name: 'Su Tesisatı',
    icon: 'water',
    color: '#38BDF8',
    priceRange: '400₺ - 1.800₺',
    badge: 'Çok Talep',
    subServices: ['Musluk & Batarya Tamiri', 'Kameralı Su Kaçağı Tespiti', 'Tıkanıklık & Gider Açma', 'Klozet & Gömme Rezervuar', 'Su Saati & Vana Değişimi'],
  },
  {
    id: '3',
    name: 'Kombi & Klima',
    icon: 'thermometer',
    color: '#F87171',
    priceRange: '500₺ - 2.200₺',
    badge: 'Yetkili Servis',
    subServices: ['Yıllık Kombi Bakımı', 'Kombi Kart & Basınç Arızası', 'İlaçlı Petek Temizleme', 'Klima Gaz Dolumu & Bakım', 'Klima Montaj & Söküm'],
  },
  {
    id: '4',
    name: 'Çilingir',
    icon: 'key',
    color: '#34D399',
    priceRange: '300₺ - 1.100₺',
    badge: '15 Dk Kapında',
    subServices: ['7/24 Acil Kapı Açma', 'Kilit & Göbek Değişimi', 'Çelik Kapı Emniyet Kilidi', 'Oto Çilingir Hizmeti', 'Kasa & Ofis Kilidi'],
  },
  {
    id: '5',
    name: 'Boya & Badana',
    icon: 'color-palette',
    color: '#C084FC',
    priceRange: '3.000₺ - 15.000₺',
    subServices: ['1+1 / 2+1 Ev Boyama', '3+1 / 4+1 Ev Boyama', 'Alçıpan & Asma Tavan', 'Duvar Kağıdı Kaplama', 'Rutubet & Küf Önleme'],
  },
  {
    id: '6',
    name: 'Mobilya & Marangoz',
    icon: 'construct',
    color: '#F472B6',
    priceRange: '450₺ - 2.500₺',
    subServices: ['Gardırop & Yatak Kurulumu', 'Mutfak Dolabı Tamir & Ray', 'TV Ünitesi Duvar Montajı', 'Ahşap Kapı & Kilit Ayarı', 'IKEA / Koçtaş Paket Kurulumu'],
  },
  {
    id: '7',
    name: 'Beyaz Eşya',
    icon: 'hardware-chip',
    color: '#818CF8',
    priceRange: '450₺ - 1.900₺',
    subServices: ['Çamaşır Makinesi Tamiri', 'Bulaşık Makinesi Arızası', 'Buzdolabı Soğutma & Motor', 'Ankastre Fırın & Ocak', 'Kurutma Makinesi Servisi'],
  },
  {
    id: '8',
    name: 'Nakliyat & Taşıma',
    icon: 'car',
    color: '#2DD4BF',
    priceRange: '1.500₺ - 14.000₺',
    badge: 'Sigortalı',
    subServices: ['Evden Eve Asansörlü Nakliyat', 'Parça Eşya & Koli Taşıma', 'Ofis & Büro Taşımacılığı', 'Şehirler Arası Nakliye', 'Eşya Paketleme & Montaj'],
  },
  {
    id: '9',
    name: 'Ev & Ofis Temizliği',
    icon: 'sparkles',
    color: '#22D3EE',
    priceRange: '1.200₺ - 4.500₺',
    subServices: ['Detaylı Ev Temizliği', 'İnşaat Sonrası Temizlik', 'Ofis & Mağaza Temizliği', 'Yerinde Koltuk & Yatak Yıkama', 'Dış Cephe & Cam Silme'],
  },
  {
    id: '10',
    name: 'Cam & Pimapen',
    icon: 'albums',
    color: '#60A5FA',
    priceRange: '400₺ - 2.400₺',
    subServices: ['Pimapen Fitil & Conta Değişimi', 'Çift Açılım & Menteşe Tamiri', 'Kırık Isıcam Değişimi', 'Pileli Sineklik Montajı', 'Cam Balkon Fitil & Tekerlek'],
  },
  {
    id: '11',
    name: 'Çatı & İzolasyon',
    icon: 'home',
    color: '#FBBF24',
    priceRange: '2.000₺ - 18.000₺',
    subServices: ['Çatı Akıntı & Kiremit Tamiri', 'Teras Su Yalıtımı', 'Oluk & Dere Temizliği', 'Mantolama & Isı Yalıtımı', 'Sandviç Panel & Membran'],
  },
  {
    id: '12',
    name: 'Fayans & Mermer',
    icon: 'grid',
    color: '#94A3B8',
    priceRange: '1.000₺ - 8.500₺',
    subServices: ['Banyo & Mutfak Fayans Döşeme', 'Derz Dolgu Yenileme', 'Mermer Tezgah & Basamak', 'Kırık Seramik Onarımı', 'Duşakabin Zemini İzolasyon'],
  },
  {
    id: '13',
    name: 'Güvenlik & Kamera',
    icon: 'videocam',
    color: '#38BDF8',
    priceRange: '1.500₺ - 9.000₺',
    subServices: ['Güvenlik Kamerası Kurulumu', 'Görüntülü Diafon Sistemi', 'Akıllı Alarm & Sensör', 'Otomatik Kepenk Tamiri', 'Bina Kartlı Geçiş Sistemi'],
  },
  {
    id: '14',
    name: 'Bahçe & Peyzaj',
    icon: 'leaf',
    color: '#4ADE80',
    priceRange: '800₺ - 6.000₺',
    subServices: ['Çim Biçme & Ağaç Budama', 'Otomatik Sulama Sistemi', 'Rulo Çim & Peyzaj Düzenleme', 'Bahçe İlaçlama & Gübreleme', 'Çit & Kamelya Montajı'],
  },
  {
    id: '15',
    name: 'Oto Tamir & Yol Yardım',
    icon: 'speedometer',
    color: '#F87171',
    priceRange: '500₺ - 4.000₺',
    badge: 'Yerinde Servis',
    subServices: ['Yerinde Akü Takviye & Değişim', 'Mobil Lastik Yol Yardım', 'Oto Çekici & Kurtarıcı', 'Periyodik Bakım & Yağ Değişimi', 'Oto Elektrik & Arıza Tespiti'],
  },
  {
    id: '16',
    name: 'Tadilat & Dekorasyon',
    icon: 'hammer',
    color: '#FB923C',
    priceRange: '2.500₺ - 35.000₺',
    subServices: ['Anahtar Teslim Banyo Tadilatı', 'Mutfak Yenileme', 'Laminat Parke Döşeme', 'Bölme Duvar & Kartonpiyer', 'Genel Ev Tamiratı'],
  },
];