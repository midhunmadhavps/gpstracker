import { useEffect, useMemo, useState } from 'react';
import { hasPrivilege } from '../../../../shared/src/modules/privileges/index.js';
import { createClient, getClients, updateClient } from '../../api/clients.js';
import ClientBulkUploadScreen from '../clientBulkUpload/ClientBulkUploadScreen.jsx';
import { usePopup } from '../popup/index.js';
import './ClientsScreen.css';

const PAGE_SIZE = 5;

const emptyForm = {
	clientName: '',
	email: '',
	phone: '',
	companyName: '',
	address: '',
	locationLink: '',
	isActive: true,
};

function displayValue(value) {
	return value ? value : '—';
}

function ViewIcon() {
	return (
		<svg aria-hidden="true" className="clients-eye-icon" fill="none" viewBox="0 0 24 24">
			<path d="M1 12.5C2.7 8.1 7 5 12 5s9.3 3.1 11 7.5C21.3 16.9 17 20 12 20S2.7 16.9 1 12.5z" />
			<circle cx="12" cy="12.5" r="3" />
		</svg>
	);
}

export default function ClientsScreen({ employee }) {
	const { showSuccess, showError } = usePopup();
	const canAddClient = hasPrivilege(employee, 'client_add_privilage');
	const canEditClient = hasPrivilege(employee, 'client_edit_privilage');
	const canBulkUploadClients = hasPrivilege(employee, 'bulk_upload_privilege');
	const showAssignedClients = hasPrivilege(employee, 'show_assigned_clients') && !employee?.isSuperAdmin;
	const [clients, setClients] = useState([]);
	const [query, setQuery] = useState('');
	const [page, setPage] = useState(1);
	const [total, setTotal] = useState(0);
	const [totalPages, setTotalPages] = useState(1);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [showForm, setShowForm] = useState(false);
	const [formMode, setFormMode] = useState('add');
	const [editingClientId, setEditingClientId] = useState(null);
	const [form, setForm] = useState(emptyForm);
	const [viewClient, setViewClient] = useState(null);
	const [showBulkUpload, setShowBulkUpload] = useState(false);

	async function loadClients(nextPage = page, nextQuery = query) {
		const data = await getClients({
			page: nextPage,
			pageSize: PAGE_SIZE,
			search: nextQuery.trim(),
		});
		setClients(data.clients || []);
		setTotal(data.total || 0);
		setTotalPages(data.totalPages || 1);
		setPage(data.page || nextPage);
		return data;
	}

	useEffect(() => {
		let isMounted = true;
		const timer = setTimeout(() => {
			setIsLoading(true);
			loadClients(page, query)
				.catch((error) => {
					if (isMounted) {
						showError(error.message || 'Unable to load clients.');
					}
				})
				.finally(() => {
					if (isMounted) {
						setIsLoading(false);
					}
				});
		}, query ? 250 : 0);

		return () => {
			isMounted = false;
			clearTimeout(timer);
		};
	}, [page, query]);

	const pageLabel = useMemo(() => {
		if (!total) {
			return '0 clients';
		}
		const from = (page - 1) * PAGE_SIZE + 1;
		const to = Math.min(page * PAGE_SIZE, total);
		return `Showing ${from}-${to} of ${total}`;
	}, [page, total]);

	function openForm() {
		if (!canAddClient) {
			return;
		}
		setFormMode('add');
		setEditingClientId(null);
		setForm(emptyForm);
		setShowForm(true);
	}

	function openEditForm(item) {
		if (!canEditClient) {
			return;
		}
		setFormMode('edit');
		setEditingClientId(item.clientId);
		setForm({
			clientName: item.clientName || '',
			email: item.email || '',
			phone: item.phone || '',
			companyName: item.companyName || '',
			address: item.address || '',
			locationLink: item.locationLink || '',
			isActive: Boolean(item.isActive),
		});
		setShowForm(true);
	}

	function closeForm() {
		if (isSaving) {
			return;
		}
		setShowForm(false);
		setEditingClientId(null);
	}

	function updateField(field, value) {
		setForm((current) => ({ ...current, [field]: value }));
	}

	function updateQuery(value) {
		setQuery(value);
		setPage(1);
	}

	async function handleSubmit(event) {
		event.preventDefault();

		if (formMode === 'add' && !canAddClient) {
			showError('You do not have privilege to add a client.');
			return;
		}

		if (formMode === 'edit' && !canEditClient) {
			showError('You do not have privilege to edit a client.');
			return;
		}

		if (!form.clientName.trim() || !form.email.trim()) {
			showError('Enter client name and mail ID to continue.');
			return;
		}

		if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
			showError('Enter a valid mail ID.');
			return;
		}

		if (form.locationLink.trim() && !/^https?:\/\/\S+$/i.test(form.locationLink.trim())) {
			showError('Location link must start with http:// or https://.');
			return;
		}

		setIsSaving(true);
		try {
			if (formMode === 'edit') {
				await updateClient(editingClientId, {
					clientName: form.clientName.trim(),
					email: form.email.trim(),
					phone: form.phone.trim(),
					companyName: form.companyName.trim(),
					address: form.address.trim(),
					locationLink: form.locationLink.trim(),
					isActive: Boolean(form.isActive),
				});
				await loadClients(page, query);
				setViewClient((current) => (
					current && Number(current.clientId) === Number(editingClientId)
						? {
							...current,
							clientName: form.clientName.trim(),
							email: form.email.trim(),
							phone: form.phone.trim(),
							companyName: form.companyName.trim(),
							address: form.address.trim(),
							locationLink: form.locationLink.trim(),
							isActive: Boolean(form.isActive),
						}
						: current
				));
				setShowForm(false);
				setEditingClientId(null);
				showSuccess(form.isActive ? 'Client updated.' : 'Client disabled.');
				return;
			}

			await createClient({
				clientName: form.clientName.trim(),
				email: form.email.trim(),
				phone: form.phone.trim(),
				companyName: form.companyName.trim(),
				address: form.address.trim(),
				locationLink: form.locationLink.trim(),
			});
			await loadClients(1, query);
			setPage(1);
			setShowForm(false);
			showSuccess('Client added.');
		} catch (error) {
			showError(error.details?.[0] || error.message || 'Unable to save client.');
		} finally {
			setIsSaving(false);
		}
	}

	const canShowForm = showForm && ((formMode === 'add' && canAddClient) || (formMode === 'edit' && canEditClient));
	const formModal = canShowForm ? (
		<div className="clients-modal-backdrop" onClick={closeForm}>
			<div
				aria-labelledby="client-form-title"
				aria-modal="true"
				className="clients-modal"
				role="dialog"
				onClick={(event) => event.stopPropagation()}
			>
				<div className="clients-modal-head">
					<h3 id="client-form-title">
						{formMode === 'edit' ? 'Edit Client' : 'Add Client'}
					</h3>
					<button className="clients-modal-close" type="button" onClick={closeForm}>
						Close
					</button>
				</div>

				<form className="clients-form" onSubmit={handleSubmit}>
					<label>
						Client name
						<input
							value={form.clientName}
							onChange={(event) => updateField('clientName', event.target.value)}
						/>
					</label>
					<label>
						Mail ID
						<input
							type="email"
							value={form.email}
							onChange={(event) => updateField('email', event.target.value)}
						/>
					</label>
					<label>
						Number
						<input
							value={form.phone}
							onChange={(event) => updateField('phone', event.target.value)}
						/>
					</label>
					<label>
						Company
						<input
							value={form.companyName}
							onChange={(event) => updateField('companyName', event.target.value)}
						/>
					</label>
					<label>
						Address
						<input
							value={form.address}
							onChange={(event) => updateField('address', event.target.value)}
						/>
					</label>
					<label>
						Location link
						<input
							type="url"
							value={form.locationLink}
							onChange={(event) => updateField('locationLink', event.target.value)}
							placeholder="https://maps.google.com/?q=..."
						/>
					</label>
					{formMode === 'edit' ? (
						<label>
							Active
							<select
								value={form.isActive ? 'enable' : 'disable'}
								onChange={(event) => updateField('isActive', event.target.value === 'enable')}
							>
								<option value="enable">Enable</option>
								<option value="disable">Disable</option>
							</select>
						</label>
					) : null}
					<div className="clients-form-actions">
						<button className="clients-cancel-button" type="button" onClick={closeForm}>
							Cancel
						</button>
						<button className="clients-add-button" type="submit" disabled={isSaving}>
							{isSaving ? 'Saving...' : formMode === 'edit' ? 'Save changes' : 'Create client'}
						</button>
					</div>
				</form>
			</div>
		</div>
	) : null;

	if (showBulkUpload && canBulkUploadClients) {
		return (
			<ClientBulkUploadScreen
				onBack={() => {
					setShowBulkUpload(false);
					loadClients(1, query);
					setPage(1);
				}}
			/>
		);
	}

	if (viewClient) {
		const details = [
			{ label: 'ID number', value: displayValue(viewClient.clientId) },
			{ label: 'Mail ID', value: displayValue(viewClient.email) },
			{ label: 'Number', value: displayValue(viewClient.phone) },
			{ label: 'Company', value: displayValue(viewClient.companyName) },
			{ label: 'Address', value: displayValue(viewClient.address) },
			{ label: 'Location link', value: displayValue(viewClient.locationLink) },
		];

		return (
			<section className="clients-screen">
				<div className="clients-header">
					<div>
						<h2>{viewClient.clientName || 'Client'}</h2>
						<p>{viewClient.isActive ? 'Active client' : 'Disabled client'}</p>
					</div>
					<div className="clients-header-actions">
						{canEditClient ? (
							<button className="clients-add-button" type="button" onClick={() => openEditForm(viewClient)}>
								Edit
							</button>
						) : null}
						<button className="clients-cancel-button" type="button" onClick={() => setViewClient(null)}>
							Back
						</button>
					</div>
				</div>

				<dl className="clients-details">
					{details.map((item) => (
						<div key={item.label}>
							<dt>{item.label}</dt>
							<dd>{item.value}</dd>
						</div>
					))}
					<div>
						<dt>Active</dt>
						<dd>
							<span className={viewClient.isActive ? 'clients-status enable' : 'clients-status disable'}>
								{viewClient.isActive ? 'Enable' : 'Disable'}
							</span>
						</dd>
					</div>
				</dl>
				{formModal}
			</section>
		);
	}

	return (
		<section className="clients-screen">
			<div className="clients-header">
				<div>
					<h2>{showAssignedClients ? 'Assigned clients' : 'All clients'}</h2>
					<p>
						{showAssignedClients
							? `${total} client${total === 1 ? '' : 's'} assigned to you.`
							: `${total} client${total === 1 ? '' : 's'} in the directory.`}
					</p>
				</div>
				<div className="clients-header-actions">
					<input
						className="clients-search"
						placeholder="Search name, mail ID, number, company, or address"
						type="search"
						value={query}
						onChange={(event) => updateQuery(event.target.value)}
					/>
					{canBulkUploadClients ? (
						<button className="clients-cancel-button" type="button" onClick={() => setShowBulkUpload(true)}>
							Bulk Upload
						</button>
					) : null}
					{canAddClient ? (
						<button className="clients-add-button" type="button" onClick={openForm}>
							Add Client
						</button>
					) : null}
				</div>
			</div>

			{isLoading ? <p className="clients-empty">Loading clients...</p> : null}

			{!isLoading && clients.length === 0 ? (
				<p className="clients-empty">{query ? 'No clients match this search.' : 'No clients found.'}</p>
			) : null}

			{!isLoading && clients.length > 0 ? (
				<div className="clients-table-wrap">
					<table className="clients-table">
						<thead>
							<tr>
								<th>ID number</th>
								<th>Name</th>
								<th>Mail ID</th>
								<th>Number</th>
								<th>Company</th>
								<th>Address</th>
								<th>Active</th>
								<th>View</th>
							</tr>
						</thead>
						<tbody>
							{clients.map((item) => (
								<tr key={item.clientId}>
									<td>{displayValue(item.clientId)}</td>
									<td>{displayValue(item.clientName)}</td>
									<td>{displayValue(item.email)}</td>
									<td>{displayValue(item.phone)}</td>
									<td>{displayValue(item.companyName)}</td>
									<td>{displayValue(item.address)}</td>
									<td>
										<span className={item.isActive ? 'clients-status enable' : 'clients-status disable'}>
											{item.isActive ? 'Enable' : 'Disable'}
										</span>
									</td>
									<td>
										<button
											aria-label={`View ${item.clientName || 'client'}`}
											className="clients-view-button"
											type="button"
											onClick={() => setViewClient(item)}
										>
											<ViewIcon />
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			) : null}

			{!isLoading && total > 0 ? (
				<div className="clients-pager">
					<span>{pageLabel}</span>
					<div className="clients-pager-actions">
						<button
							className="clients-cancel-button"
							disabled={page <= 1}
							type="button"
							onClick={() => setPage((current) => Math.max(1, current - 1))}
						>
							Previous
						</button>
						<span>Page {page} of {totalPages}</span>
						<button
							className="clients-cancel-button"
							disabled={page >= totalPages}
							type="button"
							onClick={() => setPage((current) => current + 1)}
						>
							Next
						</button>
					</div>
				</div>
			) : null}

			{formModal}
		</section>
	);
}
