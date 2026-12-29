import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { loginUser } from '../api/auth.api';
import { requestEmployeeLocationAccess } from '../../clients/location.service';
import AuthInput from './AuthInput';

export default function LoginForm({ onSuccess }) {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [rememberMe, setRememberMe] = useState(false);
	const [message, setMessage] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleSubmit = async () => {
		if (!email.trim() || !password) {
			setMessage('Enter your email and password to continue.');
			return;
		}

		if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
			setMessage('Enter a valid email address.');
			return;
		}

		setIsSubmitting(true);
		setMessage('');

		try {
			const data = await loginUser(email.trim(), password, rememberMe);
			setPassword('');
			try {
				await requestEmployeeLocationAccess();
			} catch {
				// Visit start will ask again if location is still unavailable.
			}
			onSuccess?.(data.employee);
		} catch (error) {
			setMessage(error.message || 'Unable to sign in. Try again.');
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<View style={styles.form}>
			<AuthInput
				autoCapitalize="none"
				keyboardType="email-address"
				label="Email address"
				placeholder="name@company.com"
				textContentType="emailAddress"
				value={email}
				onChangeText={(value) => {
					setEmail(value);
					setMessage('');
				}}
			/>
			<AuthInput
				label="Password"
				placeholder="Enter your password"
				secureTextEntry
				textContentType="password"
				value={password}
				onChangeText={(value) => {
					setPassword(value);
					setMessage('');
				}}
			/>
			<View style={styles.optionsRow}>
				<Pressable
					accessibilityRole="checkbox"
					accessibilityState={{ checked: rememberMe }}
					style={styles.rememberButton}
					onPress={() => setRememberMe((checked) => !checked)}
				>
					<View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
						{rememberMe ? <Text style={styles.checkmark}>✓</Text> : null}
					</View>
					<Text style={styles.rememberText}>Remember me</Text>
				</Pressable>
				<Pressable
					accessibilityRole="button"
					onPress={() => setMessage('Password recovery will be available soon.')}
				>
					<Text style={styles.forgotText}>Forgot password?</Text>
				</Pressable>
			</View>
			{message ? <Text style={styles.message}>{message}</Text> : null}
			<Pressable
				accessibilityRole="button"
				disabled={isSubmitting}
				style={({ pressed }) => [
					styles.submitButton,
					pressed && styles.pressed,
					isSubmitting && styles.disabled,
				]}
				onPress={handleSubmit}
			>
				<Text style={styles.submitText}>{isSubmitting ? 'Signing in...' : 'Sign in'}</Text>
			</Pressable>
		</View>
	);
}

const styles = StyleSheet.create({
	form: {
		gap: 18,
	},
	optionsRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginTop: -4,
		marginBottom: 6,
	},
	rememberButton: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		minHeight: 24,
	},
	checkbox: {
		width: 18,
		height: 18,
		borderWidth: 1,
		borderColor: '#94A3B8',
		borderRadius: 4,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#FFFFFF',
	},
	checkboxChecked: {
		borderColor: '#1D4ED8',
		backgroundColor: '#1D4ED8',
	},
	checkmark: {
		color: '#FFFFFF',
		fontSize: 12,
		lineHeight: 14,
		fontWeight: '700',
	},
	rememberText: {
		color: '#475569',
		fontSize: 14,
	},
	forgotText: {
		color: '#1D4ED8',
		fontSize: 14,
		fontWeight: '700',
	},
	message: {
		color: '#B45309',
		fontSize: 13,
		lineHeight: 18,
		marginTop: -8,
	},
	submitButton: {
		height: 50,
		borderRadius: 10,
		backgroundColor: '#1D4ED8',
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 6,
	},
	pressed: {
		opacity: 0.86,
	},
	disabled: {
		opacity: 0.75,
	},
	submitText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '600',
	},
});
