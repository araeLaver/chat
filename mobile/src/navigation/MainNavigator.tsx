import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {ChatListScreen} from '../screens/chat/ChatListScreen';
import {ChatRoomScreen} from '../screens/chat/ChatRoomScreen';
import {FriendsScreen} from '../screens/contacts/FriendsScreen';
import {SettingsScreen} from '../screens/settings/SettingsScreen';
import {Text, View} from 'react-native';

export type MainTabParamList = {
  ChatTab: undefined;
  FriendsTab: undefined;
  SettingsTab: undefined;
};

export type ChatStackParamList = {
  ChatList: undefined;
  ChatRoom: {roomId: string; roomName: string; phoneNumber?: string};
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const ChatStack = createNativeStackNavigator<ChatStackParamList>();

function ChatNavigator() {
  return (
    <ChatStack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#24A1DE',
        },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: {
          fontWeight: '700',
        },
      }}>
      <ChatStack.Screen
        name="ChatList"
        component={ChatListScreen}
        options={{title: 'BEAM'}}
      />
      <ChatStack.Screen
        name="ChatRoom"
        component={ChatRoomScreen}
        options={({route}) => ({title: route.params.roomName})}
      />
    </ChatStack.Navigator>
  );
}

function TabIcon({name}: {name: string; focused: boolean}) {
  const icons: Record<string, string> = {
    ChatTab: '💬',
    FriendsTab: '👥',
    SettingsTab: '⚙️',
  };

  return (
    <View style={{alignItems: 'center'}}>
      <Text style={{fontSize: 22}}>{icons[name]}</Text>
    </View>
  );
}

export function MainNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        tabBarIcon: ({focused}) => (
          <TabIcon name={route.name} focused={focused} />
        ),
        tabBarActiveTintColor: '#24A1DE',
        tabBarInactiveTintColor: '#7F91A4',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E4ECF2',
        },
        headerStyle: {
          backgroundColor: '#24A1DE',
        },
        headerTintColor: '#FFFFFF',
      })}>
      <Tab.Screen
        name="ChatTab"
        component={ChatNavigator}
        options={{headerShown: false, tabBarLabel: '채팅'}}
      />
      <Tab.Screen
        name="FriendsTab"
        component={FriendsScreen}
        options={{title: '연락처', tabBarLabel: '연락처'}}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{title: '설정', tabBarLabel: '설정'}}
      />
    </Tab.Navigator>
  );
}
