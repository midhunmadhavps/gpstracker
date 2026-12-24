import { useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { logoutUser } from '../../auth/api/auth.api';

export default function HomeScreen({ employee, onLogout }) {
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
			<View style={styles.screen}>
				<View style={styles.hero}>
					<Text style={styles.brandName}>DJ SOLUTIONS</Text>
					<Text style={styles.heroTitle}>Home</Text>
				</View>
				<View style={styles.body}>
					<Text style={styles.title}>
						{employee?.name ? `Hello, ${employee.name}` : 'Hello'}
					</Text>
					<Text style={styles.subtitle}>{employee?.email}</Text>
					{employee?.categoryName ? (
						<Text style={styles.category}>{employee.categoryName}</Text>
					) : null}
					{message ? <Text style={styles.message}>{message}</Text> : null}
					<Pressable
						accessibilityRole="button"
						disabled={isSubmitting}
						style={({ pressed }) => [styles.button, pressed && styles.pressed]}
						onPress={handleLogout}
					>
						<Text style={styles.buttonText}>
							{isSubmitting ? 'Signing out...' : 'Sign out'}
						</Text>
					</Pressable>
				</View>
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		flex: 1,
		backgroundColor: '#1D4ED8',
	},
	screen: {
		width: '100%',
		maxWidth: 430,
		alignSelf: 'center',
		flex: 1,
		backgroundColor: '#FFFFFF',
	},
	hero: {
		height: 220,
		paddingHorizontal: 28,
		paddingTop: 48,
		backgroundColor: '#1D4ED8',
		borderBottomLeftRadius: 32,
		borderBottomRightRadius: 32,
	},
	brandName: {
		color: '#FFFFFF',
		fontSize: 20,
		fontWeight: '700',
	},
	heroTitle: {
		marginTop: 36,
		color: '#FFFFFF',
		fontSize: 32,
		fontWeight: '700',
	},
	body: {
		paddingHorizontal: 28,
		paddingTop: 32,
	},
	title: {
		color: '#0F172A',
		fontSize: 28,
		fontWeight: '700',
	},
	subtitle: {
		marginTop: 8,
		color: '#475569',
		fontSize: 16,
	},
	category: {
		marginTop: 8,
		color: '#1D4ED8',
		fontSize: 15,
		fontWeight: '700',
	},
	message: {
		marginTop: 16,
		color: '#B45309',
		fontSize: 13,
	},
	button: {
		height: 50,
		marginTop: 28,
		borderRadius: 10,
		backgroundColor: '#1D4ED8',
		alignItems: 'center',
		justifyContent: 'center',
	},
	buttonText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '600',
	},
	pressed: {
		opacity: 0.86,
	},
});
