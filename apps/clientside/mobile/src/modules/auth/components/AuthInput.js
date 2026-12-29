import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

function EyeIcon({ hidden }) {
	return (
		<View style={styles.eyeWrap}>
			<View style={styles.eyeOutline}>
				<View style={styles.eyePupil} />
			</View>
			{hidden ? <View style={styles.eyeSlash} /> : null}
		</View>
	);
}

export default function AuthInput({
	label,
	value,
	onChangeText,
	placeholder,
	keyboardType = 'default',
	secureTextEntry = false,
	autoCapitalize = 'none',
	textContentType,
}) {
	const [passwordVisible, setPasswordVisible] = useState(false);
	const hidePassword = secureTextEntry && !passwordVisible;

	return (
		<View style={styles.field}>
			<Text style={styles.label}>{label}</Text>
			<View style={styles.inputWrap}>
				<TextInput
					accessibilityLabel={label}
					autoCapitalize={autoCapitalize}
					autoCorrect={false}
					keyboardType={keyboardType}
					placeholder={placeholder}
					placeholderTextColor="#8A958D"
					returnKeyType="next"
					secureTextEntry={hidePassword}
					style={[styles.input, secureTextEntry && styles.inputWithToggle]}
					textContentType={textContentType}
					value={value}
					onChangeText={onChangeText}
				/>
				{secureTextEntry ? (
					<Pressable
						accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
						accessibilityRole="button"
						hitSlop={8}
						style={styles.toggle}
						onPress={() => setPasswordVisible((visible) => !visible)}
					>
						<EyeIcon hidden={passwordVisible} />
					</Pressable>
				) : null}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	field: {
		gap: 6,
	},
	label: {
		color: '#0F172A',
		fontSize: 14,
		fontWeight: '700',
	},
	inputWrap: {
		position: 'relative',
		justifyContent: 'center',
	},
	input: {
		height: 48,
		borderWidth: 1,
		borderColor: '#94A3B8',
		borderRadius: 10,
		paddingHorizontal: 14,
		color: '#0F172A',
		backgroundColor: '#FFFFFF',
		fontSize: 15,
	},
	inputWithToggle: {
		paddingRight: 48,
	},
	toggle: {
		position: 'absolute',
		right: 6,
		width: 36,
		height: 36,
		alignItems: 'center',
		justifyContent: 'center',
	},
	eyeWrap: {
		width: 22,
		height: 22,
		alignItems: 'center',
		justifyContent: 'center',
	},
	eyeOutline: {
		width: 20,
		height: 12,
		borderWidth: 2,
		borderColor: '#475569',
		borderRadius: 10,
		alignItems: 'center',
		justifyContent: 'center',
	},
	eyePupil: {
		width: 6,
		height: 6,
		borderRadius: 3,
		backgroundColor: '#475569',
	},
	eyeSlash: {
		position: 'absolute',
		width: 22,
		height: 2,
		borderRadius: 1,
		backgroundColor: '#475569',
		transform: [{ rotate: '-42deg' }],
	},
});
