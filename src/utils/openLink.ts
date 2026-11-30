import { Linking } from 'react-native';
import Toast from 'react-native-toast-message';
import { triggerHaptic } from '@/utils/vibration';

const showError = (reason: string) => {
  Toast.show({ type: 'error', text1: 'Unable to open', text2: reason });
};

// Open the link straight away. Linking.canOpenURL answers false on Android 11+ for tel:,
// mailto: and many app links unless each is declared in the manifest, which made working
// links look broken, so only report a problem when opening actually fails.
const openLink = async (url: string) => {
  triggerHaptic('light');
  if (!url) return;

  try {
    await Linking.openURL(url);
  } catch (error: any) {
    showError(error?.message ? 'No app available to handle this link' : 'Please try again later');
  }
};

export default openLink;
