import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { auth, db } from '../../constants/firebase';
import { Colors } from '../../constants/Theme';

export default function TabLayout() {
  const [role, setRole] = useState<'customer' | 'master' | null>(null);
  const router = useRouter();

  useEffect(() => {
    const fetchRole = async () => {
      const user = auth.currentUser;
      if (user) {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists() && snap.data().role === 'master') {
          setRole('master');
          router.replace('/(tabs)/master-jobs' as any);
        } else {
          setRole('customer');
        }
      }
    };
    fetchRole();
  }, []);

  if (!role) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#F97316',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          backgroundColor: '#090D16',
          borderTopColor: '#1E293B',
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Keşfet',
          href: role === 'customer' ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="compass" size={size} color={color as any} />
          ),
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: 'Mesajlarım',
          href: role === 'customer' ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="chatbubbles" size={size} color={color as any} />
          ),
        }}
      />
      <Tabs.Screen
        name="master-jobs"
        options={{
          title: 'Dükkan Paneli',
          href: role === 'master' ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="storefront" size={size} color={color as any} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profilim',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-circle" size={size} color={color as any} />
          ),
        }}
      />
    </Tabs>
  );
}