import 'react-native-gesture-handler';
import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  Animated,
  Pressable,
  Platform,
  ScrollView,
  useWindowDimensions,
  Image,
  Linking
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { XMLParser } from 'fast-xml-parser';
import { Ionicons } from '@expo/vector-icons';
import RenderHtml from 'react-native-render-html';

interface RssItem {
  title: string;
  link: string;
  description?: string;
  pubDate: string;
}

const DR_RED = '#d32f2f';

// === HELPER ===
const timeSince = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + " år siden";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + " mdr siden";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + " dage siden";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + " timer siden";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + " min siden";
  return Math.floor(seconds) + " sekunder siden";
}

// === HOME SCREEN ===
const NewsCard = ({ item, navigation }: { item: RssItem, navigation: any }) => {
  const [scale] = useState(new Animated.Value(1));

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 20,
      bounciness: 4,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 4,
    }).start();
  };

  const onPress = () => {
    if (item.link) {
      navigation.navigate('Article', {
        url: item.link,
        title: item.title,
        date: item.pubDate
      });
    }
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
        <View style={styles.cardHeader}>
          <Text style={styles.timeText}>{timeSince(item.pubDate)}</Text>
          <div style={styles.badge}>
            <Text style={styles.badgeText}>Seneste</Text>
          </div>
        </View>
        <Text style={styles.title} numberOfLines={3}>{item.title}</Text>
        {item.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {typeof item.description === 'string' ? item.description.replace(/<[^>]+>/g, '').trim() : ''}
          </Text>
        ) : null}
        <View style={styles.cardFooter}>
          <Text style={styles.readMore}>LÆS MERE</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
};

// Error in previous code: Using <div> instead of <View> in NewsCard!
// Line 94 in previous version: <div style={styles.badge}>
// That's likely the compilation error on native!

function HomeScreen({ navigation }: { navigation: any }) {
  const [items, setItems] = useState<RssItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const fetchNews = async () => {
    try {
      const isWeb = Platform.OS === 'web';
      const drUrl = 'https://www.dr.dk/nyheder/service/feeds/allenyheder';
      const fetchUrl = isWeb
        ? `https://api.allorigins.win/raw?url=${encodeURIComponent(drUrl)}`
        : drUrl;

      const response = await fetch(fetchUrl);
      const xmlString = await response.text();
      const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });
      const parseResult = parser.parse(xmlString);

      let fetchedItems = parseResult?.rss?.channel?.item;
      if (!Array.isArray(fetchedItems)) {
        fetchedItems = fetchedItems ? [fetchedItems] : [];
      }
      setItems(fetchedItems);
    } catch (error) {
      console.error("Error fetching RSS:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchNews();
  }, []);

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />
        <ActivityIndicator size="large" color={DR_RED} />
        <Text style={styles.loadingText}>Henter seneste nyt...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>DR Nyheder</Text>
        <Text style={styles.headerSubtitle}>Danmarks Radio • Seneste Nyt</Text>
      </View>
      <FlatList
        data={items}
        contentContainerStyle={styles.listContent}
        keyExtractor={(item, index) => item.link || index.toString()}
        renderItem={({ item }) => <NewsCard item={item} navigation={navigation} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={DR_RED}
            colors={[DR_RED]}
            progressBackgroundColor="#1E1E1E"
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

// === ARTICLE SCREEN (FULLY NATIVE PARSING) ===
function ArticleScreen({ route }: { route: any }) {
  const { url, title, date } = route.params;
  const { width } = useWindowDimensions();
  const [content, setContent] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchArticleContent = async () => {
      try {
        console.log("Fetching article:", url);
        const isWeb = Platform.OS === 'web';
        const fetchUrl = isWeb
          ? `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`
          : url;

        const response = await fetch(fetchUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          }
        });
        const html = await response.text();
        console.log("HTML fetched, length:", html.length);

        let articleBody = "";

        // Revised extraction logic - we look for the main content block
        // Standard DR articles: hydra-article-body
        // Short news items: hydra-latest-news-page-short-news-article__body
        // General: dre-article-body
        const bodyPatterns = [
          /<div[^>]+class="[^"]*hydra-article-body[^"]*"[^>]*>([\s\S]*?)<\/div>/,
          /<div[^>]+class="[^"]*hydra-latest-news-page-short-news-article__body[^"]*"[^>]*>([\s\S]*?)<\/div>/,
          /<div[^>]+class="[^"]*dre-article-body[^"]*"[^>]*>([\s\S]*?)<\/div>/,
          /<article[^>]*>([\s\S]*?)<\/article>/
        ];

        for (const pattern of bodyPatterns) {
          const match = html.match(pattern);
          if (match && match[1] && match[1].trim().length > 100) {
            articleBody = match[1];
            console.log("Matched body pattern, length:", articleBody.length);
            break;
          }
        }

        // If we still have no body, look for paragraphs as a desperate fallback
        if (!articleBody) {
          const pMatches = html.match(/<p[^>]*>[\s\S]*?<\/p>/g);
          if (pMatches && pMatches.length > 3) {
            articleBody = pMatches.join('\n');
            console.log("Fallback to paragraph matches, length:", articleBody.length);
          }
        }

        const ogImageMatch = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]*)"/) ||
          html.match(/<meta[^>]+content="([^"]*)"[^>]+property="og:image"/) ||
          html.match(/<meta[^>]+name="twitter:image"[^>]+content="([^"]*)"/);

        if (articleBody) {
          // Clean the HTML without breaking it entirely
          let articleHtml = articleBody
            .replace(/<script[\s\S]*?<\/script>/g, '')
            .replace(/<style[\s\S]*?<\/style>/g, '')
            .replace(/<aside[\s\S]*?<\/aside>/g, '')
            .replace(/<button[\s\S]*?<\/button>/g, '')
            .replace(/<nav[\s\S]*?<\/nav>/g, '')
            .replace(/<header[\s\S]*?<\/header>/g, '')
            .replace(/<footer[\s\S]*?<\/footer>/g, '');

          setContent(articleHtml);
        } else {
          console.log("Failed to extract any article body");
          setContent("<p style='color:white;text-align:center;'>Indholdet kunne ikke indlæses direkte. Vi beklager ulejligheden.</p>");
        }

        if (ogImageMatch && ogImageMatch[1]) {
          setImageUrl(ogImageMatch[1]);
        }
      } catch (error) {
        console.error("Error fetching article:", error);
        setContent("<p style='color:white;'>Der skete en fejl under hentning af artiklen.</p>");
      } finally {
        setLoading(false);
      }
    };

    fetchArticleContent();
  }, [url]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={DR_RED} />
        <Text style={{ color: '#888', marginTop: 10 }}>Henter artikel...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.articleScroll} showsVerticalScrollIndicator={false}>
      {imageUrl && (
        <Image source={{ uri: imageUrl }} style={styles.articleImage} />
      )}
      <View style={styles.articleContent}>
        <Text style={styles.articleTime}>{date}</Text>
        <Text style={styles.articleTitle}>{title}</Text>
        <View style={styles.divider} />
        {content && (
          <RenderHtml
            contentWidth={width - 40}
            source={{ html: content }}
            tagsStyles={{
              p: { color: '#BBBBBB', fontSize: 18, lineHeight: 28, marginBottom: 20 },
              h2: { color: '#FFFFFF', fontSize: 24, fontWeight: 'bold', marginTop: 30, marginBottom: 15 },
              h3: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold', marginTop: 25, marginBottom: 10 },
              ul: { color: '#BBBBBB' },
              li: { color: '#BBBBBB', fontSize: 17, marginBottom: 12 }
            }}
          />
        )}
        <Pressable
          style={styles.webButton}
          onPress={() => Linking.openURL(url)}
        >
          <Ionicons name="globe-outline" size={20} color={DR_RED} style={{ marginRight: 8 }} />
          <Text style={styles.webButtonText}>LÆS ORIGINALE ARTIKEL PÅ DR.DK</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

