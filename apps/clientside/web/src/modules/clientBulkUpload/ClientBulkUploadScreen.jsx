import { useState } from 'react';
import {
	downloadClientBulkTemplate,
	previewClientBulkUpload,
	saveClientBulkUpload,
} from '../../api/clientBulkUpload.js';
import { usePopup } from '../popup/index.js';
import './ClientBulkUploadScreen.css';

function displayValue(value) {
	return value ? value : '—';
}

export default function ClientBulkUploadScreen({ onBack }) {
	const { showSuccess, showError } = usePopup();
	const [file, setFile] = useState(null);
	const [clients, setClients] = useState([]);
	const [duplicates, setDuplicates] = useState([]);
	const [skippedRepeats, setSkippedRepeats] = useState(0);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isSaving, setIsSaving] = useState(false);

	async function handleDownload() {
		try {
			await downloadClientBulkTemplate();
		} catch (error) {
			showError(error.message || 'Unable to download the Excel template.');
		}
	}

	async function handleSubmit(event) {
		event.preventDefault();
		if (!file) {
			showError('Choose an Excel file to upload.');
			return;
		}

		setIsSubmitting(true);
		try {
			const data = await previewClientBulkUpload(file);
			setClients(data.clients || []);
			setDuplicates(data.duplicates || []);
			setSkippedRepeats(data.skippedRepeats || 0);
			showSuccess('Excel file read. Review the clients, then save.');
		} catch (error) {
			showError(error.message || 'Unable to read the Excel file.');
		} finally {
			setIsSubmitting(false);
		}
	}

	async function handleSave() {
		if (!clients.length) {
			showError('Upload an Excel file before saving.');
			return;
		}

		setIsSaving(true);
		try {
			const data = await saveClientBulkUpload(clients);
			setClients(data.clients || clients);
			setDuplicates(data.duplicates || []);
			setSkippedRepeats(data.skippedRepeats || 0);
			showSuccess(data.message || 'Clients saved.');
		} catch (error) {
			showError(error.message || 'Unable to save the uploaded clients.');
		} finally {
			setIsSaving(false);
		}
	}

	return (
		<section className="client-bulk-screen">
			<div className="client-bulk-header">
				<div>
					<h2>Client bulk upload</h2>
					<p>Download the Excel format, upload the file, review the clients, then save.</p>
				</div>
				<button className="clients-cancel-button" type="button" onClick={onBack}>
					Back
				</button>
			</div>

			<div className="client-bulk-panel">
				<button className="clients-cancel-button" type="button" onClick={handleDownload}>
					Download Excel format
				</button>
				<form className="client-bulk-form" onSubmit={handleSubmit}>
					<label>
						Excel file
						<input
							accept=".xlsx,.xls"
							type="file"
							onChange={(event) => setFile(event.target.files?.[0] || null)}
						/>
					</label>
					<button className="clients-add-button" type="submit" disabled={isSubmitting}>
						{isSubmitting ? 'Reading...' : 'Submit'}
					</button>
				</form>
			</div>

			{skippedRepeats > 0 ? (
				<p className="client-bulk-note">Skipped {skippedRepeats} repeated {skippedRepeats === 1 ? 'entry' : 'entries'}.</p>
			) : null}

			{clients.length > 0 ? (
				<>
					<div className="clients-table-wrap">
						<table className="clients-table">
							<thead>
								<tr>
									<th>Name</th>
									<th>Mail ID</th>
									<th>Number</th>
									<th>Company</th>
									<th>Address</th>
									<th>Location link</th>
								</tr>
							</thead>
							<tbody>
								{clients.map((client, index) => (
									<tr
										className={client.isDuplicate ? 'client-bulk-duplicate-row' : ''}
										key={`${client.email || 'row'}-${index}`}
									>
										<td>{displayValue(client.clientName)}</td>
										<td>{displayValue(client.email)}</td>
										<td>{displayValue(client.phone)}</td>
										<td>{displayValue(client.companyName)}</td>
										<td>{displayValue(client.address)}</td>
										<td>{displayValue(client.locationLink)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<div className="client-bulk-actions">
						<button className="clients-add-button" type="button" disabled={isSaving} onClick={handleSave}>
							{isSaving ? 'Saving...' : 'Save'}
						</button>
					</div>
				</>
			) : null}

			{duplicates.length > 0 ? (
				<div className="client-bulk-duplicates">
					<h3>Duplicate clients</h3>
					<p>These entries match an existing client name, mail ID, and number, or an existing mail ID.</p>
					<ul>
						{duplicates.map((client, index) => (
							<li key={`${client.email || 'duplicate'}-${index}`}>
								{displayValue(client.clientName)} · {displayValue(client.email)} · {displayValue(client.phone)}
								{client.reason ? ` — ${client.reason}` : ''}
							</li>
						))}
					</ul>
				</div>
			) : null}
		</section>
	);
}
