import { useCallback, useEffect, useState } from 'react';
import { getCurrentEmployee } from './api/auth.js';
import LoginScreen from './modules/authentication/LoginScreen.jsx';
import AdminShell from './modules/admin/AdminShell.jsx';
import { PopupProvider } from './modules/popup/index.js';

export default function App() {
	const [screen, setScreen] = useState('loading');
	const [employee, setEmployee] = useState(null);

	const handleEmployeeChange = useCallback((nextEmployee) => {
		setEmployee(nextEmployee);
	}, []);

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

				setScreen('login');
			})
			.catch(() => {
				if (isMounted) {
					setScreen('login');
				}
			});

		return () => {
			isMounted = false;
		};
	}, []);

	if (screen === 'loading') {
		return <main className="session-loading">Checking your session...</main>;
	}

	return (
		<PopupProvider>
			{screen === 'home' ? (
				<AdminShell
					employee={employee}
					onEmployeeChange={handleEmployeeChange}
					onLogout={() => {
						setEmployee(null);
						setScreen('login');
					}}
				/>
			) : (
				<LoginScreen
					onSignedIn={(signedInEmployee) => {
						setEmployee(signedInEmployee);
						setScreen('home');
					}}
				/>
			)}
		</PopupProvider>
	);
}