// === APP NAVIGATOR ===
const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <Stack.Navigator
          id="Root"
          screenOptions={{
            headerStyle: {
              backgroundColor: '#0f0f0f',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
            headerShadowVisible: false,
          }}
        >
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Article"
            component={ArticleScreen}
            options={({ route, navigation }: any) => ({
              title: '',
              headerBackTitleVisible: false,
              headerStyle: {
                backgroundColor: '#0f0f0f',
              },
              headerLeft: () => (
                <Pressable onPress={() => navigation.goBack()} style={{ padding: 10 }}>
                  <Ionicons name="arrow-back" size={28} color="#fff" />
                </Pressable>
              ),
            })}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    backgroundColor: '#0f0f0f',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#888',
    marginTop: 16,
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  header: {
    paddingHorizontal: 22,
    paddingTop: 50,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    backgroundColor: '#0f0f0f',
    zIndex: 10,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1.2,
  },
  headerSubtitle: {
    color: '#888',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  listContent: {
    padding: 18,
    paddingBottom: 60,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 22,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  timeText: {
    color: '#777777',
    fontSize: 12,
    fontWeight: '600',
  },
  badge: {
    backgroundColor: 'rgba(211, 47, 47, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeText: {
    color: DR_RED,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '700',
    lineHeight: 28,
    marginBottom: 12,
    letterSpacing: -0.4,
  },
  description: {
    color: '#999999',
    fontSize: 15,
    lineHeight: 23,
    marginBottom: 18,
  },
  cardFooter: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
  },
  readMore: {
    color: DR_RED,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 1,
  },
  articleScroll: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  articleImage: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  articleContent: {
    padding: 20,
  },
  articleTime: {
    color: '#777',
    fontSize: 14,
    marginBottom: 10,
    fontWeight: '600',
  },
  articleTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
    lineHeight: 36,
    marginBottom: 20,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 25,
  },
  webButton: {
    marginTop: 40,
    marginBottom: 60,
    backgroundColor: 'rgba(211, 47, 47, 0.08)',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(211, 47, 47, 0.2)',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  webButtonText: {
    color: DR_RED,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  }
});
