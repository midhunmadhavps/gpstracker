import { useEffect, useMemo, useState } from 'react';
import {
	createPrivilegeUser,
	createRole,
	getPrivilegeCatalog,
	resetPrivilegePassword,
	saveRoleScreens,
	updatePrivilegeUser,
	updateRole,
} from '../../api/privileges.js';
import './PrivilegesScreen.css';

function toRoleKey(name) {
	return name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export default function PrivilegesScreen({ employee }) {
	const isSuperAdmin = Boolean(employee?.isSuperAdmin);
	const [catalog, setCatalog] = useState({ screens: [], actions: [], roles: [], users: [] });
	const [selectedRoleId, setSelectedRoleId] = useState(null);
	const [draftActionIds, setDraftActionIds] = useState([]);
	const [tab, setTab] = useState('roles');
	const [query, setQuery] = useState('');
	const [message, setMessage] = useState('');
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [roleForm, setRoleForm] = useState({ roleName: '', roleKey: '', description: '' });
	const [userForm, setUserForm] = useState({ name: '', email: '', roleId: '' });
	const [credentials, setCredentials] = useState(null);
	const [showRoleForm, setShowRoleForm] = useState(false);
	const [showUserForm, setShowUserForm] = useState(false);

	const selectedRole = catalog.roles.find((role) => role.roleId === selectedRoleId) || null;
	const privilegeAction = catalog.actions.find((action) => action.pageKey === 'privileges' || action.userLevel === 'privileges' || action.actionCode === 'privileges');

	const filteredUsers = useMemo(() => {
		const text = query.trim().toLowerCase();
		return catalog.users.filter((user) => {
			const matchesRole = !selectedRoleId || tab === 'people' ? true : user.roleId === selectedRoleId;
			const haystack = `${user.name || ''} ${user.email} ${user.roleName || ''}`.toLowerCase();
			return matchesRole && (!text || haystack.includes(text));
		});
	}, [catalog.users, query, selectedRoleId, tab]);

	async function loadCatalog(keepRoleId = selectedRoleId) {
		setLoading(true);
		setError('');
		try {
			const data = await getPrivilegeCatalog();
			setCatalog(data);
			const nextRole = data.roles.find((role) => role.roleId === keepRoleId) || data.roles[0] || null;
			setSelectedRoleId(nextRole?.roleId || null);
			setDraftActionIds(nextRole?.actionIds || nextRole?.screenIds || []);
		} catch (loadError) {
			setError(loadError.message || 'Unable to load roles and privileges.');
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		loadCatalog(null);
	}, []);

	function selectRole(role) {
		setSelectedRoleId(role.roleId);
		setDraftActionIds(role.actionIds || role.screenIds || []);
		setMessage('');
		setError('');
	}

	function toggleAction(actionId) {
		if (!selectedRole || selectedRole.isSuperAdmin) {
			return;
		}
		if (!isSuperAdmin && privilegeAction && actionId === privilegeAction.actionId) {
			setError('Only Super Admin can change the Roles & Privileges screen.');
			return;
		}
		setDraftActionIds((current) => (
			current.includes(actionId)
				? current.filter((id) => id !== actionId)
				: [...current, actionId]
		));
	}

	async function handleCreateRole(event) {
		event.preventDefault();
		setSaving(true);
		setError('');
		try {
			const payload = {
				roleName: roleForm.roleName.trim(),
				roleKey: roleForm.roleKey.trim() || toRoleKey(roleForm.roleName),
				description: roleForm.description.trim(),
			};
			const data = await createRole(payload);
			setRoleForm({ roleName: '', roleKey: '', description: '' });
			setShowRoleForm(false);
			setMessage('Role created. Now choose the screens this role can open.');
			await loadCatalog(data.roleId);
		} catch (saveError) {
			setError(saveError.message || 'Unable to create role.');
		} finally {
			setSaving(false);
		}
	}

	async function handleSaveScreens() {
		if (!selectedRole) {
			return;
		}
		setSaving(true);
		setError('');
		try {
			await saveRoleScreens(selectedRole.roleId, draftActionIds);
			setMessage(`Privileges saved for ${selectedRole.roleName}.`);
			await loadCatalog(selectedRole.roleId);
		} catch (saveError) {
			setError(saveError.message || 'Unable to save privileges.');
		} finally {
			setSaving(false);
		}
	}

	async function handleToggleRole(role) {
		setSaving(true);
		setError('');
		try {
			await updateRole(role.roleId, { isActive: !role.isActive });
			setMessage(`${role.roleName} is now ${role.isActive ? 'inactive' : 'active'}.`);
			await loadCatalog(role.roleId);
		} catch (saveError) {
			setError(saveError.message || 'Unable to update role.');
		} finally {
			setSaving(false);
		}
	}

	async function handleCreateUser(event) {
		event.preventDefault();
		setSaving(true);
		setError('');
		try {
			const data = await createPrivilegeUser({
				name: userForm.name.trim(),
				email: userForm.email.trim(),
				roleId: Number(userForm.roleId),
			});
			setCredentials({
				title: 'Account created',
				email: data.email,
				password: data.password,
				emailSent: data.emailSent,
				emailMessage: data.emailMessage,
			});
			setUserForm({ name: '', email: '', roleId: selectedRoleId ? String(selectedRoleId) : '' });
			setShowUserForm(false);
			setMessage('Person added. Share the generated password.');
			await loadCatalog(selectedRoleId);
		} catch (saveError) {
			setError(saveError.message || 'Unable to add person.');
		} finally {
			setSaving(false);
		}
	}

	async function handleResetPassword(user) {
		setSaving(true);
		setError('');
		try {
			const data = await resetPrivilegePassword(user.userId);
			setCredentials({
				title: 'Password reset',
				email: data.email,
				password: data.password,
				emailSent: data.emailSent,
				emailMessage: data.emailMessage,
			});
			setMessage(`New password generated for ${user.email}.`);
		} catch (saveError) {
			setError(saveError.message || 'Unable to reset password.');
		} finally {
			setSaving(false);
		}
	}

	async function handleToggleUser(user) {
		setSaving(true);
		setError('');
		try {
			await updatePrivilegeUser(user.userId, { isActive: !user.isActive });
			setMessage(`${user.email} is now ${user.isActive ? 'inactive' : 'active'}.`);
			await loadCatalog(selectedRoleId);
		} catch (saveError) {
			setError(saveError.message || 'Unable to update person.');
		} finally {
			setSaving(false);
		}
	}

	async function copyText(value) {
		try {
			await navigator.clipboard.writeText(value);
			setMessage('Copied to clipboard.');
		} catch {
			setMessage(value);
		}
	}

	if (loading) {
		return <section className="privilege-loading">Loading roles and privileges...</section>;
	}

	return (
		<section className="privilege-page">
			<div className="privilege-stats">
				<article><span>Roles</span><strong>{catalog.roles.length}</strong></article>
				<article><span>People</span><strong>{catalog.users.length}</strong></article>
				<article><span>Privileges</span><strong>{catalog.actions.length}</strong></article>
			</div>

			<div className="privilege-toolbar">
				<div className="privilege-tabs">
					<button className={tab === 'roles' ? 'active' : ''} type="button" onClick={() => setTab('roles')}>Roles & privileges</button>
					<button className={tab === 'people' ? 'active' : ''} type="button" onClick={() => setTab('people')}>People & passwords</button>
				</div>
				<div className="privilege-actions">
					{isSuperAdmin ? (
						<button className="ghost-button" type="button" onClick={() => setShowRoleForm((value) => !value)}>
							{showRoleForm ? 'Close role form' : 'Add role'}
						</button>
					) : null}
					<button
						className="primary-button"
						type="button"
						onClick={() => {
							setUserForm((current) => ({ ...current, roleId: selectedRoleId ? String(selectedRoleId) : '' }));
							setShowUserForm((value) => !value);
						}}
					>
						{showUserForm ? 'Close person form' : 'Add person'}
					</button>
				</div>
			</div>

			{message ? <p className="privilege-success">{message}</p> : null}
			{error ? <p className="privilege-error">{error}</p> : null}

			{credentials ? (
				<aside className="credential-card">
					<div>
						<p className="admin-kicker">{credentials.title}</p>
						<strong>{credentials.email}</strong>
						<p>Password: <code>{credentials.password}</code></p>
						<p>{credentials.emailSent ? 'Login details were emailed.' : credentials.emailMessage}</p>
					</div>
					<div className="credential-actions">
						<button className="ghost-button" type="button" onClick={() => copyText(`${credentials.email} / ${credentials.password}`)}>Copy</button>
						<button className="ghost-button" type="button" onClick={() => setCredentials(null)}>Dismiss</button>
					</div>
				</aside>
			) : null}

			{showRoleForm && isSuperAdmin ? (
				<form className="panel-card privilege-form" onSubmit={handleCreateRole}>
					<h2>Add a new role</h2>
					<label>Role name<input value={roleForm.roleName} onChange={(event) => setRoleForm({ ...roleForm, roleName: event.target.value, roleKey: roleForm.roleKey || toRoleKey(event.target.value) })} placeholder="HR" required /></label>
					<label>Role key<input value={roleForm.roleKey} onChange={(event) => setRoleForm({ ...roleForm, roleKey: event.target.value.toUpperCase() })} placeholder="HR" required /></label>
					<label>Description<input value={roleForm.description} onChange={(event) => setRoleForm({ ...roleForm, description: event.target.value })} placeholder="Human resource team" /></label>
					<button className="primary-button" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Create role'}</button>
				</form>
			) : null}

			{showUserForm ? (
				<form className="panel-card privilege-form" onSubmit={handleCreateUser}>
					<h2>Add a person</h2>
					<label>Name<input value={userForm.name} onChange={(event) => setUserForm({ ...userForm, name: event.target.value })} placeholder="Full name" required /></label>
					<label>Email<input type="email" value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} placeholder="name@company.com" required /></label>
					<label>
						Role
						<select value={userForm.roleId} onChange={(event) => setUserForm({ ...userForm, roleId: event.target.value })} required>
							<option value="">Select role</option>
							{catalog.roles.filter((role) => role.isActive && (isSuperAdmin || !role.isSuperAdmin)).map((role) => (
								<option key={role.roleId} value={role.roleId}>{role.roleName}</option>
							))}
						</select>
					</label>
					<p className="privilege-help">A random password is generated automatically. If email is not configured, copy it from the card above and share it.</p>
					<button className="primary-button" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Create account'}</button>
				</form>
			) : null}

			{tab === 'roles' ? (
				<div className="privilege-layout">
					<aside className="role-list panel-card">
						<h2>Roles</h2>
						{catalog.roles.map((role) => (
							<button
								key={role.roleId}
								className={`role-item${selectedRoleId === role.roleId ? ' active' : ''}${role.isActive ? '' : ' inactive'}`}
								type="button"
								onClick={() => selectRole(role)}
							>
								<strong>{role.roleName}</strong>
								<span>{role.isSuperAdmin ? 'All privileges' : `${(role.actionIds || role.screenIds || []).length} privileges`}</span>
							</button>
						))}
					</aside>

					<section className="panel-card privilege-detail">
						{selectedRole ? (
							<>
								<div className="detail-head">
									<div>
										<p className="admin-kicker">{selectedRole.roleKey}</p>
										<h2>{selectedRole.roleName}</h2>
										<p>{selectedRole.description || 'Choose the privileges this role can use after login.'}</p>
									</div>
									{isSuperAdmin && !selectedRole.isSuperAdmin ? (
										<button className={selectedRole.isActive ? 'danger-button' : 'ghost-button'} type="button" disabled={saving} onClick={() => handleToggleRole(selectedRole)}>
											{selectedRole.isActive ? 'Deactivate role' : 'Activate role'}
										</button>
									) : null}
								</div>

								<div className="screen-grid">
									{catalog.actions.map((action) => {
										const checked = selectedRole.isSuperAdmin || draftActionIds.includes(action.actionId);
										const locked = selectedRole.isSuperAdmin || (!isSuperAdmin && (action.pageKey === 'privileges' || action.userLevel === 'privileges' || action.actionCode === 'privileges'));
										return (
											<label key={action.actionId} className={`screen-card${checked ? ' checked' : ''}${locked ? ' locked' : ''}`}>
												<input
													checked={checked}
													disabled={locked}
													type="checkbox"
													onChange={() => toggleAction(action.actionId)}
												/>
												<span>
													<strong>{action.actionName}</strong>
													<small>{action.actionCode}</small>
												</span>
											</label>
										);
									})}
								</div>

								{selectedRole.isSuperAdmin ? (
									<p className="privilege-help">Super Admin always has every privilege, including any new action added later.</p>
								) : (
									<button className="primary-button" type="button" disabled={saving} onClick={handleSaveScreens}>
										{saving ? 'Saving...' : 'Save privileges'}
									</button>
								)}
							</>
						) : <p>Select a role to manage privileges.</p>}
					</section>
				</div>
			) : (
				<section className="panel-card people-panel">
					<div className="detail-head">
						<div>
							<h2>People</h2>
							<p>Add emails, share generated passwords, and reset forgotten passwords.</p>
						</div>
						<input className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, or role" />
					</div>
					<div className="people-table">
						{filteredUsers.map((user) => (
							<article key={user.userId} className={`person-row${user.isActive ? '' : ' inactive'}`}>
								<div>
									<strong>{user.name || 'Unnamed'}</strong>
									<span>{user.email}</span>
								</div>
								<span className="role-pill">{user.roleName || 'No role'}</span>
								<span>{user.isActive ? 'Active' : 'Inactive'}</span>
								<div className="person-actions">
									<button className="ghost-button" type="button" disabled={saving || (!isSuperAdmin && user.isSuperAdmin)} onClick={() => handleResetPassword(user)}>Reset password</button>
									{!user.isSuperAdmin ? (
										<button className={user.isActive ? 'danger-button' : 'ghost-button'} type="button" disabled={saving} onClick={() => handleToggleUser(user)}>
											{user.isActive ? 'Deactivate' : 'Activate'}
										</button>
									) : null}
								</div>
							</article>
						))}
					</div>
				</section>
			)}
		</section>
	);
}
