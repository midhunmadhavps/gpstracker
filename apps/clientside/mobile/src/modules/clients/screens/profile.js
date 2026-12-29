import { useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { logoutUser } from '../../auth/api/auth.api';

export default function ProfileScreen({ employee, onLogout }) {
	const [message, setMessage] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleLogout = async () => {
		setIsSubmitting(true);
		setMessage('');

		try {
			await logoutUser();
			onLogout?.();
		} catch (error) {
			setMessage(error.message || 'Unable to sign out. Try again.');
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<SafeAreaView style={styles.safeArea}>
			<View style={styles.content}>
				<Text style={styles.title}>Profile</Text>
				<View style={styles.card}>
					<Text style={styles.name}>{employee?.name || 'Signed in'}</Text>
					<Text style={styles.email}>{employee?.email}</Text>
					{employee?.categoryName ? (
						<Text style={styles.role}>{employee.categoryName}</Text>
					) : null}
				</View>
				{message ? <Text style={styles.message}>{message}</Text> : null}
				<Pressable
					accessibilityRole="button"
					disabled={isSubmitting}
					style={({ pressed }) => [styles.button, pressed && styles.pressed]}
					onPress={handleLogout}
				>
					<Text style={styles.buttonText}>{isSubmitting ? 'Signing out...' : 'Sign out'}</Text>
				</Pressable>
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		flex: 1,
		backgroundColor: '#F4F7FB',
	},
	content: {
		paddingHorizontal: 20,
		paddingTop: 24,
	},
	title: {
		color: '#0F172A',
		fontSize: 28,
		fontWeight: '700',
		marginBottom: 18,
	},
	card: {
		backgroundColor: '#FFFFFF',
		borderRadius: 18,
		padding: 18,
	},
	name: {
		color: '#0F172A',
		fontSize: 20,
		fontWeight: '700',
	},
	email: {
		marginTop: 6,
		color: '#64748B',
	},
	role: {
		marginTop: 8,
		color: '#1D4ED8',
		fontWeight: '700',
	},
	message: {
		marginTop: 16,
		color: '#B45309',
	},
	button: {
		marginTop: 24,
		height: 50,
		borderRadius: 14,
		backgroundColor: '#1D4ED8',
		alignItems: 'center',
		justifyContent: 'center',
	},
	buttonText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '700',
	},
	pressed: {
		opacity: 0.86,
	},
});
