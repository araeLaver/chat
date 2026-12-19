import {useEffect, useCallback} from 'react';
import {Alert, NativeModules} from 'react-native';
import type {FirebaseMessagingTypes} from '@react-native-firebase/messaging';
import {devicesApi} from '../api';
import {useAuthStore} from '../stores/authStore';

function getSafeMessagingModule(): any {
  if (!NativeModules?.RNFBAppModule || !NativeModules?.RNFBMessagingModule) {
    return null;
  }
  try {
    const mod = require('@react-native-firebase/messaging');
    return mod?.default || mod || null;
  } catch {
    return null;
  }
}

function getSafeMessaging(): any {
  try {
    const mod = getSafeMessagingModule();
    if (!mod) return null;
    return mod();
  } catch {
    return null;
  }
}

export function usePushNotification() {
  const {isAuthenticated} = useAuthStore();

  const requestPermission = useCallback(async () => {
    try {
      const mod = getSafeMessagingModule();
      const msg = getSafeMessaging();
      if (!mod || !msg) return false;
      const authStatus = await msg.requestPermission();
      const enabled =
        authStatus === mod.AuthorizationStatus?.AUTHORIZED ||
        authStatus === mod.AuthorizationStatus?.PROVISIONAL;

      if (!enabled) {
        console.log('Push notification permission denied');
        return false;
      }

      console.log('Push notification permission granted');
      return true;
    } catch (error) {
      console.log('Push notification skipped (Firebase not configured)');
      return false;
    }
  }, []);

  const getToken = useCallback(async (): Promise<string | null> => {
    try {
      const msg = getSafeMessaging();
      if (!msg) return null;
      const token = await msg.getToken();
      console.log('FCM Token:', token);
      return token;
    } catch (error) {
      console.log('FCM token skipped (Firebase not configured)');
      return null;
    }
  }, []);

  const registerDevice = useCallback(async () => {
    if (!isAuthenticated) return;

    const hasPermission = await requestPermission();
    if (!hasPermission) return;

    const token = await getToken();
    if (!token) return;

    try {
      await devicesApi.registerDevice(token);
      console.log('Device registered for push notifications');
    } catch (error) {
      console.error('Failed to register device:', error);
    }
  }, [isAuthenticated, requestPermission, getToken]);

  const unregisterDevice = useCallback(async () => {
    try {
      const token = await getToken();
      if (token) {
        await devicesApi.unregisterDevice(token);
        console.log('Device unregistered from push notifications');
      }
    } catch (error) {
      console.error('Failed to unregister device:', error);
    }
  }, [getToken]);

  // Handle foreground messages
  useEffect(() => {
    const msg = getSafeMessaging();
    if (!msg) return;
    const unsubscribe = msg.onMessage(
      async (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
        console.log('Foreground message:', remoteMessage);

        // Show local notification or in-app notification
        if (remoteMessage.notification) {
          Alert.alert(
            remoteMessage.notification.title || 'New Message',
            remoteMessage.notification.body || '',
          );
        }
      },
    );

    return unsubscribe;
  }, []);

  // Handle background/quit messages when app is opened
  useEffect(() => {
    const msg = getSafeMessaging();
    if (!msg) return;
    msg
      .getInitialNotification()
      .then((remoteMessage: FirebaseMessagingTypes.RemoteMessage | null) => {
        if (remoteMessage) {
          console.log(
            'App opened from quit state by notification:',
            remoteMessage,
          );
          handleNotificationNavigation(remoteMessage);
        }
      })
      .catch(() => {});

    const unsubscribe = msg.onNotificationOpenedApp(
      (remoteMessage: FirebaseMessagingTypes.RemoteMessage) => {
        console.log('App opened from background by notification:', remoteMessage);
        handleNotificationNavigation(remoteMessage);
      },
    );

    return unsubscribe;
  }, []);

  // Handle token refresh
  useEffect(() => {
    const msg = getSafeMessaging();
    if (!msg) return;
    const unsubscribe = msg.onTokenRefresh(async (newToken: string) => {
      console.log('FCM Token refreshed:', newToken);
      if (isAuthenticated) {
        try {
          await devicesApi.registerDevice(newToken);
        } catch (error) {
          console.error('Failed to register refreshed token:', error);
        }
      }
    });

    return unsubscribe;
  }, [isAuthenticated]);

  // Register device when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      registerDevice();
    }
  }, [isAuthenticated, registerDevice]);

  return {
    requestPermission,
    getToken,
    registerDevice,
    unregisterDevice,
  };
}

function handleNotificationNavigation(
  remoteMessage: FirebaseMessagingTypes.RemoteMessage,
) {
  const data = remoteMessage.data;
  if (data?.roomId) {
    // Navigate to the chat room
    // This would need to be handled by the navigation container
    console.log('Navigate to room:', data.roomId);
  }
}
