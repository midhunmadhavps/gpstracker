import { useEffect, useMemo, useState } from 'react';
import { hasPrivilege } from '../../../../shared/src/modules/privileges/index.js';
import { API_BASE_URL } from '../../api/config.js';
import {
	assignClientToEmployee,
	createEmployee,
	getAssignableClients,
	getEmployee,
	getEmployeeDepartments,
	getEmployees,
	getNextEmployeeCode,
	unassignClientFromEmployee,
	updateEmployee,
} from '../../api/employees.js';
import { usePopup } from '../popup/index.js';
import './EmployeesScreen.css';

const PAGE_SIZE = 5;

function EmployeeTabShape({ variant }) {
	if (variant === 'start') {
		return (
			<svg className="employees-tab-shape start" viewBox="0 0 280 56" aria-hidden="true">
				<path
					d="M0 0H214C232 0 236 7 236 16C236 30 242 41 256 49C265 54 273 56 280 56H0V0Z"
					fill="#ffffff"
				/>
			</svg>
		);
	}

	return (
		<svg className="employees-tab-shape middle" viewBox="0 0 300 56" aria-hidden="true">
			<path
				d="M74 0H226C242 0 246 7 246 16C246 30 252 41 266 49C274 54 282 56 292 56H8C18 56 26 54 34 49C48 41 54 30 54 16C54 7 58 0 74 0Z"
				fill="#ffffff"
			/>
		</svg>
	);
}

const emptyForm = {
	employeeCode: '',
	name: '',
	dob: '',
	email: '',
	phone: '',
	address: '',
	gender: '',
	dateOfJoining: '',
	employmentType: '',
	departmentId: '',
	designationId: '',
	isActive: true,
};

const GENDERS = ['Male', 'Female', 'Other'];
const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract'];

function photoUrl(photo) {
	if (!photo) {
		return '';
	}
	return photo.startsWith('http') ? photo : `${API_BASE_URL}${photo}`;
}

function displayValue(value) {
	return value ? value : '—';
}

function formatDob(value) {
	if (!value) {
		return '—';
	}

	const [year, month, day] = String(value).split('-');
	if (!year || !month || !day) {
		return value;
	}

	return `${day}/${month}/${year}`;
}

function buildEmployeePassword(name, dob) {
	const firstName = String(name || '').trim().split(/\s+/)[0] || '';
	const normalizedName = firstName
		? firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase()
		: '';
	const [year, month, day] = String(dob || '').split('-');
	if (!normalizedName || !year || !month || !day) {
		return '';
	}

	return `${normalizedName}${day}${month}${year}`;
}

function ViewIcon() {
	return (
		<svg aria-hidden="true" className="employees-eye-icon" fill="none" viewBox="0 0 24 24">
			<path d="M1 12.5C2.7 8.1 7 5 12 5s9.3 3.1 11 7.5C21.3 16.9 17 20 12 20S2.7 16.9 1 12.5z" />
			<circle cx="12" cy="12.5" r="3" />
		</svg>
	);
}

