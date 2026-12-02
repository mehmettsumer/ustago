import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WelcomeScreen() {
  const router = useRouter();

  // Hologram Dönüş & Nefes Alma Animasyonları
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 9000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 2400,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 2400,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const reverseSpin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });

  const glowOpacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0.95],
  });

  return (
    <LinearGradient colors={['#060913', '#0F172A', '#1E1B4B']} style={styles.gradientBg}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.container}>
        {/* Arka Plan Hologram Işık Küreleri */}
        <Animated.View style={[styles.ambientOrbTop, { opacity: glowOpacity }]} />
        <Animated.View style={[styles.ambientOrbBottom, { opacity: glowOpacity }]} />

        <View style={styles.content}>
          {/* HOLOGRAM MERKEZİ */}
          <View style={styles.hologramStage}>
            {/* Dış Dönen Prizmatik Hologram Halkası */}
            <Animated.View
              style={[
                styles.holoOuterRing,
                { transform: [{ rotate: spin }, { scale: pulseAnim }] },
              ]}
            >
              <LinearGradient
                colors={['#38BDF8', '#A855F7', '#F97316', '#38BDF8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.holoRingGradient}
              />
            </Animated.View>

            {/* İç Ters Dönen Neon Halka */}
            <Animated.View
              style={[
                styles.holoInnerRing,
                { transform: [{ rotate: reverseSpin }] },
              ]}
            />

            {/* Merkez Cam Kalkan */}
            <LinearGradient
              colors={['rgba(56,189,248,0.25)', 'rgba(168,85,247,0.2)', 'rgba(249,115,22,0.25)']}
              style={styles.holoCore}
            >
              <Ionicons name="shield-checkmark" size={44} color="#38BDF8" />
            </LinearGradient>

            <Text style={styles.brandTitle}>
              Usta<Text style={{ color: '#F97316' }}>Go</Text>
            </Text>

            <LinearGradient
              colors={['rgba(56,189,248,0.18)', 'rgba(249,115,22,0.18)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.holoBadge}
            >
              <Ionicons name="sparkles" size={13} color="#38BDF8" />
              <Text style={styles.holoBadgeText}>GÜVEN EN BÜYÜK SERMAYEDİR</Text>
            </LinearGradient>
          </View>

          {/* Başlık */}
          <View style={styles.heroTextBox}>
            <Text style={styles.heroHeading}>
              İşlerinizi Güvenle Yapıyoruz,{'\n'}
              <Text style={{ color: '#38BDF8' }}>Doğru Ustaya Anında Ulaşın.</Text>
            </Text>
            <Text style={styles.heroSub}>
              81 ilde onaylı esnaf dükkanlarını keşfedin, yaptıkları işlerin fotoğraflarını görün,
              canlı destek ve doğrudan iletişimle işinizi çözün.
            </Text>
          </View>

          {/* Parlayan Cam Giriş Kartları */}
          <View style={styles.cardsWrapper}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => router.push({ pathname: '/auth' as any, params: { role: 'customer' } })}
            >
              <LinearGradient
                colors={['#F97316', '#EA580C', '#C2410C']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.glowActionCard}
              >
                <View style={styles.cardIconGlass}>
                  <Ionicons name="search" size={24} color="#FFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitleWhite}>Müşteri Girişi</Text>
                  <Text style={styles.cardSubWhite}>
                    Mahallendeki onaylı usta dükkanlarını keşfet
                  </Text>
                </View>
                <Ionicons name="arrow-forward-circle" size={30} color="#FFF" />
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => router.push({ pathname: '/auth' as any, params: { role: 'master' } })}
            >
              <LinearGradient
                colors={['rgba(30,41,59,0.95)', 'rgba(15,23,42,0.98)']}
                style={styles.glassMasterCard}
              >
                <View style={[styles.cardIconGlass, { backgroundColor: 'rgba(56,189,248,0.18)' }]}>
                  <Ionicons name="storefront" size={24} color="#38BDF8" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitleWhite}>Esnaf / Usta Dükkan Girişi</Text>
                  <Text style={[styles.cardSubWhite, { color: '#94A3B8' }]}>
                    Dükkanını yönet, portföyünü sergile, müşterilerine ulaş
                  </Text>
                </View>
                <Ionicons name="arrow-forward-circle" size={30} color="#38BDF8" />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerNote}>
            ✦ Hologram Doğrulamalı Esnaf & Müşteri Ekosistemi • 81 İl
          </Text>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientBg: { flex: 1 },
  container: { flex: 1 },
  ambientOrbTop: {
    position: 'absolute',
    top: -60,
    right: -50,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
  },
  ambientOrbBottom: {
    position: 'absolute',
    bottom: -70,
    left: -60,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(249, 115, 22, 0.14)',
  },
  content: { flex: 1, padding: 24, justifyContent: 'space-between' },
  hologramStage: { alignItems: 'center', marginTop: 12 },
  holoOuterRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  holoRingGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 56,
  },
  holoInnerRing: {
    position: 'absolute',
    top: 8,
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: '#38BDF8',
    borderStyle: 'dashed',
  },
  holoCore: {
    position: 'absolute',
    top: 14,
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#0B1120',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.5)',
  },
  brandTitle: {
    fontSize: 38,
    fontWeight: '900',
    color: '#FFF',
    letterSpacing: -0.8,
  },
  holoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.35)',
    gap: 6,
    marginTop: 8,
  },
  holoBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#E0F2FE',
    letterSpacing: 0.8,
  },
  heroTextBox: { alignItems: 'center', paddingHorizontal: 4 },
  heroHeading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFF',
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: 8,
  },
  heroSub: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
  cardsWrapper: { gap: 14 },
  glowActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    padding: 18,
    gap: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  glassMasterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    padding: 18,
    gap: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(56,189,248,0.4)',
  },
  cardIconGlass: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitleWhite: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  cardSubWhite: { fontSize: 12, color: '#FFEDD5', marginTop: 2 },
  footerNote: { fontSize: 11, color: '#64748B', textAlign: 'center', fontWeight: '600' },
});