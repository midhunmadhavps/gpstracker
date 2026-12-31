import { useEffect, useMemo, useState } from 'react';
import { getCurrentEmployee, logout } from '../../api/auth.js';
import {
	getPrivilegedScreens,
	hasPrivilege,
	hasScreen,
} from '../../../../shared/src/modules/privileges/index.js';
import LiveTrackingScreen from '../tracking/LiveTrackingScreen.jsx';
import EmployeesScreen from '../employees/EmployeesScreen.jsx';
import ClientsScreen from '../clients/ClientsScreen.jsx';
import PrivilegesScreen from '../privileges/PrivilegesScreen.jsx';
import ConfigurationsScreen from '../emailConfigurations/ConfigurationsScreen.jsx';
import DepartmentDesignationScreen from '../departmentDesignation/DepartmentDesignationScreen.jsx';
import PlaceholderScreen from './PlaceholderScreen.jsx';
import { usePopup } from '../popup/index.js';
import './AdminShell.css';

const SIDEBAR_ORDER = ['dashboard', 'tracking', 'employees', 'department_designation', 'customers', 'clients', 'assignments', 'reports', 'privileges', 'configurations'];

function sidebarRank(screen) {
	const keys = [screen.screenKey, screen.pageKey, screen.userLevel].filter(Boolean);
	const index = SIDEBAR_ORDER.findIndex((key) => keys.includes(key));
	return index === -1 ? SIDEBAR_ORDER.length : index;
}

function SidebarIcon({ name }) {
	const common = {
		'aria-hidden': true,
		className: 'admin-nav-icon',
		fill: 'none',
		viewBox: '0 0 24 24',
	};

	if (name === 'dashboard') {
		return (
			<svg {...common}>
				<rect x="3.5" y="3.5" width="7" height="7" rx="1.4" />
				<rect x="13.5" y="3.5" width="7" height="7" rx="1.4" />
				<rect x="3.5" y="13.5" width="7" height="7" rx="1.4" />
				<rect x="13.5" y="13.5" width="7" height="7" rx="1.4" />
			</svg>
		);
	}

	if (name === 'tracking') {
		return (
			<svg {...common}>
				<path d="M12 21s6.5-5.2 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.8 12 21 12 21Z" />
				<circle cx="12" cy="10.6" r="2.1" />
			</svg>
		);
	}

	if (name === 'employees') {
		return (
			<svg {...common}>
				<rect x="5" y="3.5" width="14" height="17" rx="2" />
				<circle cx="12" cy="10" r="2.3" />
				<path d="M8.2 16.4c.8-1.7 2.1-2.5 3.8-2.5s3 .8 3.8 2.5" />
			</svg>
		);
	}

	if (name === 'clients' || name === 'customers') {
		return (
			<svg {...common}>
				<circle cx="9" cy="8.2" r="2.4" />
				<path d="M4.6 17.2c.7-2.3 2.3-3.5 4.4-3.5s3.7 1.2 4.4 3.5" />
				<circle cx="16.2" cy="8.8" r="2" />
				<path d="M15.2 13.8c1.7.2 3 1.3 3.6 3.2" />
			</svg>
		);
	}

	if (name === 'assignments') {
		return (
			<svg {...common}>
				<path d="M6 4.5v15" />
				<path d="M6 5.2h10.2l-2.1 3.3 2.1 3.3H6" />
			</svg>
		);
	}

	if (name === 'reports') {
		return (
			<svg {...common}>
				<rect x="4" y="5.5" width="16" height="14" rx="2" />
				<path d="M8 3.8v3.2M16 3.8v3.2M4 10h16" />
			</svg>
		);
	}

	if (name === 'privileges') {
		return (
			<svg {...common}>
				<path d="M12 3.6 19 6.4v5.3c0 4.2-2.8 7.2-7 8.7-4.2-1.5-7-4.5-7-8.7V6.4L12 3.6Z" />
			</svg>
		);
	}

	if (name === 'department_designation') {
		return (
			<svg {...common}>
				<rect x="4" y="4.5" width="7" height="6" rx="1.4" />
				<rect x="13" y="4.5" width="7" height="6" rx="1.4" />
				<rect x="8.5" y="13.5" width="7" height="6" rx="1.4" />
				<path d="M7.5 10.5v2.2h9V10.5" />
			</svg>
		);
	}

	if (name === 'configurations') {
		return (
			<svg {...common}>
				<circle cx="12" cy="12" r="3" />
				<path d="M12 3.8v2.1M12 18.1v2.1M4.9 7.1l1.5 1.5M17.6 15.4l1.5 1.5M3.8 12h2.1M18.1 12h2.1M4.9 16.9l1.5-1.5M17.6 8.6l1.5-1.5" />
			</svg>
		);
	}

	if (name === 'signout') {
		return (
			<svg {...common}>
				<path d="M10 5.5H6.8A1.8 1.8 0 0 0 5 7.3v9.4A1.8 1.8 0 0 0 6.8 18.5H10" />
				<path d="M10 12h9" />
				<path d="M16.2 8.8 19.5 12l-3.3 3.2" />
			</svg>
		);
	}

	return (
		<svg {...common}>
			<circle cx="12" cy="12" r="7.5" />
		</svg>
	);
}

