import { useEffect, useState } from 'react';
import { getCurrentEmployee, login, logout } from '../../api/auth.js';
import './LoginScreen.css';

function PeopleIcon() {
	return (
		<svg
			aria-hidden="true"
			className="brand-icon"
			fill="none"
			viewBox="0 0 24 24"
		>
			<circle cx="9" cy="8" r="3.5" />
			<path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 7M18 14.5c2.2.6 3.5 2.4 3.5 5.5" />
		</svg>
	);
}

export default function LoginScreen() {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [rememberMe, setRememberMe] = useState(false);
	const [message, setMessage] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [employee, setEmployee] = useState(null);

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

	async function handleSubmit(event) {
		event.preventDefault();

		if (!email.trim() || !password) {
			setMessage('Enter your email and password to continue.');
			return;
		}

		if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
			setMessage('Enter a valid email address.');
			return;
		}

		setIsSubmitting(true);
		setMessage('');

		try {
			const data = await login({
				email: email.trim(),
				password,
				rememberMe,
			});
			setEmployee(data.employee);
			setPassword('');
		} catch (error) {
			setMessage(error.message || 'Unable to sign in. Try again.');
		} finally {
			setIsSubmitting(false);
		}
	}

	async function handleLogout() {
		setIsSubmitting(true);
		setMessage('');

		try {
			await logout();
			setEmployee(null);
		} catch (error) {
			setMessage(error.message || 'Unable to sign out. Try again.');
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<main className="login-layout">
			<aside aria-label="About DJ SOLUTIONS" className="brand-panel">
				<div className="brand-lockup">
					<div className="brand-mark">
						<PeopleIcon />
					</div>
					<span className="brand-name">DJ SOLUTIONS</span>
				</div>

				<div className="brand-copy">
					<h1>Manage your people, all in one place.</h1>
					<p>
						Clients, employees, HR, privileges and managers, organised in a single admin workspace.
					</p>
				</div>

				<span className="copyright">© DJ SOLUTIONS</span>
			</aside>

			<section aria-labelledby="login-title" className="form-panel">
				<div className="login-card">
					{employee ? (
						<>
							<h2 id="login-title">You are signed in</h2>
							<p className="login-intro">
								{employee.name ? `${employee.name} · ` : ''}
								{employee.email}
							</p>
							{message && <p aria-live="polite" className="form-message">{message}</p>}
							<button
								className="submit-button"
								type="button"
								disabled={isSubmitting}
								onClick={handleLogout}
							>
								{isSubmitting ? 'Signing out...' : 'Sign out'}
							</button>
						</>
					) : (
						<>
							<h2 id="login-title">Welcome back</h2>
							<p className="login-intro">Sign in to your admin account</p>

							<form noValidate onSubmit={handleSubmit}>
								<div className="field-group">
									<label htmlFor="login-email">Email</label>
									<input
										autoComplete="username"
										id="login-email"
										name="email"
										placeholder="name@company.com"
										type="email"
										value={email}
										onChange={(event) => {
											setEmail(event.target.value);
											setMessage('');
										}}
									/>
								</div>

								<div className="field-group">
									<label htmlFor="login-password">Password</label>
									<input
										autoComplete="current-password"
										id="login-password"
										name="password"
										placeholder="Enter your password"
										type="password"
										value={password}
										onChange={(event) => {
											setPassword(event.target.value);
											setMessage('');
										}}
									/>
								</div>

								<div className="form-options">
									<label className="remember-option" htmlFor="remember-me">
										<input
											checked={rememberMe}
											id="remember-me"
											type="checkbox"
											onChange={(event) => setRememberMe(event.target.checked)}
										/>
										<span>Remember me</span>
									</label>
									<button
										className="forgot-link"
										type="button"
										onClick={() => setMessage('Password recovery will be available soon.')}
									>
										Forgot password?
									</button>
								</div>

								{message && <p aria-live="polite" className="form-message">{message}</p>}

								<button className="submit-button" type="submit" disabled={isSubmitting}>
									{isSubmitting ? 'Signing in...' : 'Sign in'}
								</button>
							</form>
						</>
					)}
				</div>
			</section>
		</main>
	);
}
