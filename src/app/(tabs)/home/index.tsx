import { useAuthStore } from '@/store/AuthStore';
import HomeScreen from '@/screens/home/HomeScreen';

export default function index() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return <HomeScreen authed={isAuthenticated} />;
}