export default function AdminShell({ employee, onLogout, onEmployeeChange }) {
	const { showError } = usePopup();
	const [currentEmployee, setCurrentEmployee] = useState(employee);
	const screens = getPrivilegedScreens(currentEmployee).slice().sort((left, right) => sidebarRank(left) - sidebarRank(right));
	const [activeKey, setActiveKey] = useState(screens[0]?.screenKey || '');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [detailName, setDetailName] = useState('');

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

	useEffect(() => {
		if (activeScreen?.screenKey !== 'employees') {
			setDetailName('');
		}
	}, [activeScreen]);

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
							<SidebarIcon name={screen.screenKey} />
							{screen.screenName}
						</button>
					))}
				</nav>
			</aside>

			<div className="admin-main">
				<header className="admin-header">
					<div>
						{detailName ? (
							<p className="admin-breadcrumb">
								{activeScreen?.screenName || 'Employees'} / {detailName}
							</p>
						) : null}
						<h1>{activeScreen?.screenName || 'No screens assigned'}</h1>
					</div>
					<div className="admin-header-actions">
						<div className="admin-user-chip">
							<div className="admin-avatar" aria-hidden="true">
								{(currentEmployee?.name || 'U').trim().charAt(0).toUpperCase()}
								<span className="admin-avatar-status" />
							</div>
							<div className="admin-user">
								<strong>{currentEmployee?.name || 'User'}</strong>
								<span>{currentEmployee?.designationName || currentEmployee?.departmentName || currentEmployee?.categoryName || 'Admin'}</span>
							</div>
						</div>
						<button
							aria-label={isSubmitting ? 'Signing out' : 'Sign out'}
							className="admin-signout"
							type="button"
							disabled={isSubmitting}
							onClick={handleLogout}
						>
							<SidebarIcon name="signout" />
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
					) : activeScreen.screenKey === 'configurations' && hasScreen(currentEmployee, 'configurations') ? (
						<ConfigurationsScreen />
					) : activeScreen.screenKey === 'employees' && hasScreen(currentEmployee, 'employees') ? (
						<EmployeesScreen employee={currentEmployee} onDetailChange={setDetailName} />
					) : (activeScreen.screenKey === 'department_designation' || activeScreen.screenKey === 'department_designation_view_privilege')
						&& (hasScreen(currentEmployee, 'department_designation') || hasPrivilege(currentEmployee, 'department_designation_view_privilege')) ? (
						<DepartmentDesignationScreen employee={currentEmployee} />
					) : (activeScreen.screenKey === 'customers' || activeScreen.screenKey === 'clients') && (hasScreen(currentEmployee, 'customers') || hasScreen(currentEmployee, 'clients') || hasScreen(currentEmployee, 'client_privilege')) ? (
						<ClientsScreen employee={currentEmployee} />
					) : activeScreen.screenKey === 'dashboard' ? (
						<section className="dashboard-grid">
							<article className="stat-card">
								<span>Role</span>
								<strong>{currentEmployee?.departmentName || currentEmployee?.categoryName || '—'}</strong>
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
