import { StyleSheet } from "react-native";

export const OTP_LENGTH = 6;

const otpStyles = StyleSheet.create({
  container: {
    backgroundColor: "transparent",
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
    marginTop: 8,
  },
  pinCodeContainer: {
    backgroundColor: "#9CA3AF",
    borderColor: "#9CA3AF",
    borderWidth: 1,
    borderRadius: 6,
    width: 45,
    height: 45,
    color: "#0F1115",
    fontSize: 16,
    textAlign: "center",
  },
  pinCodeText: {
    color: "#0F1115",
    fontSize: 18,
    fontWeight: "bold",
  },
  focusStick: {
    backgroundColor: "#9A2121",
  },
  activePinCodeContainer: {
    borderColor: "#9A2121",
    borderWidth: 1,
  },
  placeholderText: {
    color: "#9CA3AF",
  },
  filledPinCodeContainer: {
    backgroundColor: "#9CA3AF",
    borderColor: "#9CA3AF",
  },
  disabledPinCodeContainer: {
    backgroundColor: "#9CA3AF",
  },
});

// Dark boxes for the code entry inside the sign-in card. Six 40pt boxes fit a
// 360pt-wide phone inside the card and panel padding.
const authOtpStyles = StyleSheet.create({
  container: { width: "100%", flexDirection: "row", justifyContent: "space-between" },
  pinCodeContainer: {
    width: 40,
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#2A303B",
    backgroundColor: "#0F1115",
  },
  pinCodeText: { color: "#FFFFFF", fontSize: 22, fontFamily: "Montserrat-Bold" },
  focusStick: { backgroundColor: "#D4AF37" },
  activePinCodeContainer: { borderColor: "#D4AF37" },
  filledPinCodeContainer: { borderColor: "#4B5363" },
});

export const authOtpTheme = {
  containerStyle: authOtpStyles.container,
  pinCodeContainerStyle: authOtpStyles.pinCodeContainer,
  pinCodeTextStyle: authOtpStyles.pinCodeText,
  focusStickStyle: authOtpStyles.focusStick,
  focusedPinCodeContainerStyle: authOtpStyles.activePinCodeContainer,
  filledPinCodeContainerStyle: authOtpStyles.filledPinCodeContainer,
};

export const otpInputTheme = {
  containerStyle: otpStyles.container,
  pinCodeContainerStyle: otpStyles.pinCodeContainer,
  pinCodeTextStyle: otpStyles.pinCodeText,
  focusStickStyle: otpStyles.focusStick,
  focusedPinCodeContainerStyle: otpStyles.activePinCodeContainer,
  placeholderTextStyle: otpStyles.placeholderText,
  filledPinCodeContainerStyle: otpStyles.filledPinCodeContainer,
  disabledPinCodeContainerStyle: otpStyles.disabledPinCodeContainer,
};
