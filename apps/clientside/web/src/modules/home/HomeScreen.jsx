import { useState } from 'react';
import { logout } from '../../api/auth.js';
import { usePopup } from '../popup/index.js';
import './HomeScreen.css';

export default function HomeScreen({ employee, onLogout }) {
	const { showError } = usePopup();
	const [isSubmitting, setIsSubmitting] = useState(false);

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
		<main className="home-layout">
			<header className="home-header">
				<span className="home-brand">DJ SOLUTIONS</span>
				<button className="home-signout" type="button" disabled={isSubmitting} onClick={handleLogout}>
					{isSubmitting ? 'Signing out...' : 'Sign out'}
				</button>
			</header>
			<section className="home-content">
				<p className="home-kicker">Home</p>
				<h1>{employee?.name ? `Hello, ${employee.name}` : 'Hello'}</h1>
				<p className="home-email">{employee?.email}</p>
				{employee?.categoryName ? <p className="home-category">{employee.categoryName}</p> : null}
			</section>
		</main>
	);
}