function EyeIcon({ hidden }) {
	return (
		<svg aria-hidden="true" className="employees-eye-icon" fill="none" viewBox="0 0 24 24">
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

export default function EmployeesScreen({ employee, onDetailChange }) {
	const { showSuccess, showError, showConfirm } = usePopup();
	const canAddEmployee = hasPrivilege(employee, 'add_employee_privilege');
	const canEditEmployee = hasPrivilege(employee, 'edit_employee_privilege');
	const canAssignClient = hasPrivilege(employee, 'assign_client');
	const [employees, setEmployees] = useState([]);
	const [departments, setDepartments] = useState([]);
	const [designations, setDesignations] = useState([]);
	const [query, setQuery] = useState('');
	const [page, setPage] = useState(1);
	const [total, setTotal] = useState(0);
	const [totalPages, setTotalPages] = useState(1);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [showForm, setShowForm] = useState(false);
	const [formMode, setFormMode] = useState('add');
	const [editingEmployeeId, setEditingEmployeeId] = useState(null);
	const [showPassword, setShowPassword] = useState(true);
	const [form, setForm] = useState(emptyForm);
	const [photoFile, setPhotoFile] = useState(null);
	const [photoPreview, setPhotoPreview] = useState('');
	const [viewEmployee, setViewEmployee] = useState(null);
	const [assignedClients, setAssignedClients] = useState([]);
	const [assignedPage, setAssignedPage] = useState(1);
	const [isLoadingDetails, setIsLoadingDetails] = useState(false);
	const [showAssignForm, setShowAssignForm] = useState(false);
	const [assignClients, setAssignClients] = useState([]);
	const [assignPage, setAssignPage] = useState(1);
	const [assignTotal, setAssignTotal] = useState(0);
	const [assignTotalPages, setAssignTotalPages] = useState(1);
	const [isAssignLoading, setIsAssignLoading] = useState(false);
	const [detailsTab, setDetailsTab] = useState('details');
	const generatedPassword = buildEmployeePassword(form.name, form.dob);

	useEffect(() => {
		onDetailChange?.(viewEmployee?.name || '');
		return () => onDetailChange?.('');
	}, [viewEmployee, onDetailChange]);

	async function loadEmployees(nextPage = page, nextQuery = query) {
		const data = await getEmployees({
			page: nextPage,
			pageSize: PAGE_SIZE,
			search: nextQuery.trim(),
		});
		setEmployees(data.employees || []);
		setTotal(data.total || 0);
		setTotalPages(data.totalPages || 1);
		setPage(data.page || nextPage);
		return data;
	}

	useEffect(() => {
		let isMounted = true;
		const timer = setTimeout(() => {
			setIsLoading(true);
			loadEmployees(page, query)
				.catch((error) => {
					if (isMounted) {
						showError(error.message || 'Unable to load employees.');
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
			return '0 employees';
		}
		const from = (page - 1) * PAGE_SIZE + 1;
		const to = Math.min(page * PAGE_SIZE, total);
		return `Showing ${from}-${to} of ${total}`;
	}, [page, total]);

	const assignedTotalPages = Math.max(1, Math.ceil(assignedClients.length / PAGE_SIZE));
	const assignedPageClients = assignedClients.slice((assignedPage - 1) * PAGE_SIZE, assignedPage * PAGE_SIZE);
	const assignedPageLabel = useMemo(() => {
		if (!assignedClients.length) {
			return '0 clients';
		}
		const from = (assignedPage - 1) * PAGE_SIZE + 1;
		const to = Math.min(assignedPage * PAGE_SIZE, assignedClients.length);
		return `Showing ${from}-${to} of ${assignedClients.length}`;
	}, [assignedClients.length, assignedPage]);

	const assignPageLabel = useMemo(() => {
		if (!assignTotal) {
			return '0 clients';
		}
		const from = (assignPage - 1) * PAGE_SIZE + 1;
		const to = Math.min(assignPage * PAGE_SIZE, assignTotal);
		return `Showing ${from}-${to} of ${assignTotal}`;
	}, [assignPage, assignTotal]);

	async function loadDepartments() {
		const departmentData = await getEmployeeDepartments();
		const nextDepartments = departmentData.departments || [];
		const nextDesignations = departmentData.designations || [];
		setDepartments(nextDepartments);
		setDesignations(nextDesignations);
		return { nextDepartments, nextDesignations };
	}

	function designationsForDepartment(departmentId, nextDesignations = designations) {
		return nextDesignations.filter((item) => String(item.departmentId) === String(departmentId));
	}

	async function openForm() {
		if (!canAddEmployee) {
			return;
		}

		setShowPassword(true);
		setFormMode('add');
		setEditingEmployeeId(null);

		try {
			const [{ nextDepartments, nextDesignations }, nextCode] = await Promise.all([
				loadDepartments(),
				getNextEmployeeCode(),
			]);
			const departmentId = nextDepartments[0] ? String(nextDepartments[0].departmentId) : '';
			const departmentDesignations = designationsForDepartment(departmentId, nextDesignations);
			setPhotoFile(null);
			setPhotoPreview('');
			setForm({
				...emptyForm,
				employeeCode: nextCode.employeeCode || '',
				departmentId,
				designationId: departmentDesignations[0] ? String(departmentDesignations[0].designationId) : '',
			});
			setShowForm(true);
		} catch (error) {
			showError(error.message || 'Unable to open the add employee form.');
		}
	}

	async function openEmployeeDetails(item) {
		setViewEmployee(item);
		setAssignedClients([]);
		setAssignedPage(1);
		setDetailsTab('details');
		setIsLoadingDetails(true);

		try {
			const data = await getEmployee(item.employeeId);
			setViewEmployee(data.employee || item);
			setAssignedClients(data.assignedClients || []);
		} catch (error) {
			showError(error.message || 'Unable to load employee details.');
		} finally {
			setIsLoadingDetails(false);
		}
	}

	function closeEmployeeDetails() {
		setViewEmployee(null);
		setAssignedClients([]);
		setAssignedPage(1);
		setDetailsTab('details');
		setShowAssignForm(false);
		setAssignClients([]);
		setAssignPage(1);
	}

	async function loadAssignableClients(employeeId, nextPage = assignPage) {
		const data = await getAssignableClients(employeeId, {
			page: nextPage,
			pageSize: PAGE_SIZE,
		});
		setAssignClients(data.clients || []);
		setAssignTotal(data.total || 0);
		setAssignTotalPages(data.totalPages || 1);
		setAssignPage(data.page || nextPage);
		return data;
	}

	function openAssignForm() {
		if (!viewEmployee || !canAssignClient) {
			return;
		}

		setAssignPage(1);
		setShowAssignForm(true);
	}

	function closeAssignForm() {
		if (isSaving) {
			return;
		}
		setShowAssignForm(false);
	}

	async function handleAssignClient(client) {
		if (!viewEmployee || !client.canAssign) {
			return;
		}

		setIsSaving(true);
		try {
			const data = await assignClientToEmployee(viewEmployee.employeeId, client.clientId);
			setViewEmployee(data.employee || viewEmployee);
			setAssignedClients(data.assignedClients || []);
			setAssignedPage(1);
			await loadAssignableClients(viewEmployee.employeeId, assignPage);
			showSuccess('Client assigned.');
		} catch (error) {
			showError(error.message || 'Unable to assign client.');
		} finally {
			setIsSaving(false);
		}
	}

	async function handleUnassignClient(client) {
		if (!viewEmployee) {
			return;
		}

		const confirmed = await showConfirm({
			title: 'Unassign client',
			message: `Unassign ${client.clientName || 'this client'} from ${viewEmployee.name || 'this employee'}?`,
			confirmLabel: 'Unassign',
			cancelLabel: 'Cancel',
		});

		if (!confirmed) {
			return;
		}

		setIsSaving(true);
		try {
			const data = await unassignClientFromEmployee(viewEmployee.employeeId, client.clientId);
			const nextClients = data.assignedClients || [];
			const nextTotalPages = Math.max(1, Math.ceil(nextClients.length / PAGE_SIZE));
			setViewEmployee(data.employee || viewEmployee);
			setAssignedClients(nextClients);
			setAssignedPage((current) => Math.min(current, nextTotalPages));
			showSuccess('Client unassigned.');
		} catch (error) {
			showError(error.message || 'Unable to unassign client.');
		} finally {
			setIsSaving(false);
		}
	}

	async function openEditForm(item) {
		if (!canEditEmployee) {
			return;
		}

		setFormMode('edit');
		setEditingEmployeeId(item.employeeId);

		try {
			const { nextDepartments, nextDesignations } = await loadDepartments();
			const departmentId = item.departmentId
				? String(item.departmentId)
				: (nextDepartments[0] ? String(nextDepartments[0].departmentId) : '');
			const departmentDesignations = designationsForDepartment(departmentId, nextDesignations);
			setPhotoFile(null);
			setPhotoPreview(photoUrl(item.photo));
			setForm({
				employeeCode: item.employeeCode || item.idNumber || '',
				name: item.name || '',
				dob: item.dob || '',
				email: item.email || '',
				phone: item.phone || '',
				address: item.address || '',
				gender: item.gender || '',
				dateOfJoining: item.dateOfJoining || '',
				employmentType: item.employmentType || '',
				departmentId,
				designationId: item.designationId
					? String(item.designationId)
					: (departmentDesignations[0] ? String(departmentDesignations[0].designationId) : ''),
				isActive: Boolean(item.isActive),
			});
			setShowForm(true);
		} catch (error) {
			showError(error.message || 'Unable to open the edit employee form.');
		}
	}

	function closeForm() {
		if (isSaving) {
			return;
		}
		setShowForm(false);
		setEditingEmployeeId(null);
		setPhotoFile(null);
		setPhotoPreview('');
	}

	function updatePhoto(file) {
		setPhotoFile(file || null);
		setPhotoPreview(file ? URL.createObjectURL(file) : photoPreview);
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

		if (formMode === 'add' && !canAddEmployee) {
			showError('You do not have privilege to add an employee.');
			return;
		}

		if (formMode === 'edit' && !canEditEmployee) {
			showError('You do not have privilege to edit an employee.');
			return;
		}

		if (!form.name.trim() || !form.dob || !form.email.trim() || !form.departmentId || !form.designationId) {
			showError('Enter name, date of birth, mail ID, department, and designation to continue.');
			return;
		}

		if (formMode === 'add' && (!form.gender || !form.dateOfJoining || !form.employmentType)) {
			showError('Enter gender, date of joining, and employment type to continue.');
			return;
		}

		if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
			showError('Enter a valid mail ID.');
			return;
		}

		setIsSaving(true);

		try {
			if (formMode === 'edit') {
				await updateEmployee(editingEmployeeId, {
					name: form.name.trim(),
					dob: form.dob,
					email: form.email.trim(),
					phone: form.phone.trim(),
					address: form.address.trim(),
					gender: form.gender,
					dateOfJoining: form.dateOfJoining,
					employmentType: form.employmentType,
					departmentId: Number(form.departmentId),
					designationId: Number(form.designationId),
					isActive: Boolean(form.isActive),
				}, photoFile);
				await loadEmployees(page, query);
				if (viewEmployee && Number(viewEmployee.employeeId) === Number(editingEmployeeId)) {
					const details = await getEmployee(editingEmployeeId);
					setViewEmployee(details.employee);
					setAssignedClients(details.assignedClients || []);
					setAssignedPage(1);
				}
				setShowForm(false);
				setEditingEmployeeId(null);
				showSuccess(form.isActive ? 'Employee updated.' : 'Employee disabled.');
				return;
			}

			const data = await createEmployee({
				name: form.name.trim(),
				dob: form.dob,
				email: form.email.trim(),
				phone: form.phone.trim(),
				address: form.address.trim(),
				gender: form.gender,
				dateOfJoining: form.dateOfJoining,
				employmentType: form.employmentType,
				departmentId: Number(form.departmentId),
				designationId: Number(form.designationId),
			}, photoFile);
			await loadEmployees(1, query);
			setPage(1);
			setShowForm(false);
			showSuccess({
				title: 'Employee added',
				message: 'Share these login details with the new employee.',
				details: [
					{ label: 'Employee ID', value: data.employee?.employeeCode || form.employeeCode },
					{ label: 'Mail ID', value: data.employee?.email || form.email.trim() },
					{ label: 'Default password', value: data.password || generatedPassword },
				],
			});
		} catch (error) {
			showError(error.details?.[0] || error.message || 'Unable to save employee.');
		} finally {
			setIsSaving(false);
		}
	}

	useEffect(() => {
		if (!showAssignForm || !viewEmployee) {
			return undefined;
		}

		let isMounted = true;
		setIsAssignLoading(true);
		loadAssignableClients(viewEmployee.employeeId, assignPage)
			.catch((error) => {
				if (isMounted) {
					showError(error.message || 'Unable to load clients.');
				}
			})
			.finally(() => {
				if (isMounted) {
					setIsAssignLoading(false);
				}
			});

		return () => {
			isMounted = false;
		};
	}, [showAssignForm, assignPage, viewEmployee?.employeeId]);

	const canShowForm = showForm && ((formMode === 'add' && canAddEmployee) || (formMode === 'edit' && canEditEmployee));
	const formModal = canShowForm ? (
		<div className="employees-modal-backdrop" onClick={closeForm}>
			<div
				aria-labelledby="employee-form-title"
				aria-modal="true"
				className="employees-modal"
				role="dialog"
				onClick={(event) => event.stopPropagation()}
			>
				<div className="employees-modal-head">
					<h3 id="employee-form-title">
						{formMode === 'edit' ? 'Edit Employee' : 'Add Employee'}
					</h3>
					<button className="employees-modal-close" type="button" onClick={closeForm}>
						Close
					</button>
				</div>

				<form className="employees-form" onSubmit={handleSubmit}>
					{formMode === 'add' ? (
						<label>
							Employee ID
							<input
								readOnly
								value={form.employeeCode}
							/>
						</label>
					) : null}
					<label>
						Photo
						<input
							accept="image/jpeg,image/png,image/webp"
							type="file"
							onChange={(event) => updatePhoto(event.target.files?.[0] || null)}
						/>
					</label>
					<div className="employees-photo-preview">
						{photoPreview ? (
							<img alt="Employee photograph preview" src={photoPreview} />
						) : (
							<span>Photo preview</span>
						)}
					</div>
					<label>
						Name
						<input
							value={form.name}
							onChange={(event) => updateField('name', event.target.value)}
						/>
					</label>
					<label>
						Date of birth
						<input
							type="date"
							value={form.dob}
							onChange={(event) => updateField('dob', event.target.value)}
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
						Address
						<input
							value={form.address}
							onChange={(event) => updateField('address', event.target.value)}
						/>
					</label>
					<label>
						Gender
						<select
							value={form.gender}
							onChange={(event) => updateField('gender', event.target.value)}
						>
							<option value="">Select gender</option>
							{GENDERS.map((gender) => (
								<option key={gender} value={gender}>
									{gender}
								</option>
							))}
						</select>
					</label>
					<label>
						Date of joining
						<input
							type="date"
							value={form.dateOfJoining}
							onChange={(event) => updateField('dateOfJoining', event.target.value)}
						/>
					</label>
					<label>
						Employment type
						<select
							value={form.employmentType}
							onChange={(event) => updateField('employmentType', event.target.value)}
						>
							<option value="">Select employment type</option>
							{EMPLOYMENT_TYPES.map((employmentType) => (
								<option key={employmentType} value={employmentType}>
									{employmentType}
								</option>
							))}
						</select>
					</label>
					<label>
						Department
						<select
							value={form.departmentId}
							onChange={(event) => {
								const departmentId = event.target.value;
								const departmentDesignations = designationsForDepartment(departmentId);
								setForm((current) => ({
									...current,
									departmentId,
									designationId: departmentDesignations[0] ? String(departmentDesignations[0].designationId) : '',
								}));
							}}
						>
							<option value="">Select department</option>
							{departments.map((department) => (
								<option key={department.departmentId} value={department.departmentId}>
									{department.departmentName}
								</option>
							))}
						</select>
					</label>
					<label>
						Designation
						<select
							value={form.designationId}
							onChange={(event) => updateField('designationId', event.target.value)}
						>
							<option value="">Select designation</option>
							{designationsForDepartment(form.departmentId).map((designation) => (
								<option key={designation.designationId} value={designation.designationId}>
									{designation.designationName}
								</option>
							))}
						</select>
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
					) : (
						<label>
							Password
							<div className="employees-password-field">
								<input
									readOnly
									type={showPassword ? 'text' : 'password'}
									value={generatedPassword}
									placeholder="First name + date of birth"
								/>
								<button
									aria-label={showPassword ? 'Hide password' : 'Show password'}
									className="employees-password-toggle"
									type="button"
									onClick={() => setShowPassword((current) => !current)}
								>
									<EyeIcon hidden={showPassword} />
								</button>
							</div>
						</label>
					)}
					<div className="employees-form-actions">
						<button className="employees-cancel-button" type="button" onClick={closeForm}>
							Cancel
						</button>
						<button className="employees-add-button" type="submit" disabled={isSaving}>
							{isSaving ? 'Saving...' : formMode === 'edit' ? 'Save changes' : 'Create employee'}
						</button>
					</div>
				</form>
			</div>
		</div>
	) : null;
	const assignModal = showAssignForm ? (
		<div className="employees-modal-backdrop" onClick={closeAssignForm}>
			<div
				aria-labelledby="assign-client-title"
				aria-modal="true"
				className="employees-modal employees-assign-modal"
				role="dialog"
				onClick={(event) => event.stopPropagation()}
			>
				<div className="employees-modal-head">
					<h3 id="assign-client-title">Assign client</h3>
					<button className="employees-modal-close" type="button" onClick={closeAssignForm}>
						Close
					</button>
				</div>

				{isAssignLoading ? <p className="employees-empty">Loading clients...</p> : null}

				{!isAssignLoading && assignClients.length === 0 ? (
					<p className="employees-empty">No clients found.</p>
				) : null}

				{!isAssignLoading && assignClients.length > 0 ? (
					<div className="employees-table-wrap employees-assign-table">
						<table className="employees-table">
							<thead>
								<tr>
									<th>Client name</th>
									<th>Assigned employee</th>
									<th>Assign</th>
								</tr>
							</thead>
							<tbody>
								{assignClients.map((client) => (
									<tr key={client.clientId}>
										<td>{displayValue(client.clientName)}</td>
										<td>{displayValue(client.assignedEmployeeName)}</td>
										<td>
											<button
												className="employees-add-button employees-assign-button"
												disabled={!client.canAssign || isSaving}
												type="button"
												onClick={() => handleAssignClient(client)}
											>
												{client.assignedEmployeeId === viewEmployee?.employeeId
													? 'Assigned'
													: client.canAssign
														? 'Assign'
														: 'Assigned'}
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : null}

				{!isAssignLoading && assignTotal > 0 ? (
					<div className="employees-pager">
						<span>{assignPageLabel}</span>
						<div className="employees-pager-actions">
							<button
								className="employees-cancel-button"
								disabled={assignPage <= 1}
								type="button"
								onClick={() => setAssignPage((current) => Math.max(1, current - 1))}
							>
								Previous
							</button>
							<span>Page {assignPage} of {assignTotalPages}</span>
							<button
								className="employees-cancel-button"
								disabled={assignPage >= assignTotalPages}
								type="button"
								onClick={() => setAssignPage((current) => current + 1)}
							>
								Next
							</button>
						</div>
					</div>
				) : null}
			</div>
		</div>
	) : null;

	if (viewEmployee) {
		const personalDetails = [
			{ label: 'Employee ID', value: displayValue(viewEmployee.employeeCode || viewEmployee.idNumber) },
			{ label: 'Date of birth', value: formatDob(viewEmployee.dob) },
			{ label: 'Address', value: displayValue(viewEmployee.address) },
			{ label: 'Category', value: displayValue(viewEmployee.designationName || viewEmployee.departmentName) },
			{ label: 'Department', value: displayValue(viewEmployee.departmentName) },
			{ label: 'Designation', value: displayValue(viewEmployee.designationName) },
			{ label: 'Gender', value: displayValue(viewEmployee.gender) },
			{ label: 'Date of joining', value: formatDob(viewEmployee.dateOfJoining) },
			{ label: 'Employment type', value: displayValue(viewEmployee.employmentType) },
		];
		const contactDetails = [
			{ label: 'Mail ID', value: displayValue(viewEmployee.email) },
			{ label: 'Number', value: displayValue(viewEmployee.phone) },
		];

		return (
			<section className="employees-screen employees-details-screen">
				<div className="employees-profile-card">
					<div className="employees-profile-main">
						<div className="employees-profile-photo">
							{viewEmployee.photo ? (
								<img alt={`${viewEmployee.name || 'Employee'} photograph`} src={photoUrl(viewEmployee.photo)} />
							) : (
								<span>{(viewEmployee.name || 'E').trim().charAt(0).toUpperCase()}</span>
							)}
						</div>
						<div>
							<div className="employees-profile-name">
								<h2>{viewEmployee.name || 'Employee'}</h2>
								<span>{displayValue(viewEmployee.designationName)}</span>
							</div>
							<div className="employees-profile-meta">
								<span className={viewEmployee.isActive ? 'employees-status enable' : 'employees-status disable'}>
									{viewEmployee.isActive ? 'Enable' : 'Disable'}
								</span>
								<span>{displayValue(viewEmployee.employeeCode || viewEmployee.idNumber)}</span>
							</div>
						</div>
					</div>
					<div className="employees-profile-actions">
						<button className="employees-back-button" type="button" onClick={closeEmployeeDetails}>
							Back
						</button>
						{canEditEmployee && detailsTab === 'details' ? (
							<button className="employees-add-button" type="button" onClick={() => openEditForm(viewEmployee)}>
								Edit
							</button>
						) : null}
					</div>
				</div>

				<div className="employees-detail-panel">
				<div className="employees-tabs" role="tablist" aria-label="Employee details sections">
					<button
						aria-selected={detailsTab === 'details'}
						className={detailsTab === 'details' ? 'employees-tab active' : 'employees-tab'}
						role="tab"
						type="button"
						onClick={() => setDetailsTab('details')}
					>
						{detailsTab === 'details' ? <EmployeeTabShape variant="start" /> : null}
						<span>Details</span>
					</button>
					<button
						aria-selected={detailsTab === 'assigned'}
						className={detailsTab === 'assigned' ? 'employees-tab active' : 'employees-tab'}
						role="tab"
						type="button"
						onClick={() => setDetailsTab('assigned')}
					>
						{detailsTab === 'assigned' ? <EmployeeTabShape variant="middle" /> : null}
						<span>Assigned Clients</span>
					</button>
				</div>

				{detailsTab === 'details' ? (
					<div className="employees-info-grid">
						<section className="employees-info-card">
							<h3>Personal Information</h3>
							<dl>
								{personalDetails.map((item) => (
									<div key={item.label}>
										<dt>{item.label}</dt>
										<dd>{item.value}</dd>
									</div>
								))}
							</dl>
						</section>
						<section className="employees-info-card">
							<h3>Contact</h3>
							<dl>
								{contactDetails.map((item) => (
									<div key={item.label}>
										<dt>{item.label}</dt>
										<dd>{item.value}</dd>
									</div>
								))}
							</dl>
						</section>
					</div>
				) : null}

				{detailsTab === 'assigned' ? (
					<div className="employees-assigned employees-info-card">
						<div className="employees-assigned-head">
							<div>
								<h3>Assigned clients</h3>
								<p>
									{isLoadingDetails
										? 'Loading assigned clients...'
										: `${assignedClients.length} client${assignedClients.length === 1 ? '' : 's'} assigned to this employee.`}
								</p>
							</div>
							{canAssignClient ? (
								<button className="employees-add-button" type="button" onClick={openAssignForm}>
									Assign client
								</button>
							) : null}
						</div>

						{!isLoadingDetails && assignedClients.length === 0 ? (
							<p className="employees-empty">No clients assigned.</p>
						) : null}

						{!isLoadingDetails && assignedClients.length > 0 ? (
							<div className="employees-table-wrap">
								<table className="employees-table">
									<thead>
										<tr>
											<th>ID number</th>
											<th>Name</th>
											<th>Mail ID</th>
											<th>Number</th>
											<th>Company</th>
											<th>Address</th>
											<th>Active</th>
											{canAssignClient ? <th>Unassign</th> : null}
										</tr>
									</thead>
									<tbody>
										{assignedPageClients.map((client) => (
											<tr key={client.clientId}>
												<td>{displayValue(client.clientId)}</td>
												<td>{displayValue(client.clientName)}</td>
												<td>{displayValue(client.email)}</td>
												<td>{displayValue(client.phone)}</td>
												<td>{displayValue(client.companyName)}</td>
												<td>{displayValue(client.address)}</td>
												<td>
													<span className={client.isActive ? 'employees-status enable' : 'employees-status disable'}>
														{client.isActive ? 'Enable' : 'Disable'}
													</span>
												</td>
												{canAssignClient ? (
													<td>
														<button
															className="employees-unassign-button"
															disabled={isSaving}
															type="button"
															onClick={() => handleUnassignClient(client)}
														>
															Unassign
														</button>
													</td>
												) : null}
											</tr>
										))}
									</tbody>
								</table>
							</div>
						) : null}

						{!isLoadingDetails && assignedClients.length > 0 ? (
							<div className="employees-pager">
								<span>{assignedPageLabel}</span>
								<div className="employees-pager-actions">
									<button
										className="employees-cancel-button"
										disabled={assignedPage <= 1}
										type="button"
										onClick={() => setAssignedPage((current) => Math.max(1, current - 1))}
									>
										Previous
									</button>
									<span>Page {assignedPage} of {assignedTotalPages}</span>
									<button
										className="employees-cancel-button"
										disabled={assignedPage >= assignedTotalPages}
										type="button"
										onClick={() => setAssignedPage((current) => current + 1)}
									>
										Next
									</button>
								</div>
							</div>
						) : null}
					</div>
				) : null}
				</div>
				{formModal}
				{assignModal}
			</section>
		);
	}

	return (
		<section className="employees-screen">
			<div className="employees-header">
				<div>
					<h2>All employees</h2>
					<p>{total} employee{total === 1 ? '' : 's'} in the directory.</p>
				</div>
				<div className="employees-header-actions">
					<input
						className="employees-search"
						placeholder="Search employee ID, name, DOB, mail ID, number, address, department, or designation"
						type="search"
						value={query}
						onChange={(event) => updateQuery(event.target.value)}
					/>
					{canAddEmployee ? (
						<button className="employees-add-button" type="button" onClick={openForm}>
							Add Employee
						</button>
					) : null}
				</div>
			</div>

			{isLoading ? <p className="employees-empty">Loading employees...</p> : null}

			{!isLoading && employees.length === 0 ? (
				<p className="employees-empty">{query ? 'No employees match this search.' : 'No employees found.'}</p>
			) : null}

			{!isLoading && employees.length > 0 ? (
				<div className="employees-table-wrap">
					<table className="employees-table">
						<thead>
							<tr>
								<th>Employee ID</th>
								<th>Name</th>
								<th>DOB</th>
								<th>Mail ID</th>
								<th>Number</th>
								<th>Address</th>
								<th>Gender</th>
								<th>Employment type</th>
								<th>Department</th>
								<th>Designation</th>
								<th>Active</th>
								<th>View</th>
							</tr>
						</thead>
						<tbody>
							{employees.map((item) => (
								<tr key={item.employeeId}>
									<td>{displayValue(item.employeeCode || item.idNumber)}</td>
									<td>{displayValue(item.name)}</td>
									<td>{formatDob(item.dob)}</td>
									<td>{displayValue(item.email)}</td>
									<td>{displayValue(item.phone)}</td>
									<td>{displayValue(item.address)}</td>
									<td>{displayValue(item.gender)}</td>
									<td>{displayValue(item.employmentType)}</td>
									<td>
										<span className="employees-category">{displayValue(item.departmentName)}</span>
									</td>
									<td>{displayValue(item.designationName)}</td>
									<td>
										<span className={item.isActive ? 'employees-status enable' : 'employees-status disable'}>
											{item.isActive ? 'Enable' : 'Disable'}
										</span>
									</td>
									<td>
										<button
											aria-label={`View ${item.name || 'employee'}`}
											className="employees-view-button"
											type="button"
											onClick={() => openEmployeeDetails(item)}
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
				<div className="employees-pager">
					<span>{pageLabel}</span>
					<div className="employees-pager-actions">
						<button
							className="employees-cancel-button"
							disabled={page <= 1}
							type="button"
							onClick={() => setPage((current) => Math.max(1, current - 1))}
						>
							Previous
						</button>
						<span>Page {page} of {totalPages}</span>
						<button
							className="employees-cancel-button"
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
