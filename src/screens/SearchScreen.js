import React, { useState } from 'react';
import { View, TextInput, Button, FlatList, Text, Image, StyleSheet } from 'react-native';

export default function SearchScreen({ navigation }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  const runSearch = () => {
    // TODO: implement search over local metadata/AsyncStorage
    // Placeholder: clear results
    setResults([]);
  };

  return (
    <View style={styles.container}>
      <TextInput
        placeholder="Search filename, tags..."
        value={query}
        onChangeText={setQuery}
        style={styles.input}
      />
      <Button title="Search" onPress={runSearch} />

      <FlatList
        data={results}
        keyExtractor={(i, idx) => `${idx}`}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Image source={{ uri: item.uri }} style={styles.thumb} />
            <Text style={{ color: '#fff' }}>{item.title || 'Image'}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={{ color: '#888', padding: 12 }}>No results</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12, backgroundColor: '#121212' },
  input: { backgroundColor: '#fff', padding: 8, borderRadius: 6, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  thumb: { width: 56, height: 56, marginRight: 12 }
});
