import { useEffect, useMemo, useState } from 'react';
import {
	assignPrivilegeToGroups,
	createPrivilegeAction,
	deletePrivilegeAction,
	deletePrivilegeEmployeeGrant,
	getPrivilegeAction,
	getPrivilegeActions,
	getPrivilegeGroups,
} from '../../api/privileges.js';
import { usePopup } from '../popup/index.js';
import './PrivilegesScreen.css';

const PAGE_SIZE = 5;

const emptyForm = {
	actionName: '',
	actionCode: '',
};

export default function PrivilegesScreen() {
	const { showSuccess, showError, showConfirm } = usePopup();
	const [actions, setActions] = useState([]);
	const [page, setPage] = useState(1);
	const [query, setQuery] = useState('');
	const [total, setTotal] = useState(0);
	const [totalPages, setTotalPages] = useState(1);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [showForm, setShowForm] = useState(false);
	const [form, setForm] = useState(emptyForm);
	const [reloadKey, setReloadKey] = useState(0);
	const [viewAction, setViewAction] = useState(null);
	const [viewEmployees, setViewEmployees] = useState([]);
	const [viewPage, setViewPage] = useState(1);
	const [viewTotal, setViewTotal] = useState(0);
	const [viewTotalPages, setViewTotalPages] = useState(1);
	const [isViewLoading, setIsViewLoading] = useState(false);
	const [viewReloadKey, setViewReloadKey] = useState(0);
	const [showAssignForm, setShowAssignForm] = useState(false);
	const [assignGroups, setAssignGroups] = useState([]);
	const [selectedGroupIds, setSelectedGroupIds] = useState([]);

	useEffect(() => {
		let isMounted = true;
		const timer = setTimeout(() => {
			setIsLoading(true);

			getPrivilegeActions({ page, pageSize: PAGE_SIZE, search: query.trim() })
				.then((data) => {
					if (!isMounted) {
						return;
					}
					setActions(data.actions || []);
					setTotal(data.total || 0);
					setTotalPages(data.totalPages || 1);
					setPage(data.page || page);
				})
				.catch((error) => {
					if (isMounted) {
						showError(error.message || 'Unable to load privileges.');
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
	}, [page, query, reloadKey, showError]);

	const pageLabel = useMemo(() => {
		if (!total) {
			return '0 privileges';
		}
		const from = (page - 1) * PAGE_SIZE + 1;
		const to = Math.min(page * PAGE_SIZE, total);
		return `Showing ${from}-${to} of ${total}`;
	}, [page, total]);

	const viewPageLabel = useMemo(() => {
		if (!viewTotal) {
			return '0 employees';
		}
		const from = (viewPage - 1) * PAGE_SIZE + 1;
		const to = Math.min(viewPage * PAGE_SIZE, viewTotal);
		return `Showing ${from}-${to} of ${viewTotal}`;
	}, [viewPage, viewTotal]);

	useEffect(() => {
		if (!viewAction?.actionId) {
			return undefined;
		}

		let isMounted = true;
		setIsViewLoading(true);

		getPrivilegeAction(viewAction.actionId, { page: viewPage, pageSize: PAGE_SIZE })
			.then((data) => {
				if (!isMounted) {
					return;
				}
				setViewAction({
					actionId: data.actionId,
					actionName: data.actionName,
					actionCode: data.actionCode,
					userLevel: data.userLevel,
				});
				setViewEmployees(data.employees || []);
				setViewTotal(data.total || 0);
				setViewTotalPages(data.totalPages || 1);
				setViewPage(data.page || viewPage);
			})
			.catch((error) => {
				if (isMounted) {
					setViewAction(null);
					showError(error.message || 'Unable to load privilege.');
				}
			})
			.finally(() => {
				if (isMounted) {
					setIsViewLoading(false);
				}
			});

		return () => {
			isMounted = false;
		};
	}, [viewAction?.actionId, viewPage, viewReloadKey, showError]);

	function updateQuery(value) {
		setQuery(value);
		setPage(1);
	}

	function openForm() {
		setForm(emptyForm);
		setShowForm(true);
	}

	function closeForm() {
		if (isSaving) {
			return;
		}
		setShowForm(false);
		setForm(emptyForm);
	}

	function updateField(field, value) {
		setForm((current) => ({ ...current, [field]: value }));
	}

	async function handleAdd(event) {
		event.preventDefault();

		if (!form.actionName.trim() || !form.actionCode.trim()) {
			showError('Enter privilege name and action code to continue.');
			return;
		}

		setIsSaving(true);
		try {
			await createPrivilegeAction({
				actionName: form.actionName.trim(),
				actionCode: form.actionCode.trim(),
			});
			setShowForm(false);
			setForm(emptyForm);
			setPage(Math.max(1, Math.ceil((total + 1) / PAGE_SIZE)));
			setReloadKey((current) => current + 1);
			showSuccess('Privilege added.');
		} catch (error) {
			showError(error.details?.[0] || error.message || 'Unable to add privilege.');
		} finally {
			setIsSaving(false);
		}
	}

	function openView(action) {
		setViewAction(action);
		setViewEmployees([]);
		setViewPage(1);
		setViewTotal(0);
		setViewTotalPages(1);
		setViewReloadKey((current) => current + 1);
	}

	function closeView() {
		setViewAction(null);
		setViewEmployees([]);
		setViewPage(1);
		setViewTotal(0);
		setViewTotalPages(1);
		setIsViewLoading(false);
		setShowAssignForm(false);
		setAssignGroups([]);
		setSelectedGroupIds([]);
	}

	async function openAssignForm() {
		try {
			const data = await getPrivilegeGroups();
			setAssignGroups(data.groups || []);
			setSelectedGroupIds([]);
			setShowAssignForm(true);
		} catch (error) {
			showError(error.message || 'Unable to load groups.');
		}
	}

	function closeAssignForm() {
		if (isSaving) {
			return;
		}
		setShowAssignForm(false);
		setSelectedGroupIds([]);
	}

	function updateSelectedGroups(event) {
		const nextIds = Array.from(event.target.selectedOptions).map((option) => option.value);
		setSelectedGroupIds(nextIds);
	}

	async function handleAssign(event) {
		event.preventDefault();

		if (!selectedGroupIds.length) {
			showError('Select at least one group.');
			return;
		}

		setIsSaving(true);
		try {
			await assignPrivilegeToGroups(
				viewAction.actionId,
				selectedGroupIds.map((groupId) => Number(groupId)),
			);
			setShowAssignForm(false);
			setSelectedGroupIds([]);
			setViewPage(1);
			setViewReloadKey((current) => current + 1);
			showSuccess('Privilege assigned.');
		} catch (error) {
			showError(error.details?.[0] || error.message || 'Unable to assign privilege.');
		} finally {
			setIsSaving(false);
		}
	}

	async function requestDeleteEmployee(employee) {
		const confirmed = await showConfirm({
			title: 'Delete privilege',
			message: `Delete ${viewAction.actionName || 'this privilege'} for ${employee.name || 'this employee'} (${employee.groupName || 'no category'})?`,
			confirmLabel: 'Delete',
			cancelLabel: 'Cancel',
		});

		if (!confirmed) {
			return;
		}

		setIsSaving(true);
		try {
			await deletePrivilegeEmployeeGrant(viewAction.actionId, employee.employeeId);
			const nextPage = viewEmployees.length === 1 && viewPage > 1 ? viewPage - 1 : viewPage;
			setViewPage(nextPage);
			setViewReloadKey((current) => current + 1);
			showSuccess('Privilege group entry deleted.');
		} catch (error) {
			showError(error.message || 'Unable to delete privilege group entry.');
		} finally {
			setIsSaving(false);
		}
	}

	async function requestDelete(action) {
		if (action.actionCode === 'privileges' || action.userLevel === 'privileges') {
			showError('The Privileges action cannot be deleted.');
			return;
		}

		const confirmed = await showConfirm({
			title: 'Delete privilege',
			message: `Delete ${action.actionName || 'this privilege'} (${action.actionCode || 'no code'}) and its related employee group entries?`,
			confirmLabel: 'Delete',
			cancelLabel: 'Cancel',
		});

		if (!confirmed) {
			return;
		}

		setIsSaving(true);
		try {
			await deletePrivilegeAction(action.actionId);
			const nextPage = actions.length === 1 && page > 1 ? page - 1 : page;
			setPage(nextPage);
			setReloadKey((current) => current + 1);
			showSuccess('Privilege deleted.');
		} catch (error) {
			showError(error.message || 'Unable to delete privilege.');
		} finally {
			setIsSaving(false);
		}
	}

	if (viewAction) {
		return (
			<section className="privileges-screen">
				<div className="privileges-header">
					<div>
						<h2>{viewAction.actionName || 'Privilege'}</h2>
						<p>
							{isViewLoading
								? 'Loading employees...'
								: `${viewTotal} employee${viewTotal === 1 ? '' : 's'} with this privilege.`}
						</p>
					</div>
					<div className="privileges-header-actions">
						<button className="privileges-add-button" type="button" onClick={openAssignForm}>
							Assign privilege
						</button>
						<button className="privileges-page-button" type="button" onClick={closeView}>
							Back
						</button>
					</div>
				</div>

				{isViewLoading ? <p className="privileges-empty">Loading employees...</p> : null}

				{!isViewLoading && viewEmployees.length === 0 ? (
					<p className="privileges-empty">No employees have this privilege.</p>
				) : null}

				{!isViewLoading && viewEmployees.length > 0 ? (
					<div className="privileges-table-wrap">
						<table className="privileges-table">
							<thead>
								<tr>
									<th>Name</th>
									<th>Category</th>
									<th>Delete</th>
								</tr>
							</thead>
							<tbody>
								{viewEmployees.map((employee) => (
									<tr key={employee.employeeId}>
										<td>{employee.name || '—'}</td>
										<td>{employee.groupName || '—'}</td>
										<td>
											<button
												className="privileges-row-delete"
												disabled={isSaving}
												type="button"
												onClick={() => requestDeleteEmployee(employee)}
											>
												Delete
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : null}

				{!isViewLoading && viewTotal > 0 ? (
					<div className="privileges-pager">
						<span>{viewPageLabel}</span>
						<div className="privileges-pager-actions">
							<button
								className="privileges-page-button"
								disabled={viewPage <= 1}
								type="button"
								onClick={() => setViewPage((current) => Math.max(1, current - 1))}
							>
								Previous
							</button>
							<span>Page {viewPage} of {viewTotalPages}</span>
							<button
								className="privileges-page-button"
								disabled={viewPage >= viewTotalPages}
								type="button"
								onClick={() => setViewPage((current) => current + 1)}
							>
								Next
							</button>
						</div>
					</div>
				) : null}

				{showAssignForm ? (
					<div className="privileges-modal-backdrop" onClick={closeAssignForm}>
						<div
							aria-labelledby="privilege-assign-title"
							aria-modal="true"
							className="privileges-modal"
							role="dialog"
							onClick={(event) => event.stopPropagation()}
						>
							<div className="privileges-modal-head">
								<h3 id="privilege-assign-title">Assign privilege</h3>
								<button className="privileges-modal-close" type="button" onClick={closeAssignForm}>
									Close
								</button>
							</div>
							<form className="privileges-form" onSubmit={handleAssign}>
								<p className="privileges-assign-name">{viewAction.actionName || 'Privilege'}</p>
								<label>
									Group name
									<select
										multiple
										size={Math.min(8, Math.max(4, assignGroups.length))}
										value={selectedGroupIds}
										onChange={updateSelectedGroups}
									>
										{assignGroups.map((group) => (
											<option key={group.groupId} value={group.groupId}>
												{group.groupName}
											</option>
										))}
									</select>
								</label>
								<div className="privileges-form-actions">
									<button className="privileges-page-button" type="button" onClick={closeAssignForm}>
										Cancel
									</button>
									<button className="privileges-add-button" type="submit" disabled={isSaving}>
										{isSaving ? 'Saving...' : 'Assign privilege'}
									</button>
								</div>
							</form>
						</div>
					</div>
				) : null}
			</section>
		);
	}

	return (
		<section className="privileges-screen">
			<div className="privileges-header">
				<div>
					<h2>Privilege actions</h2>
					<p>{total} privilege{total === 1 ? '' : 's'} in the catalog.</p>
				</div>
				<div className="privileges-header-actions">
					<input
						className="privileges-search"
						placeholder="Search privilege name"
						type="search"
						value={query}
						onChange={(event) => updateQuery(event.target.value)}
					/>
					<button className="privileges-add-button" type="button" onClick={openForm}>
						Add Privileges
					</button>
				</div>
			</div>

			{isLoading ? <p className="privileges-empty">Loading privileges...</p> : null}

			{!isLoading && actions.length === 0 ? (
				<p className="privileges-empty">{query ? 'No privileges match this search.' : 'No privilege actions found.'}</p>
			) : null}

			{!isLoading && actions.length > 0 ? (
				<div className="privileges-table-wrap">
					<table className="privileges-table">
						<thead>
							<tr>
								<th>Action name</th>
								<th>Action code</th>
								<th>View</th>
								<th>Delete</th>
							</tr>
						</thead>
						<tbody>
							{actions.map((item) => (
								<tr key={item.actionId}>
									<td>{item.actionName || '—'}</td>
									<td>{item.actionCode || '—'}</td>
									<td>
										<button
											className="privileges-row-view"
											type="button"
											onClick={() => openView(item)}
										>
											View
										</button>
									</td>
									<td>
										<button
											className="privileges-row-delete"
											disabled={isSaving || item.actionCode === 'privileges' || item.userLevel === 'privileges'}
											type="button"
											onClick={() => requestDelete(item)}
										>
											Delete
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			) : null}

			{!isLoading && total > 0 ? (
				<div className="privileges-pager">
					<span>{pageLabel}</span>
					<div className="privileges-pager-actions">
						<button
							className="privileges-page-button"
							disabled={page <= 1}
							type="button"
							onClick={() => setPage((current) => Math.max(1, current - 1))}
						>
							Previous
						</button>
						<span>Page {page} of {totalPages}</span>
						<button
							className="privileges-page-button"
							disabled={page >= totalPages}
							type="button"
							onClick={() => setPage((current) => current + 1)}
						>
							Next
						</button>
					</div>
				</div>
			) : null}

			{showForm ? (
				<div className="privileges-modal-backdrop" onClick={closeForm}>
					<div
						aria-labelledby="privilege-form-title"
						aria-modal="true"
						className="privileges-modal"
						role="dialog"
						onClick={(event) => event.stopPropagation()}
					>
						<div className="privileges-modal-head">
							<h3 id="privilege-form-title">Add Privileges</h3>
							<button className="privileges-modal-close" type="button" onClick={closeForm}>
								Close
							</button>
						</div>
						<form className="privileges-form" onSubmit={handleAdd}>
							<label>
								Privilege name
								<input
									value={form.actionName}
									onChange={(event) => updateField('actionName', event.target.value)}
								/>
							</label>
							<label>
								Action code
								<input
									value={form.actionCode}
									onChange={(event) => updateField('actionCode', event.target.value)}
								/>
							</label>
							<div className="privileges-form-actions">
								<button className="privileges-page-button" type="button" onClick={closeForm}>
									Cancel
								</button>
								<button className="privileges-add-button" type="submit" disabled={isSaving}>
									{isSaving ? 'Saving...' : 'Create privilege'}
								</button>
							</div>
						</form>
					</div>
				</div>
			) : null}
		</section>
	);
}
