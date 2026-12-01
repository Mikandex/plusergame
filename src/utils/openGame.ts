import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { GAME_DETAILS, type GameKey } from '@/constants/data';

// The intro page (GameDetails) is shown the first time a player opens each game. After
// they tap Play Now once, the game card opens the game directly; the ? button in every
// game still shows the rules.
const KEY = 'seenGameIntros';
let seen: Set<string> | null = null;

async function loadSeen(): Promise<Set<string>> {
  if (seen) return seen;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    seen = new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    seen = new Set();
  }
  return seen;
}

export async function markGameIntroSeen(gameKey: string) {
  const s = await loadSeen();
  if (s.has(gameKey)) return;
  s.add(gameKey);
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify([...s]));
  } catch {
    /* storage unavailable: the intro shows again next time, which is harmless */
  }
}

const gameKeyFromRoute = (route: string) => /[?&]gameKey=([^&]+)/.exec(route)?.[1];

/** Opens a game from a card: the intro the first time, the game itself after that. */
export async function openGame(route: string) {
  const key = gameKeyFromRoute(route);
  const detail = key ? GAME_DETAILS[key as GameKey] : undefined;
  if (key && detail && (await loadSeen()).has(key)) {
    router.push(`/(protected)/(routes)/${detail.route}` as never);
    return;
  }
  router.push(route as never);
}
