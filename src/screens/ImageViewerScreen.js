import React from 'react';
import { View, Text, Image, StyleSheet, Button, ScrollView } from 'react-native';

export default function ImageViewerScreen({ route, navigation }) {
  const { uri, faces = 0 } = route.params || {};

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ alignItems: 'center' }}>
      {uri ? (
        <Image source={{ uri }} style={styles.image} resizeMode="contain" />
      ) : (
        <View style={styles.placeholder}><Text style={{ color: '#fff' }}>No image</Text></View>
      )}
      <View style={styles.info}>
        <Text style={styles.text}>AI: {aiResult ? `${aiResult.prediction} (${Number(aiResult.confidence).toFixed(1)}%)` : 'Unknown'}</Text>
        <Text style={styles.text}>Faces detected: {faces}</Text>
      </View>
      <View style={{ height: 12 }} />
      <View style={{ flexDirection: 'row' }}>
        <Button title="Share" onPress={() => { /* TODO: implement share */ }} />
        <View style={{ width: 12 }} />
        <Button title="Delete" color="#c00" onPress={() => { /* TODO: implement delete */ }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  image: { width: '100%', height: 500, backgroundColor: '#000' },
  placeholder: { width: '100%', height: 500, justifyContent: 'center', alignItems: 'center' },
  info: { padding: 12 },
  text: { color: '#fff', marginBottom: 6 },
});
