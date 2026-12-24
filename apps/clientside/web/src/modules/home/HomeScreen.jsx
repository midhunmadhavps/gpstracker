import { useState } from 'react';
import { logout } from '../../api/auth.js';
import './HomeScreen.css';

export default function HomeScreen({ employee, onLogout }) {
	const [message, setMessage] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);

	async function handleLogout() {
		setIsSubmitting(true);
		setMessage('');

		try {
			await logout();
			onLogout();
		} catch (error) {
			setMessage(error.message || 'Unable to sign out. Try again.');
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
				{message ? <p className="home-message">{message}</p> : null}
			</section>
		</main>
	);
}
