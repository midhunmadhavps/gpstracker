import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { getCurrentEmployee, logoutUser } from './src/modules/auth/api/auth.api';
import { requestEmployeeLocationAccess } from './src/modules/clients/location.service';
import { PopupProvider } from './src/context/PopupContext';
import { VisitTrackingProvider } from './src/context/VisitTrackingContext';
import LoginScreen from './src/modules/auth/screens/LoginScreen';
import WelcomeScreen from './src/modules/auth/screens/WelcomeScreen';
import BottomNav from './src/modules/clients/components/BottomNav';
import ClientDetailsScreen from './src/modules/clients/screens/clientDetails';
import ClientsScreen from './src/modules/clients/screens/clients';
import DashboardScreen from './src/modules/clients/screens/dashboard';
import ProfileScreen from './src/modules/clients/screens/profile';

export default function App() {
	const [screen, setScreen] = useState('loading');
	const [employee, setEmployee] = useState(null);
	const [tab, setTab] = useState('dashboard');
	const [selectedClientId, setSelectedClientId] = useState(null);

	useEffect(() => {
		let isMounted = true;

		getCurrentEmployee()
			.then((data) => {
				if (!isMounted) {
					return;
				}

				if (data?.employee) {
					setEmployee(data.employee);
					setTab('dashboard');
					setScreen('app');
					requestEmployeeLocationAccess().catch(() => {});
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

	const openDashboard = (signedInEmployee) => {
		setEmployee(signedInEmployee);
		setSelectedClientId(null);
		setTab('dashboard');
		setScreen('app');
	};

	const handleLogout = async () => {
		try {
			await logoutUser();
		} catch {
			// Session is cleared locally even if the logout request fails.
		}

		setEmployee(null);
		setSelectedClientId(null);
		setTab('dashboard');
		setScreen('welcome');
	};

	const showBottomNav = screen === 'app' && !selectedClientId;

	return (
		<PopupProvider>
			<VisitTrackingProvider employee={employee}>
			<View style={styles.container}>
				<StatusBar style={screen === 'app' ? 'dark' : 'light'} />
				{screen === 'loading' ? (
					<View style={styles.loading}>
						<ActivityIndicator color="#FFFFFF" size="large" />
					</View>
				) : null}
				{screen === 'welcome' ? (
					<WelcomeScreen onContinue={() => setScreen('login')} />
				) : null}
				{screen === 'login' ? (
					<LoginScreen onSignedIn={openDashboard} />
				) : null}
				{screen === 'app' && selectedClientId ? (
					<ClientDetailsScreen
						clientId={selectedClientId}
						employeeId={employee?.employeeId}
						onBack={() => setSelectedClientId(null)}
					/>
				) : null}
				{screen === 'app' && !selectedClientId && tab === 'dashboard' ? (
					<DashboardScreen
						employee={employee}
						onLogout={handleLogout}
						onOpenClient={setSelectedClientId}
						onOpenClients={() => setTab('clients')}
					/>
				) : null}
				{screen === 'app' && !selectedClientId && tab === 'clients' ? (
					<ClientsScreen
						onBack={() => setTab('dashboard')}
						onOpenClient={setSelectedClientId}
					/>
				) : null}
				{screen === 'app' && !selectedClientId && tab === 'profile' ? (
					<ProfileScreen employee={employee} onLogout={handleLogout} />
				) : null}
				{showBottomNav ? <BottomNav activeTab={tab} onChange={setTab} /> : null}
			</View>
			</VisitTrackingProvider>
		</PopupProvider>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F4F7FB',
	},
	loading: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#1D4ED8',
	},
});
