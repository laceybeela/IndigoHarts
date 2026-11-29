import { useEffect } from 'react';
import { Redirect } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useAuth } from '@indigo-harts/hooks';

export default function IndexScreen() {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  if (isLoading) {
    // Keep returning null while loading — the native splash screen stays visible
    return null;
  }

  if (user) {
    return <Redirect href="/(app)/jobs" />;
  }

  return <Redirect href="/(auth)/login" />;
}
