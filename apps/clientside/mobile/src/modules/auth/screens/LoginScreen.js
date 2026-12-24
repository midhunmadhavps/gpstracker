import { useEffect, useState } from 'react';
import {
	KeyboardAvoidingView,
	Platform,
	Pressable,
	SafeAreaView,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';
import { getCurrentEmployee, logoutUser } from '../api/auth.api';
import LoginForm from '../components/LoginForm';

export default function LoginScreen() {
	const [employee, setEmployee] = useState(null);
	const [message, setMessage] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		let isMounted = true;

		getCurrentEmployee()
			.then((data) => {
				if (isMounted && data?.employee) {
					setEmployee(data.employee);
				}
			})
			.catch(() => {});

		return () => {
			isMounted = false;
		};
	}, []);

	const handleLogout = async () => {
		setIsSubmitting(true);
		setMessage('');

		try {
			await logoutUser();
			setEmployee(null);
		} catch (error) {
			setMessage(error.message || 'Unable to sign out. Try again.');
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<SafeAreaView style={styles.safeArea}>
			<KeyboardAvoidingView
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
				style={styles.keyboardView}
			>
				<ScrollView
					contentContainerStyle={styles.content}
					keyboardShouldPersistTaps="handled"
					showsVerticalScrollIndicator={false}
				>
					<View style={styles.screen}>
						<View style={styles.hero}>
							<View style={styles.brandRow}>
								<View style={styles.brandMark}>
									<View style={styles.peopleIcon}>
										<View style={styles.personHead} />
										<View style={styles.personBody} />
										<View style={styles.personHeadSide} />
										<View style={styles.personBodySide} />
									</View>
								</View>
								<Text style={styles.brandName}>DJ SOLUTIONS</Text>
							</View>
							<Text style={styles.heroTitle}>
								{employee ? 'You are signed in' : 'Sign in to continue'}
							</Text>
						</View>

						<View style={styles.body}>
							{employee ? (
								<View style={styles.heading}>
									<Text style={styles.title}>Welcome back</Text>
									<Text style={styles.subtitle}>
										{employee.name ? `${employee.name} · ` : ''}
										{employee.email}
									</Text>
									{message ? <Text style={styles.message}>{message}</Text> : null}
									<Pressable
										accessibilityRole="button"
										disabled={isSubmitting}
										style={({ pressed }) => [
											styles.logoutButton,
											pressed && styles.pressed,
										]}
										onPress={handleLogout}
									>
										<Text style={styles.logoutText}>
											{isSubmitting ? 'Signing out...' : 'Sign out'}
										</Text>
									</Pressable>
								</View>
							) : (
								<>
									<View style={styles.heading}>
										<Text style={styles.title}>Welcome back</Text>
										<Text style={styles.subtitle}>Sign in to your admin account</Text>
									</View>
									<LoginForm onSuccess={setEmployee} />
								</>
							)}
						</View>
					</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		flex: 1,
		backgroundColor: '#1D4ED8',
	},
	keyboardView: {
		flex: 1,
	},
	content: {
		flexGrow: 1,
		backgroundColor: '#FFFFFF',
	},
	screen: {
		width: '100%',
		maxWidth: 430,
		alignSelf: 'center',
		flex: 1,
		backgroundColor: '#FFFFFF',
	},
	hero: {
		height: 260,
		paddingHorizontal: 28,
		paddingTop: 48,
		backgroundColor: '#1D4ED8',
		borderBottomLeftRadius: 32,
		borderBottomRightRadius: 32,
	},
	brandRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
	},
	brandMark: {
		width: 36,
		height: 36,
		borderRadius: 10,
		backgroundColor: '#FFFFFF',
		alignItems: 'center',
		justifyContent: 'center',
	},
	peopleIcon: {
		width: 21,
		height: 21,
		position: 'relative',
	},
	personHead: {
		position: 'absolute',
		top: 1,
		left: 3,
		width: 7,
		height: 7,
		borderRadius: 4,
		backgroundColor: '#1D4ED8',
	},
	personBody: {
		position: 'absolute',
		left: 0,
		bottom: 1,
		width: 13,
		height: 7,
		borderWidth: 2,
		borderBottomWidth: 0,
		borderColor: '#1D4ED8',
		borderTopLeftRadius: 8,
		borderTopRightRadius: 8,
	},
	personHeadSide: {
		position: 'absolute',
		top: 3,
		right: 0,
		width: 6,
		height: 6,
		borderRadius: 3,
		backgroundColor: '#1D4ED8',
	},
	personBodySide: {
		position: 'absolute',
		right: 0,
		bottom: 1,
		width: 8,
		height: 6,
		borderWidth: 2,
		borderBottomWidth: 0,
		borderColor: '#1D4ED8',
		borderTopLeftRadius: 6,
		borderTopRightRadius: 6,
	},
	brandName: {
		color: '#FFFFFF',
		fontSize: 20,
		fontWeight: '700',
	},
	heroTitle: {
		marginTop: 36,
		color: '#FFFFFF',
		fontSize: 30,
		lineHeight: 36,
		fontWeight: '700',
	},
	body: {
		flex: 1,
		paddingHorizontal: 28,
		paddingTop: 32,
		paddingBottom: 28,
	},
	heading: {
		marginBottom: 28,
	},
	title: {
		color: '#0F172A',
		fontSize: 28,
		lineHeight: 34,
		fontWeight: '700',
	},
	subtitle: {
		color: '#475569',
		fontSize: 15,
		lineHeight: 21,
		marginTop: 8,
	},
	message: {
		color: '#B45309',
		fontSize: 13,
		lineHeight: 18,
		marginTop: 16,
	},
	logoutButton: {
		height: 50,
		borderRadius: 10,
		backgroundColor: '#1D4ED8',
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 24,
	},
	logoutText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '600',
	},
	pressed: {
		opacity: 0.86,
	},
});
