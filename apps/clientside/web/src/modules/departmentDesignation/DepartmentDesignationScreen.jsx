import { useEffect, useMemo, useState } from 'react';
import { hasPrivilege } from '../../../../shared/src/modules/privileges/index.js';
import {
	createDepartment,
	createDesignation,
	deleteDepartment,
	deleteDesignation,
	getDepartmentOptions,
	getDepartments,
	getDesignations,
	updateDepartment,
	updateDesignation,
} from '../../api/departmentDesignation.js';
import { usePopup } from '../popup/index.js';
import './DepartmentDesignationScreen.css';

const PAGE_SIZE = 5;

const emptyDepartmentForm = {
	departmentName: '',
	departmentCode: '',
};

const emptyDesignationForm = {
	departmentId: '',
	designationName: '',
	designationCode: '',
};

function TabShape({ variant }) {
	if (variant === 'start') {
		return (
			<svg className="department-designation-tab-shape start" viewBox="0 0 230 56" aria-hidden="true">
				<path
					d="M0 0H168C184 0 188 7 188 16C188 30 193 41 206 49C214 54 222 56 230 56H0V0Z"
					fill="#ffffff"
				/>
			</svg>
		);
	}

	return (
		<svg className="department-designation-tab-shape middle" viewBox="0 0 260 56" aria-hidden="true">
			<path
				d="M70 0H190C206 0 210 7 210 16C210 30 215 41 228 49C236 54 244 56 252 56H8C16 56 24 54 32 49C45 41 50 30 50 16C50 7 54 0 70 0Z"
				fill="#ffffff"
			/>
		</svg>
	);
}

function employeeDetails(employees = []) {
	return employees.map((employee) => ({
		label: employee.employeeCode || employee.name || `Employee ${employee.employeeId}`,
		value: [employee.name, employee.email].filter(Boolean).join(' · ') || 'Employee',
	}));
}

function designationDetails(designations = []) {
	return designations.map((designation) => ({
		label: designation.designationCode || designation.designationName,
		value: designation.designationName || 'Designation',
	}));
}

