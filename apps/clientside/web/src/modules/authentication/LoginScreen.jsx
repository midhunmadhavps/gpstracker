import { useState } from 'react';
import { login } from '../../api/auth.js';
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

function EyeIcon({ hidden }) {
	return (
		<svg aria-hidden="true" className="password-eye-icon" fill="none" viewBox="0 0 24 24">
			{hidden ? (
				<>
					<path d="M3 3l18 18" />
					<path d="M10.6 10.6A2 2 0 0012 14a2 2 0 001.4-.6" />
					<path d="M9.9 5.1A10.8 10.8 0 0112 5c5 0 9.3 3.1 11 7.5a12.3 12.3 0 01-4.2 5.1" />
					<path d="M6.1 6.1A12.4 12.4 0 001 12.5C2.7 16.9 7 20 12 20a10.8 10.8 0 004.1-.8" />
				</>
			) : (
				<>
					<path d="M1 12.5C2.7 8.1 7 5 12 5s9.3 3.1 11 7.5C21.3 16.9 17 20 12 20S2.7 16.9 1 12.5z" />
					<circle cx="12" cy="12.5" r="3" />
				</>
			)}
		</svg>
	);
}

export default function LoginScreen({ onSignedIn }) {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [rememberMe, setRememberMe] = useState(false);
	const [message, setMessage] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);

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
			setPassword('');
			onSignedIn?.(data.employee);
		} catch (error) {
			setMessage(error.message || 'Unable to sign in. Try again.');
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
									<div className="password-field">
										<input
											autoComplete="current-password"
											id="login-password"
											name="password"
											placeholder="Enter your password"
											type={showPassword ? 'text' : 'password'}
											value={password}
											onChange={(event) => {
												setPassword(event.target.value);
												setMessage('');
											}}
										/>
										<button
											aria-label={showPassword ? 'Hide password' : 'Show password'}
											className="password-toggle"
											type="button"
											onClick={() => setShowPassword((current) => !current)}
										>
											<EyeIcon hidden={showPassword} />
										</button>
									</div>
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
										onClick={() => setMessage('Ask Super Admin to reset your password from Roles & Privileges.')}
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
				</div>
			</section>
		</main>
	);
}
