import { useEffect, useMemo, useState } from 'react';
import { getCurrentEmployee, logout } from '../../api/auth.js';
import {
	getPrivilegedScreens,
	hasScreen,
} from '../../../../shared/src/modules/privileges/index.js';
import LiveTrackingScreen from '../tracking/LiveTrackingScreen.jsx';
import EmployeesScreen from '../employees/EmployeesScreen.jsx';
import ClientsScreen from '../clients/ClientsScreen.jsx';
import PrivilegesScreen from '../privileges/PrivilegesScreen.jsx';
import PlaceholderScreen from './PlaceholderScreen.jsx';
import { usePopup } from '../popup/index.js';
import './AdminShell.css';

export default function AdminShell({ employee, onLogout, onEmployeeChange }) {
	const { showError } = usePopup();
	const [currentEmployee, setCurrentEmployee] = useState(employee);
	const screens = getPrivilegedScreens(currentEmployee);
	const [activeKey, setActiveKey] = useState(screens[0]?.screenKey || '');
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		setCurrentEmployee(employee);
	}, [employee]);

	useEffect(() => {
		let isMounted = true;

		getCurrentEmployee()
			.then((data) => {
				if (!isMounted || !data?.employee) {
					return;
				}
				setCurrentEmployee(data.employee);
				onEmployeeChange?.(data.employee);
			})
			.catch(() => {});

		return () => {
			isMounted = false;
		};
	}, [onEmployeeChange]);

	const activeScreen = useMemo(
		() => screens.find((screen) => screen.screenKey === activeKey) || screens[0] || null,
		[screens, activeKey],
	);

	useEffect(() => {
		if (activeScreen?.screenKey && activeScreen.screenKey !== activeKey) {
			setActiveKey(activeScreen.screenKey);
		}
	}, [activeScreen, activeKey]);

	async function handleLogout() {
		setIsSubmitting(true);
		try {
			await logout();
			onLogout();
		} catch (error) {
			showError(error.message || 'Unable to sign out. Try again.');
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<div className="admin-shell">
			<aside className="admin-sidebar">
				<div className="admin-brand">
					<div className="admin-brand-mark">DJ</div>
					<div>
						<strong>DJ SOLUTIONS</strong>
						<span>Admin workspace</span>
					</div>
				</div>
				<nav className="admin-nav">
					{screens.map((screen) => (
						<button
							key={screen.screenKey}
							className={`admin-nav-item${activeScreen?.screenKey === screen.screenKey ? ' active' : ''}`}
							type="button"
							onClick={() => setActiveKey(screen.screenKey)}
						>
							<span className="admin-nav-dot" />
							{screen.screenName}
						</button>
					))}
				</nav>
			</aside>

			<div className="admin-main">
				<header className="admin-header">
					<div>
						<p className="admin-kicker">{currentEmployee?.categoryName || 'Admin'}</p>
						<h1>{activeScreen?.screenName || 'No screens assigned'}</h1>
					</div>
					<div className="admin-header-actions">
						<div className="admin-user">
							<strong>{currentEmployee?.name || 'User'}</strong>
							<span>{currentEmployee?.email}</span>
						</div>
						<button className="admin-logout" type="button" disabled={isSubmitting} onClick={handleLogout}>
							{isSubmitting ? 'Signing out...' : 'Sign out'}
						</button>
					</div>
				</header>

				<main className="admin-content">
					{!activeScreen ? (
						<section className="admin-empty">
							<h2>No privileged screens yet</h2>
							<p>Ask Super Admin to assign screens to your role.</p>
						</section>
					) : activeScreen.screenKey === 'tracking' && hasScreen(currentEmployee, 'tracking') ? (
						<LiveTrackingScreen />
					) : activeScreen.screenKey === 'privileges' && hasScreen(currentEmployee, 'privileges') ? (
						<PrivilegesScreen />
					) : activeScreen.screenKey === 'employees' && hasScreen(currentEmployee, 'employees') ? (
						<EmployeesScreen employee={currentEmployee} />
					) : (activeScreen.screenKey === 'customers' || activeScreen.screenKey === 'clients') && (hasScreen(currentEmployee, 'customers') || hasScreen(currentEmployee, 'clients') || hasScreen(currentEmployee, 'client_privilege')) ? (
						<ClientsScreen employee={currentEmployee} />
					) : activeScreen.screenKey === 'dashboard' ? (
						<section className="dashboard-grid">
							<article className="stat-card">
								<span>Role</span>
								<strong>{currentEmployee?.categoryName || '—'}</strong>
							</article>
							<article className="stat-card">
								<span>Assigned screens</span>
								<strong>{screens.length}</strong>
							</article>
							<article className="stat-card wide">
								<span>Welcome</span>
								<strong>{currentEmployee?.name ? `Hello, ${currentEmployee.name}` : 'Hello'}</strong>
								<p>You can open only the sections granted to your role.</p>
							</article>
						</section>
					) : (
						<PlaceholderScreen screen={activeScreen} />
					)}
				</main>
			</div>
		</div>
	);
}