export default function DepartmentDesignationScreen({ employee }) {
	const { showSuccess, showError, showInfo, showConfirm } = usePopup();
	const canAdd = hasPrivilege(employee, 'department_designation_add_privilege');
	const canEdit = hasPrivilege(employee, 'department_designation_edit_privilege');
	const [activeTab, setActiveTab] = useState('department');
	const [query, setQuery] = useState('');
	const [page, setPage] = useState(1);
	const [total, setTotal] = useState(0);
	const [totalPages, setTotalPages] = useState(1);
	const [departments, setDepartments] = useState([]);
	const [designations, setDesignations] = useState([]);
	const [departmentOptions, setDepartmentOptions] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [showForm, setShowForm] = useState(false);
	const [formMode, setFormMode] = useState('add');
	const [editingId, setEditingId] = useState(null);
	const [departmentForm, setDepartmentForm] = useState(emptyDepartmentForm);
	const [designationForm, setDesignationForm] = useState(emptyDesignationForm);
	const [reloadKey, setReloadKey] = useState(0);

	const isDepartmentTab = activeTab === 'department';

	async function loadDepartmentOptions() {
		const data = await getDepartmentOptions();
		setDepartmentOptions(data.departments || []);
		return data.departments || [];
	}

	async function loadList(nextPage = page, nextQuery = query, tab = activeTab) {
		if (tab === 'department') {
			const data = await getDepartments({
				page: nextPage,
				pageSize: PAGE_SIZE,
				search: nextQuery.trim(),
			});
			setDepartments(data.departments || []);
			setTotal(data.total || 0);
			setTotalPages(data.totalPages || 1);
			setPage(data.page || nextPage);
			return data;
		}

		const data = await getDesignations({
			page: nextPage,
			pageSize: PAGE_SIZE,
			search: nextQuery.trim(),
		});
		setDesignations(data.designations || []);
		setTotal(data.total || 0);
		setTotalPages(data.totalPages || 1);
		setPage(data.page || nextPage);
		return data;
	}

	useEffect(() => {
		let isMounted = true;
		const timer = setTimeout(() => {
			setIsLoading(true);
			Promise.all([
				loadList(page, query, activeTab),
				activeTab === 'designation' ? loadDepartmentOptions() : Promise.resolve(),
			])
				.catch((error) => {
					if (isMounted) {
						showError(error.message || 'Unable to load department and designation details.');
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
	}, [activeTab, page, query, reloadKey]);

	const pageLabel = useMemo(() => {
		if (!total) {
			return isDepartmentTab ? '0 departments' : '0 designations';
		}
		const from = (page - 1) * PAGE_SIZE + 1;
		const to = Math.min(page * PAGE_SIZE, total);
		return `Showing ${from}-${to} of ${total}`;
	}, [isDepartmentTab, page, total]);

	function changeTab(tab) {
		setActiveTab(tab);
		setQuery('');
		setPage(1);
		setShowForm(false);
	}

	function updateQuery(value) {
		setQuery(value);
		setPage(1);
	}

	async function openAddForm() {
		if (!canAdd) {
			return;
		}
		setFormMode('add');
		setEditingId(null);
		if (isDepartmentTab) {
			setDepartmentForm(emptyDepartmentForm);
		} else {
			const options = departmentOptions.length ? departmentOptions : await loadDepartmentOptions();
			setDesignationForm({
				...emptyDesignationForm,
				departmentId: options[0] ? String(options[0].departmentId) : '',
			});
		}
		setShowForm(true);
	}

	async function openEditForm(item) {
		if (!canEdit) {
			return;
		}
		setFormMode('edit');
		if (isDepartmentTab) {
			setEditingId(item.departmentId);
			setDepartmentForm({
				departmentName: item.departmentName || '',
				departmentCode: item.departmentCode || '',
			});
		} else {
			if (!departmentOptions.length) {
				await loadDepartmentOptions();
			}
			setEditingId(item.designationId);
			setDesignationForm({
				departmentId: String(item.departmentId || ''),
				designationName: item.designationName || '',
				designationCode: item.designationCode || '',
			});
		}
		setShowForm(true);
	}

	function closeForm() {
		if (isSaving) {
			return;
		}
		setShowForm(false);
		setEditingId(null);
	}

	function showBlockedDelete(error) {
		if (error.employees?.length) {
			showInfo({
				title: 'Cannot delete',
				message: error.message,
				details: employeeDetails(error.employees),
			});
			return true;
		}

		if (error.designations?.length) {
			showInfo({
				title: 'Cannot delete',
				message: error.message,
				details: designationDetails(error.designations),
			});
			return true;
		}

		return false;
	}

	async function requestDelete(item) {
		if (!canEdit) {
			return;
		}

		const label = isDepartmentTab
			? item.departmentName || 'this department'
			: item.designationName || 'this designation';
		const confirmed = await showConfirm({
			title: isDepartmentTab ? 'Delete department' : 'Delete designation',
			message: `Delete ${label}?`,
			confirmLabel: 'Delete',
			cancelLabel: 'Cancel',
		});

		if (!confirmed) {
			return;
		}

		setIsSaving(true);
		try {
			if (isDepartmentTab) {
				await deleteDepartment(item.departmentId);
				showSuccess('Department deleted.');
			} else {
				await deleteDesignation(item.designationId);
				showSuccess('Designation deleted.');
			}
			const nextPage = (isDepartmentTab ? departments.length : designations.length) === 1 && page > 1
				? page - 1
				: page;
			setPage(nextPage);
			setReloadKey((current) => current + 1);
		} catch (error) {
			if (!showBlockedDelete(error)) {
				showError(error.details?.[0] || error.message || 'Unable to delete.');
			}
		} finally {
			setIsSaving(false);
		}
	}

	async function handleSubmit(event) {
		event.preventDefault();

		if (formMode === 'add' && !canAdd) {
			showError('You do not have privilege to add department or designation.');
			return;
		}

		if (formMode === 'edit' && !canEdit) {
			showError('You do not have privilege to edit department or designation.');
			return;
		}

		setIsSaving(true);
		try {
			if (isDepartmentTab) {
				const payload = {
					departmentName: departmentForm.departmentName.trim(),
					departmentCode: departmentForm.departmentCode.trim(),
				};
				if (formMode === 'edit') {
					await updateDepartment(editingId, payload);
					showSuccess('Department updated.');
				} else {
					await createDepartment(payload);
					showSuccess('Department added.');
				}
			} else {
				const payload = {
					departmentId: Number(designationForm.departmentId),
					designationName: designationForm.designationName.trim(),
					designationCode: designationForm.designationCode.trim(),
				};
				if (formMode === 'edit') {
					await updateDesignation(editingId, payload);
					showSuccess('Designation updated.');
				} else {
					await createDesignation(payload);
					showSuccess('Designation added.');
				}
			}

			setShowForm(false);
			setEditingId(null);
			setPage(1);
			setReloadKey((current) => current + 1);
		} catch (error) {
			showError(error.details?.[0] || error.message || 'Unable to save.');
		} finally {
			setIsSaving(false);
		}
	}

	const rows = isDepartmentTab ? departments : designations;
	const canShowForm = showForm && ((formMode === 'add' && canAdd) || (formMode === 'edit' && canEdit));

	return (
		<section className="department-designation-screen">
			<div className="department-designation-header">
				<div>
					<h2>Department & Designation</h2>
					<p>Manage departments and designations in separate tabs.</p>
				</div>
			</div>

			<div className="department-designation-tabs" role="tablist" aria-label="Department and designation sections">
				<button
					aria-selected={isDepartmentTab}
					className={isDepartmentTab ? 'department-designation-tab active' : 'department-designation-tab'}
					role="tab"
					type="button"
					onClick={() => changeTab('department')}
				>
					{isDepartmentTab ? <TabShape variant="start" /> : null}
					<span>Department</span>
				</button>
				<button
					aria-selected={!isDepartmentTab}
					className={!isDepartmentTab ? 'department-designation-tab active' : 'department-designation-tab'}
					role="tab"
					type="button"
					onClick={() => changeTab('designation')}
				>
					{!isDepartmentTab ? <TabShape variant="middle" /> : null}
					<span>Designation</span>
				</button>
			</div>

			<div className="department-designation-toolbar">
				<input
					className="department-designation-search"
					placeholder={isDepartmentTab ? 'Search department name or code' : 'Search designation, code, or department'}
					type="search"
					value={query}
					onChange={(event) => updateQuery(event.target.value)}
				/>
				{canAdd ? (
					<button className="department-designation-add-button" type="button" onClick={openAddForm}>
						{isDepartmentTab ? 'Add Department' : 'Add Designation'}
					</button>
				) : null}
			</div>

			{isLoading ? <p className="department-designation-empty">Loading...</p> : null}

			{!isLoading && rows.length === 0 ? (
				<p className="department-designation-empty">
					{query
						? `No ${isDepartmentTab ? 'departments' : 'designations'} match this search.`
						: `No ${isDepartmentTab ? 'departments' : 'designations'} found.`}
				</p>
			) : null}

			{!isLoading && rows.length > 0 ? (
				<div className="department-designation-table-wrap">
					<table className="department-designation-table">
						<thead>
							<tr>
								{isDepartmentTab ? (
									<>
										<th>Department</th>
										<th>Code</th>
									</>
								) : (
									<>
										<th>Designation</th>
										<th>Code</th>
										<th>Department</th>
									</>
								)}
								{canEdit ? <th>Actions</th> : null}
							</tr>
						</thead>
						<tbody>
							{isDepartmentTab
								? departments.map((item) => (
									<tr key={item.departmentId}>
										<td>{item.departmentName || '—'}</td>
										<td>{item.departmentCode || '—'}</td>
										{canEdit ? (
											<td>
												<div className="department-designation-row-actions">
													<button className="department-designation-edit-button" type="button" onClick={() => openEditForm(item)}>
														Edit
													</button>
													<button className="department-designation-delete-button" type="button" onClick={() => requestDelete(item)}>
														Delete
													</button>
												</div>
											</td>
										) : null}
									</tr>
								))
								: designations.map((item) => (
									<tr key={item.designationId}>
										<td>{item.designationName || '—'}</td>
										<td>{item.designationCode || '—'}</td>
										<td>{item.departmentName || '—'}</td>
										{canEdit ? (
											<td>
												<div className="department-designation-row-actions">
													<button className="department-designation-edit-button" type="button" onClick={() => openEditForm(item)}>
														Edit
													</button>
													<button className="department-designation-delete-button" type="button" onClick={() => requestDelete(item)}>
														Delete
													</button>
												</div>
											</td>
										) : null}
									</tr>
								))}
						</tbody>
					</table>
				</div>
			) : null}

			{!isLoading && total > 0 ? (
				<div className="department-designation-pager">
					<span>{pageLabel}</span>
					<div className="department-designation-pager-actions">
						<button
							className="department-designation-cancel-button"
							disabled={page <= 1}
							type="button"
							onClick={() => setPage((current) => Math.max(1, current - 1))}
						>
							Previous
						</button>
						<span>Page {page} of {totalPages}</span>
						<button
							className="department-designation-cancel-button"
							disabled={page >= totalPages}
							type="button"
							onClick={() => setPage((current) => current + 1)}
						>
							Next
						</button>
					</div>
				</div>
			) : null}

			{canShowForm ? (
				<div className="department-designation-modal-backdrop" onClick={closeForm}>
					<div
						aria-labelledby="department-designation-form-title"
						aria-modal="true"
						className="department-designation-modal"
						role="dialog"
						onClick={(event) => event.stopPropagation()}
					>
						<div className="department-designation-modal-head">
							<h3 id="department-designation-form-title">
								{formMode === 'edit'
									? (isDepartmentTab ? 'Edit Department' : 'Edit Designation')
									: (isDepartmentTab ? 'Add Department' : 'Add Designation')}
							</h3>
							<button className="department-designation-modal-close" type="button" onClick={closeForm}>
								Close
							</button>
						</div>

						<form className="department-designation-form" onSubmit={handleSubmit}>
							{isDepartmentTab ? (
								<>
									<label>
										Department name
										<input
											value={departmentForm.departmentName}
											onChange={(event) => setDepartmentForm((current) => ({
												...current,
												departmentName: event.target.value,
											}))}
										/>
									</label>
									<label>
										Department code
										<input
											disabled={formMode === 'edit'}
											value={departmentForm.departmentCode}
											onChange={(event) => setDepartmentForm((current) => ({
												...current,
												departmentCode: event.target.value,
											}))}
										/>
									</label>
								</>
							) : (
								<>
									<label>
										Department
										<select
											value={designationForm.departmentId}
											onChange={(event) => setDesignationForm((current) => ({
												...current,
												departmentId: event.target.value,
											}))}
										>
											<option value="">Select department</option>
											{departmentOptions.map((item) => (
												<option key={item.departmentId} value={item.departmentId}>
													{item.departmentName}
												</option>
											))}
										</select>
									</label>
									<label>
										Designation name
										<input
											value={designationForm.designationName}
											onChange={(event) => setDesignationForm((current) => ({
												...current,
												designationName: event.target.value,
											}))}
										/>
									</label>
									<label>
										Designation code
										<input
											disabled={formMode === 'edit'}
											value={designationForm.designationCode}
											onChange={(event) => setDesignationForm((current) => ({
												...current,
												designationCode: event.target.value,
											}))}
										/>
									</label>
								</>
							)}
							<div className="department-designation-form-actions">
								<button className="department-designation-cancel-button" type="button" onClick={closeForm}>
									Cancel
								</button>
								<button className="department-designation-add-button" type="submit" disabled={isSaving}>
									{isSaving ? 'Saving...' : formMode === 'edit' ? 'Save changes' : 'Create'}
								</button>
							</div>
						</form>
					</div>
				</div>
			) : null}
		</section>
	);
}
