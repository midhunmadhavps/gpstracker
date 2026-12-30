import { useEffect, useMemo, useState } from 'react';
import {
	assignPrivilegeToEmployees,
	assignPrivilegeToGroups,
	createPrivilegeAction,
	deletePrivilegeAction,
	deletePrivilegeEmployeeGrant,
	deletePrivilegeGroupGrant,
	getPrivilegeActions,
	getPrivilegeAssignEmployees,
	getPrivilegeAssignedGroups,
	getPrivilegeCustomEmployees,
	getPrivilegeGroups,
} from '../../api/privileges.js';
import { usePopup } from '../popup/index.js';
import './PrivilegesScreen.css';

const PAGE_SIZE = 5;

const emptyForm = {
	actionName: '',
	actionCode: '',
};

function PrivilegeTabShape({ variant }) {
	if (variant === 'start') {
		return (
			<svg className="privileges-tab-shape start" viewBox="0 0 270 56" aria-hidden="true">
				<path
					d="M0 0H198C214 0 218 7 218 16C218 30 223 41 236 49C244 54 252 56 270 56H0V0Z"
					fill="#ffffff"
				/>
			</svg>
		);
	}

	return (
		<svg className="privileges-tab-shape middle" viewBox="0 0 300 56" aria-hidden="true">
			<path
				d="M70 0H230C246 0 250 7 250 16C250 30 255 41 268 49C276 54 284 56 292 56H8C16 56 24 54 32 49C45 41 50 30 50 16C50 7 54 0 70 0Z"
				fill="#ffffff"
			/>
		</svg>
	);
}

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
	const [viewTab, setViewTab] = useState('group');
	const [assignedGroups, setAssignedGroups] = useState([]);
	const [groupPage, setGroupPage] = useState(1);
	const [groupQuery, setGroupQuery] = useState('');
	const [groupTotal, setGroupTotal] = useState(0);
	const [groupTotalPages, setGroupTotalPages] = useState(1);
	const [isGroupLoading, setIsGroupLoading] = useState(false);
	const [groupReloadKey, setGroupReloadKey] = useState(0);
	const [customEmployees, setCustomEmployees] = useState([]);
	const [customPage, setCustomPage] = useState(1);
	const [customQuery, setCustomQuery] = useState('');
	const [customTotal, setCustomTotal] = useState(0);
	const [customTotalPages, setCustomTotalPages] = useState(1);
	const [isCustomLoading, setIsCustomLoading] = useState(false);
	const [customReloadKey, setCustomReloadKey] = useState(0);
	const [showAssignForm, setShowAssignForm] = useState(false);
	const [assignGroups, setAssignGroups] = useState([]);
	const [selectedGroupIds, setSelectedGroupIds] = useState([]);
	const [showCustomAssignForm, setShowCustomAssignForm] = useState(false);
	const [assignEmployees, setAssignEmployees] = useState([]);
	const [assignEmployeeQuery, setAssignEmployeeQuery] = useState('');
	const [assignEmployeePage, setAssignEmployeePage] = useState(1);
	const [assignEmployeeTotal, setAssignEmployeeTotal] = useState(0);
	const [assignEmployeeTotalPages, setAssignEmployeeTotalPages] = useState(1);
	const [isAssignEmployeeLoading, setIsAssignEmployeeLoading] = useState(false);
	const [assignEmployeeReloadKey, setAssignEmployeeReloadKey] = useState(0);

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

	const groupPageLabel = useMemo(() => {
		if (!groupTotal) {
			return '0 groups';
		}
		const from = (groupPage - 1) * PAGE_SIZE + 1;
		const to = Math.min(groupPage * PAGE_SIZE, groupTotal);
		return `Showing ${from}-${to} of ${groupTotal}`;
	}, [groupPage, groupTotal]);

	const customPageLabel = useMemo(() => {
		if (!customTotal) {
			return '0 employees';
		}
		const from = (customPage - 1) * PAGE_SIZE + 1;
		const to = Math.min(customPage * PAGE_SIZE, customTotal);
		return `Showing ${from}-${to} of ${customTotal}`;
	}, [customPage, customTotal]);

	const assignEmployeePageLabel = useMemo(() => {
		if (!assignEmployeeTotal) {
			return '0 employees';
		}
		const from = (assignEmployeePage - 1) * PAGE_SIZE + 1;
		const to = Math.min(assignEmployeePage * PAGE_SIZE, assignEmployeeTotal);
		return `Showing ${from}-${to} of ${assignEmployeeTotal}`;
	}, [assignEmployeePage, assignEmployeeTotal]);

	useEffect(() => {
		if (!viewAction?.actionId || viewTab !== 'group') {
			return undefined;
		}

		let isMounted = true;
		const timer = setTimeout(() => {
			setIsGroupLoading(true);

			getPrivilegeAssignedGroups(viewAction.actionId, {
				page: groupPage,
				pageSize: PAGE_SIZE,
				search: groupQuery.trim(),
			})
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
					setAssignedGroups(data.groups || []);
					setGroupTotal(data.total || 0);
					setGroupTotalPages(data.totalPages || 1);
					setGroupPage(data.page || groupPage);
				})
				.catch((error) => {
					if (isMounted) {
						setViewAction(null);
						showError(error.message || 'Unable to load privilege groups.');
					}
				})
				.finally(() => {
					if (isMounted) {
						setIsGroupLoading(false);
					}
				});
		}, groupQuery ? 250 : 0);

		return () => {
			isMounted = false;
			clearTimeout(timer);
		};
	}, [viewAction?.actionId, viewTab, groupPage, groupQuery, groupReloadKey, showError]);

	useEffect(() => {
		if (!viewAction?.actionId || viewTab !== 'custom') {
			return undefined;
		}

		let isMounted = true;
		const timer = setTimeout(() => {
			setIsCustomLoading(true);

			getPrivilegeCustomEmployees(viewAction.actionId, {
				page: customPage,
				pageSize: PAGE_SIZE,
				search: customQuery.trim(),
			})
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
					setCustomEmployees(data.employees || []);
					setCustomTotal(data.total || 0);
					setCustomTotalPages(data.totalPages || 1);
					setCustomPage(data.page || customPage);
				})
				.catch((error) => {
					if (isMounted) {
						showError(error.message || 'Unable to load custom privilege employees.');
					}
				})
				.finally(() => {
					if (isMounted) {
						setIsCustomLoading(false);
					}
				});
		}, customQuery ? 250 : 0);

		return () => {
			isMounted = false;
			clearTimeout(timer);
		};
	}, [viewAction?.actionId, viewTab, customPage, customQuery, customReloadKey, showError]);

	useEffect(() => {
		if (!showCustomAssignForm || !viewAction?.actionId) {
			return undefined;
		}

		let isMounted = true;
		const timer = setTimeout(() => {
			setIsAssignEmployeeLoading(true);

			getPrivilegeAssignEmployees(viewAction.actionId, {
				page: assignEmployeePage,
				pageSize: PAGE_SIZE,
				search: assignEmployeeQuery.trim(),
			})
				.then((data) => {
					if (!isMounted) {
						return;
					}
					setAssignEmployees(data.employees || []);
					setAssignEmployeeTotal(data.total || 0);
					setAssignEmployeeTotalPages(data.totalPages || 1);
					setAssignEmployeePage(data.page || assignEmployeePage);
				})
				.catch((error) => {
					if (isMounted) {
						showError(error.message || 'Unable to load employees.');
					}
				})
				.finally(() => {
					if (isMounted) {
						setIsAssignEmployeeLoading(false);
					}
				});
		}, assignEmployeeQuery ? 250 : 0);

		return () => {
			isMounted = false;
			clearTimeout(timer);
		};
	}, [
		showCustomAssignForm,
		viewAction?.actionId,
		assignEmployeePage,
		assignEmployeeQuery,
		assignEmployeeReloadKey,
		showError,
	]);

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
		setViewTab('group');
		setAssignedGroups([]);
		setGroupPage(1);
		setGroupQuery('');
		setGroupTotal(0);
		setGroupTotalPages(1);
		setCustomEmployees([]);
		setCustomPage(1);
		setCustomQuery('');
		setCustomTotal(0);
		setCustomTotalPages(1);
		setGroupReloadKey((current) => current + 1);
		setCustomReloadKey((current) => current + 1);
	}

	function closeView() {
		setViewAction(null);
		setViewTab('group');
		setAssignedGroups([]);
		setCustomEmployees([]);
		setShowAssignForm(false);
		setAssignGroups([]);
		setSelectedGroupIds([]);
		setShowCustomAssignForm(false);
		setAssignEmployees([]);
		setAssignEmployeeQuery('');
		setAssignEmployeePage(1);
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
			setGroupPage(1);
			setGroupReloadKey((current) => current + 1);
			showSuccess('Department privilege assigned.');
		} catch (error) {
			showError(error.details?.[0] || error.message || 'Unable to assign group privilege.');
		} finally {
			setIsSaving(false);
		}
	}

	function openCustomAssignForm() {
		setAssignEmployeeQuery('');
		setAssignEmployeePage(1);
		setAssignEmployees([]);
		setShowCustomAssignForm(true);
		setAssignEmployeeReloadKey((current) => current + 1);
	}

	function closeCustomAssignForm() {
		if (isSaving) {
			return;
		}
		setShowCustomAssignForm(false);
		setAssignEmployees([]);
		setAssignEmployeeQuery('');
		setAssignEmployeePage(1);
	}

	async function handleCustomAssign(employee) {
		if (employee.alreadyAssigned) {
			return;
		}

		setIsSaving(true);
		try {
			await assignPrivilegeToEmployees(viewAction.actionId, [employee.employeeId]);
			setAssignEmployeeReloadKey((current) => current + 1);
			setCustomPage(1);
			setCustomReloadKey((current) => current + 1);
			showSuccess('Custom privilege assigned.');
		} catch (error) {
			showError(error.details?.[0] || error.message || 'Unable to assign custom privilege.');
		} finally {
			setIsSaving(false);
		}
	}

	async function requestDeleteGroup(group) {
		const confirmed = await showConfirm({
			title: 'Delete privilege',
			message: `Delete ${viewAction.actionName || 'this privilege'} for ${group.groupName || 'this department'}?`,
			confirmLabel: 'Delete',
			cancelLabel: 'Cancel',
		});

		if (!confirmed) {
			return;
		}

		setIsSaving(true);
		try {
			await deletePrivilegeGroupGrant(viewAction.actionId, group.groupId);
			const nextPage = assignedGroups.length === 1 && groupPage > 1 ? groupPage - 1 : groupPage;
			setGroupPage(nextPage);
			setGroupReloadKey((current) => current + 1);
			showSuccess('Privilege group entry deleted.');
		} catch (error) {
			showError(error.message || 'Unable to delete privilege group entry.');
		} finally {
			setIsSaving(false);
		}
	}

	async function requestDeleteEmployee(employee) {
		const confirmed = await showConfirm({
			title: 'Delete privilege',
			message: `Delete ${viewAction.actionName || 'this privilege'} for ${employee.name || 'this employee'} (${employee.groupName || 'no department'})?`,
			confirmLabel: 'Delete',
			cancelLabel: 'Cancel',
		});

		if (!confirmed) {
			return;
		}

		setIsSaving(true);
		try {
			await deletePrivilegeEmployeeGrant(viewAction.actionId, employee.employeeId);
			const nextPage = customEmployees.length === 1 && customPage > 1 ? customPage - 1 : customPage;
			setCustomPage(nextPage);
			setCustomReloadKey((current) => current + 1);
			setAssignEmployeeReloadKey((current) => current + 1);
			showSuccess('Custom privilege entry deleted.');
		} catch (error) {
			showError(error.message || 'Unable to delete custom privilege entry.');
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
							{viewTab === 'group'
								? (isGroupLoading
									? 'Loading departments...'
									: `${groupTotal} department${groupTotal === 1 ? '' : 's'} with this privilege.`)
								: (isCustomLoading
									? 'Loading employees...'
									: `${customTotal} employee${customTotal === 1 ? '' : 's'} with this custom privilege.`)}
						</p>
					</div>
					<div className="privileges-header-actions">
						<button className="privileges-page-button" type="button" onClick={closeView}>
							Back
						</button>
					</div>
				</div>

				<div className="privileges-tabs" role="tablist" aria-label="Privilege assignment sections">
					<button
						aria-selected={viewTab === 'group'}
						className={viewTab === 'group' ? 'privileges-tab active' : 'privileges-tab'}
						role="tab"
						type="button"
						onClick={() => setViewTab('group')}
					>
						{viewTab === 'group' ? <PrivilegeTabShape variant="start" /> : null}
						<span>Assign Department Privileges</span>
					</button>
					<button
						aria-selected={viewTab === 'custom'}
						className={viewTab === 'custom' ? 'privileges-tab active' : 'privileges-tab'}
						role="tab"
						type="button"
						onClick={() => setViewTab('custom')}
					>
						{viewTab === 'custom' ? <PrivilegeTabShape variant="middle" /> : null}
						<span>Assign Custom Privilege</span>
					</button>
				</div>

				{viewTab === 'group' ? (
					<>
						<div className="privileges-header">
							<div>
								<h3>Assigned departments</h3>
							</div>
							<div className="privileges-header-actions">
								<input
									className="privileges-search"
									placeholder="Search department name"
									type="search"
									value={groupQuery}
									onChange={(event) => {
										setGroupQuery(event.target.value);
										setGroupPage(1);
									}}
								/>
								<button className="privileges-add-button" type="button" onClick={openAssignForm}>
									Assign Department Privileges
								</button>
							</div>
						</div>

						{isGroupLoading ? <p className="privileges-empty">Loading departments...</p> : null}

						{!isGroupLoading && assignedGroups.length === 0 ? (
							<p className="privileges-empty">
								{groupQuery ? 'No departments match this search.' : 'No departments have this privilege.'}
							</p>
						) : null}

						{!isGroupLoading && assignedGroups.length > 0 ? (
							<div className="privileges-table-wrap">
								<table className="privileges-table">
									<thead>
										<tr>
											<th>Department</th>
											<th>Delete</th>
										</tr>
									</thead>
									<tbody>
										{assignedGroups.map((group) => (
											<tr key={group.groupId}>
												<td>{group.groupName || '—'}</td>
												<td>
													<button
														className="privileges-row-delete"
														disabled={isSaving}
														type="button"
														onClick={() => requestDeleteGroup(group)}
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

						{!isGroupLoading && groupTotal > 0 ? (
							<div className="privileges-pager">
								<span>{groupPageLabel}</span>
								<div className="privileges-pager-actions">
									<button
										className="privileges-page-button"
										disabled={groupPage <= 1}
										type="button"
										onClick={() => setGroupPage((current) => Math.max(1, current - 1))}
									>
										Previous
									</button>
									<span>Page {groupPage} of {groupTotalPages}</span>
									<button
										className="privileges-page-button"
										disabled={groupPage >= groupTotalPages}
										type="button"
										onClick={() => setGroupPage((current) => current + 1)}
									>
										Next
									</button>
								</div>
							</div>
						) : null}
					</>
				) : (
					<>
						<div className="privileges-header">
							<div>
								<h3>Assigned employees</h3>
							</div>
							<div className="privileges-header-actions">
								<input
									className="privileges-search"
									placeholder="Search employee name"
									type="search"
									value={customQuery}
									onChange={(event) => {
										setCustomQuery(event.target.value);
										setCustomPage(1);
									}}
								/>
								<button className="privileges-add-button" type="button" onClick={openCustomAssignForm}>
									Assign Custom Privilege
								</button>
							</div>
						</div>

						{isCustomLoading ? <p className="privileges-empty">Loading employees...</p> : null}

						{!isCustomLoading && customEmployees.length === 0 ? (
							<p className="privileges-empty">
								{customQuery ? 'No employees match this search.' : 'No employees have this custom privilege.'}
							</p>
						) : null}

						{!isCustomLoading && customEmployees.length > 0 ? (
							<div className="privileges-table-wrap">
								<table className="privileges-table">
									<thead>
										<tr>
											<th>Name</th>
											<th>Department</th>
											<th>Delete</th>
										</tr>
									</thead>
									<tbody>
										{customEmployees.map((employee) => (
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

						{!isCustomLoading && customTotal > 0 ? (
							<div className="privileges-pager">
								<span>{customPageLabel}</span>
								<div className="privileges-pager-actions">
									<button
										className="privileges-page-button"
										disabled={customPage <= 1}
										type="button"
										onClick={() => setCustomPage((current) => Math.max(1, current - 1))}
									>
										Previous
									</button>
									<span>Page {customPage} of {customTotalPages}</span>
									<button
										className="privileges-page-button"
										disabled={customPage >= customTotalPages}
										type="button"
										onClick={() => setCustomPage((current) => current + 1)}
									>
										Next
									</button>
								</div>
							</div>
						) : null}
					</>
				)}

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
								<h3 id="privilege-assign-title">Assign Department Privileges</h3>
								<button className="privileges-modal-close" type="button" onClick={closeAssignForm}>
									Close
								</button>
							</div>
							<form className="privileges-form" onSubmit={handleAssign}>
								<p className="privileges-assign-name">{viewAction.actionName || 'Privilege'}</p>
								<label>
									Department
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
										{isSaving ? 'Saving...' : 'Assign Department Privileges'}
									</button>
								</div>
							</form>
						</div>
					</div>
				) : null}

				{showCustomAssignForm ? (
					<div className="privileges-modal-backdrop" onClick={closeCustomAssignForm}>
						<div
							aria-labelledby="privilege-custom-assign-title"
							aria-modal="true"
							className="privileges-modal privileges-assign-modal"
							role="dialog"
							onClick={(event) => event.stopPropagation()}
						>
							<div className="privileges-modal-head">
								<h3 id="privilege-custom-assign-title">Assign Custom Privilege</h3>
								<button className="privileges-modal-close" type="button" onClick={closeCustomAssignForm}>
									Close
								</button>
							</div>
							<p className="privileges-assign-name">{viewAction.actionName || 'Privilege'}</p>
							<input
								className="privileges-search privileges-modal-search"
								placeholder="Search employee name"
								type="search"
								value={assignEmployeeQuery}
								onChange={(event) => {
									setAssignEmployeeQuery(event.target.value);
									setAssignEmployeePage(1);
								}}
							/>

							{isAssignEmployeeLoading ? <p className="privileges-empty">Loading employees...</p> : null}

							{!isAssignEmployeeLoading && assignEmployees.length === 0 ? (
								<p className="privileges-empty">
									{assignEmployeeQuery ? 'No employees match this search.' : 'No employees found.'}
								</p>
							) : null}

							{!isAssignEmployeeLoading && assignEmployees.length > 0 ? (
								<div className="privileges-table-wrap privileges-assign-table">
									<table className="privileges-table">
										<thead>
											<tr>
												<th>Name</th>
												<th>Department</th>
												<th>Assign</th>
											</tr>
										</thead>
										<tbody>
											{assignEmployees.map((employee) => (
												<tr key={employee.employeeId}>
													<td>{employee.name || '—'}</td>
													<td>{employee.groupName || '—'}</td>
													<td>
														<button
															className="privileges-row-view"
															disabled={employee.alreadyAssigned || isSaving}
															type="button"
															onClick={() => handleCustomAssign(employee)}
														>
															{employee.alreadyAssigned ? 'Assigned' : 'Assign'}
														</button>
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							) : null}

							{!isAssignEmployeeLoading && assignEmployeeTotal > 0 ? (
								<div className="privileges-pager">
									<span>{assignEmployeePageLabel}</span>
									<div className="privileges-pager-actions">
										<button
											className="privileges-page-button"
											disabled={assignEmployeePage <= 1}
											type="button"
											onClick={() => setAssignEmployeePage((current) => Math.max(1, current - 1))}
										>
											Previous
										</button>
										<span>Page {assignEmployeePage} of {assignEmployeeTotalPages}</span>
										<button
											className="privileges-page-button"
											disabled={assignEmployeePage >= assignEmployeeTotalPages}
											type="button"
											onClick={() => setAssignEmployeePage((current) => current + 1)}
										>
											Next
										</button>
									</div>
								</div>
							) : null}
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
