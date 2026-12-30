import { useEffect, useState } from 'react';
import { getEmailConfiguration, saveEmailConfiguration } from '../../api/emailConfigurations.js';
import { usePopup } from '../popup/index.js';
import './ConfigurationsScreen.css';

const emptyEmailForm = {
	smtpHost: '',
	smtpPort: '587',
	smtpUsername: '',
	smtpPassword: '',
	encryption: 'tls',
	smtpAuth: true,
	fromEmail: '',
	fromName: '',
	replyTo: '',
	timeout: '30',
	isActive: true,
};

function TabShape({ variant }) {
	if (variant === 'start') {
		return (
			<svg className="configurations-tab-shape start" viewBox="0 0 230 56" aria-hidden="true">
				<path
					d="M0 0H168C184 0 188 7 188 16C188 30 193 41 206 49C214 54 222 56 230 56H0V0Z"
					fill="#ffffff"
				/>
			</svg>
		);
	}

	return (
		<svg className="configurations-tab-shape middle" viewBox="0 0 260 56" aria-hidden="true">
			<path
				d="M70 0H190C206 0 210 7 210 16C210 30 215 41 228 49C236 54 244 56 252 56H8C16 56 24 54 32 49C45 41 50 30 50 16C50 7 54 0 70 0Z"
				fill="#ffffff"
			/>
		</svg>
	);
}

function formFromEmailConfiguration(emailConfiguration) {
	if (!emailConfiguration) {
		return emptyEmailForm;
	}

	return {
		smtpHost: emailConfiguration.smtpHost || '',
		smtpPort: String(emailConfiguration.smtpPort || 587),
		smtpUsername: emailConfiguration.smtpUsername || '',
		smtpPassword: '',
		encryption: emailConfiguration.encryption || 'tls',
		smtpAuth: Boolean(emailConfiguration.smtpAuth),
		fromEmail: emailConfiguration.fromEmail || '',
		fromName: emailConfiguration.fromName || '',
		replyTo: emailConfiguration.replyTo || '',
		timeout: String(emailConfiguration.timeout || 30),
		isActive: Boolean(emailConfiguration.isActive),
	};
}

