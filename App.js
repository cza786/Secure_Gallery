import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Provider as PaperProvider } from 'react-native-paper';
import LoginScreen from './src/screens/LoginScreen';
import SignupScreen from './src/screens/SignupScreen';
import HomeScreen from './src/screens/HomeScreen';
import AppLockScreen from './src/screens/AppLockScreen';
import GalleryScreen from './src/screens/GalleryScreen';
import FolderScreen from './src/screens/FolderScreen';
import DuplicatesScreen from './src/screens/DuplicatesScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ImageViewerScreen from './src/screens/ImageViewerScreen';
import FaceGroupScreen from './src/screens/FaceGroupScreen';
import SearchScreen from './src/screens/SearchScreen';
import SecureOpsScreen from './src/screens/SecureOpsScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <PaperProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Login"
          screenOptions={{
            headerStyle: {
              backgroundColor: '#1a1a1a',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }}
        >
          <Stack.Screen
            name="AppLock"
            component={AppLockScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Signup"
            component={SignupScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{
              title: 'Secure Gallery',
              headerLeft: null
            }}
          />
          <Stack.Screen
            name="Gallery"
            component={GalleryScreen}
            options={{ title: 'All Photos' }}
          />
          <Stack.Screen
            name="Folder"
            component={FolderScreen}
            options={({ route }) => ({ title: route.params?.folderName || 'Folder' })}
          />
          <Stack.Screen
            name="Duplicates"
            component={DuplicatesScreen}
            options={{ title: 'Duplicates' }}
          />
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{ title: 'Settings' }}
          />
          <Stack.Screen
            name="ImageViewer"
            component={ImageViewerScreen}
            options={{ title: 'Image' }}
          />
          <Stack.Screen
            name="FaceGroup"
            component={FaceGroupScreen}
            options={{ title: 'Face Groups' }}
          />
          <Stack.Screen
            name="Search"
            component={SearchScreen}
            options={{ title: 'Search' }}
          />
          <Stack.Screen
            name="SecureOps"
            component={SecureOpsScreen}
            options={{ title: 'Secure Operations' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
}
