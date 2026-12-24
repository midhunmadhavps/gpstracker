import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { getCurrentEmployee } from './src/modules/auth/api/auth.api';
import LoginScreen from './src/modules/auth/screens/LoginScreen';
import WelcomeScreen from './src/modules/auth/screens/WelcomeScreen';
import HomeScreen from './src/modules/home/screens/HomeScreen';

export default function App() {
	const [screen, setScreen] = useState('loading');
	const [employee, setEmployee] = useState(null);

	useEffect(() => {
		let isMounted = true;

		getCurrentEmployee()
			.then((data) => {
				if (!isMounted) {
					return;
				}

				if (data?.employee) {
					setEmployee(data.employee);
					setScreen('home');
					return;
				}

				setScreen('welcome');
			})
			.catch(() => {
				if (isMounted) {
					setScreen('welcome');
				}
			});

		return () => {
			isMounted = false;
		};
	}, []);

	return (
		<View style={styles.container}>
			<StatusBar style="light" />
			{screen === 'loading' ? (
				<View style={styles.loading}>
					<ActivityIndicator color="#FFFFFF" size="large" />
				</View>
			) : null}
			{screen === 'welcome' ? (
				<WelcomeScreen onContinue={() => setScreen('login')} />
			) : null}
			{screen === 'login' ? (
				<LoginScreen
					onSignedIn={(signedInEmployee) => {
						setEmployee(signedInEmployee);
						setScreen('home');
					}}
				/>
			) : null}
			{screen === 'home' ? (
				<HomeScreen
					employee={employee}
					onLogout={() => {
						setEmployee(null);
						setScreen('welcome');
					}}
				/>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#1D4ED8',
	},
	loading: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#1D4ED8',
	},
});