export default function ConfigurationsScreen() {
	const { showSuccess, showError } = usePopup();
	const [activeTab, setActiveTab] = useState('email');
	const [form, setForm] = useState(emptyEmailForm);
	const [hasPassword, setHasPassword] = useState(false);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);

	useEffect(() => {
		let isMounted = true;

		getEmailConfiguration()
			.then((data) => {
				if (!isMounted) {
					return;
				}
				setForm(formFromEmailConfiguration(data.emailConfiguration));
				setHasPassword(Boolean(data.emailConfiguration?.hasPassword));
			})
			.catch((error) => {
				if (isMounted) {
					showError(error.message || 'Unable to load email configuration.');
				}
			})
			.finally(() => {
				if (isMounted) {
					setIsLoading(false);
				}
			});

		return () => {
			isMounted = false;
		};
	}, [showError]);

	function updateField(name, value) {
		setForm((current) => ({ ...current, [name]: value }));
	}

	async function handleSave(event) {
		event.preventDefault();
		setIsSaving(true);

		try {
			const data = await saveEmailConfiguration({
				...form,
				smtpPort: Number(form.smtpPort),
				timeout: Number(form.timeout),
			});
			setForm(formFromEmailConfiguration(data.emailConfiguration));
			setHasPassword(Boolean(data.emailConfiguration?.hasPassword));
			showSuccess(data.message || 'Email configuration saved.');
		} catch (error) {
			showError(error.details?.[0] || error.message || 'Unable to save email configuration.');
		} finally {
			setIsSaving(false);
		}
	}

	return (
		<section className="configurations-screen">
			<div className="configurations-header">
				<div>
					<h2>Configurations</h2>
					<p>Manage email and WhatsApp settings.</p>
				</div>
			</div>

			<div className="configurations-tabs" role="tablist" aria-label="Configuration sections">
				<button
					aria-selected={activeTab === 'email'}
					className={activeTab === 'email' ? 'configurations-tab active' : 'configurations-tab'}
					role="tab"
					type="button"
					onClick={() => setActiveTab('email')}
				>
					{activeTab === 'email' ? <TabShape variant="start" /> : null}
					<span>Email Config</span>
				</button>
				<button
					aria-selected={activeTab === 'whatsapp'}
					className={activeTab === 'whatsapp' ? 'configurations-tab active' : 'configurations-tab'}
					role="tab"
					type="button"
					onClick={() => setActiveTab('whatsapp')}
				>
					{activeTab === 'whatsapp' ? <TabShape variant="middle" /> : null}
					<span>WhatsApp Config</span>
				</button>
			</div>

			{activeTab === 'email' ? (
				<form className="configurations-card" onSubmit={handleSave}>
					<div className="configurations-card-head">
						<div>
							<h3>Email Config</h3>
							<p>{isLoading ? 'Loading email configuration...' : 'SMTP settings used to send email.'}</p>
						</div>
						<button className="configurations-save-button" type="submit" disabled={isLoading || isSaving}>
							{isSaving ? 'Saving...' : 'Save'}
						</button>
					</div>

					<div className="configurations-form">
						<label>
							SMTP host
							<input
								name="smtpHost"
								type="text"
								value={form.smtpHost}
								onChange={(event) => updateField('smtpHost', event.target.value)}
								required
							/>
						</label>
						<label>
							SMTP port
							<input
								name="smtpPort"
								type="number"
								min="1"
								max="65535"
								value={form.smtpPort}
								onChange={(event) => updateField('smtpPort', event.target.value)}
								required
							/>
						</label>
						<label>
							SMTP username
							<input
								name="smtpUsername"
								type="text"
								value={form.smtpUsername}
								onChange={(event) => updateField('smtpUsername', event.target.value)}
								required
							/>
						</label>
						<label>
							SMTP password
							<input
								name="smtpPassword"
								type="password"
								value={form.smtpPassword}
								placeholder={hasPassword ? 'Leave blank to keep the saved password' : ''}
								onChange={(event) => updateField('smtpPassword', event.target.value)}
								required={!hasPassword}
							/>
						</label>
						<label>
							Encryption
							<select
								name="encryption"
								value={form.encryption}
								onChange={(event) => updateField('encryption', event.target.value)}
							>
								<option value="none">none</option>
								<option value="ssl">ssl</option>
								<option value="tls">tls</option>
							</select>
						</label>
						<label>
							Timeout
							<input
								name="timeout"
								type="number"
								min="1"
								value={form.timeout}
								onChange={(event) => updateField('timeout', event.target.value)}
							/>
						</label>
						<label>
							From email
							<input
								name="fromEmail"
								type="email"
								value={form.fromEmail}
								onChange={(event) => updateField('fromEmail', event.target.value)}
								required
							/>
						</label>
						<label>
							From name
							<input
								name="fromName"
								type="text"
								value={form.fromName}
								onChange={(event) => updateField('fromName', event.target.value)}
							/>
						</label>
						<label>
							Reply to
							<input
								name="replyTo"
								type="email"
								value={form.replyTo}
								onChange={(event) => updateField('replyTo', event.target.value)}
							/>
						</label>
						<label className="configurations-check">
							<input
								name="smtpAuth"
								type="checkbox"
								checked={form.smtpAuth}
								onChange={(event) => updateField('smtpAuth', event.target.checked)}
							/>
							SMTP auth
						</label>
						<label className="configurations-check">
							<input
								name="isActive"
								type="checkbox"
								checked={form.isActive}
								onChange={(event) => updateField('isActive', event.target.checked)}
							/>
							Active
						</label>
					</div>
				</form>
			) : (
				<section className="configurations-card">
					<div className="configurations-card-head">
						<div>
							<h3>WhatsApp Config</h3>
							<p>WhatsApp configuration will be added later.</p>
						</div>
					</div>
				</section>
			)}
		</section>
	);
}
