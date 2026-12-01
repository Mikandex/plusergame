import Ionicons from '@expo/vector-icons/Ionicons';
import React, { forwardRef, useState } from 'react';
import { Pressable, Text, TextInput, TextInputProps, View } from 'react-native';

export const AUTH_COLORS = {
  field: '#161A21',
  border: '#2A303B',
  focus: '#D4AF37',
  error: '#F87171',
  text: '#FFFFFF',
  muted: '#8A93A3',
  placeholder: '#5E6676',
};

/** What a ref on AuthField points at, so screens can call focus() on the next field. */
export type AuthFieldRef = React.ComponentRef<typeof TextInput>;

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Fixed text shown before the input, e.g. a country code. */
  prefix?: string;
  optional?: boolean;
  error?: string;
  hint?: string;
  secure?: boolean;
  containerClassName?: string;
};

/**
 * Text field for the sign-in screens: label above, icon and optional prefix inside, and
 * the error under the field instead of a toast. The input has a fixed height and no
 * vertical padding so Montserrat sits in the middle on iOS and Android alike.
 */
const AuthField = forwardRef<AuthFieldRef, Props>(function AuthField(
  { label, icon, prefix, optional, error, hint, secure, containerClassName, onFocus, onBlur, ...input },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const borderColor = error ? AUTH_COLORS.error : focused ? AUTH_COLORS.focus : AUTH_COLORS.border;
  const iconColor = error ? AUTH_COLORS.error : focused ? AUTH_COLORS.focus : AUTH_COLORS.muted;

  return (
    <View className={containerClassName}>
      <View className="mb-2 flex-row items-center justify-between">
        <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 13, color: '#D1D5DB', letterSpacing: 0.2 }}>{label}</Text>
        {optional ? <Text style={{ fontFamily: 'Montserrat-Regular', fontSize: 12, color: AUTH_COLORS.muted }}>Optional</Text> : null}
      </View>

      <View
        style={{
          height: 56,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor,
          backgroundColor: AUTH_COLORS.field,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
          gap: 10,
        }}
      >
        {icon ? <Ionicons name={icon} size={20} color={iconColor} /> : null}
        {prefix ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 16, color: AUTH_COLORS.text }}>{prefix}</Text>
            <View style={{ width: 1, height: 22, backgroundColor: AUTH_COLORS.border }} />
          </View>
        ) : null}
        <TextInput
          ref={ref}
          {...input}
          secureTextEntry={secure && !visible}
          placeholderTextColor={AUTH_COLORS.placeholder}
          selectionColor={AUTH_COLORS.focus}
          cursorColor={AUTH_COLORS.focus}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={{
            flex: 1,
            height: '100%',
            paddingVertical: 0,
            fontFamily: 'Montserrat-Medium',
            fontSize: 16,
            color: AUTH_COLORS.text,
            includeFontPadding: false,
            textAlignVertical: 'center',
          }}
        />
        {secure ? (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={AUTH_COLORS.muted} />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <View className="mt-1.5 flex-row items-center gap-1">
          <Ionicons name="alert-circle" size={14} color={AUTH_COLORS.error} />
          <Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 12.5, color: AUTH_COLORS.error, flex: 1 }}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={{ marginTop: 6, fontFamily: 'Montserrat-Regular', fontSize: 12.5, color: AUTH_COLORS.muted }}>{hint}</Text>
      ) : null}
    </View>
  );
});

export default AuthField;
