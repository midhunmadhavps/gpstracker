export default function MessagePopup({ popup, onClose }) {
	if (!popup) {
		return null;
	}

	const type = popup.type === 'error' ? 'error' : popup.type === 'info' ? 'info' : 'success';
	const title = popup.title || (type === 'error' ? 'Error' : type === 'info' ? 'Notice' : 'Success');

	return (
		<div className="message-popup-backdrop" onClick={onClose}>
			<div
				aria-labelledby="message-popup-title"
				aria-modal="true"
				className={`message-popup ${type}`}
				role="alertdialog"
				onClick={(event) => event.stopPropagation()}
			>
				<div className="message-popup-icon" aria-hidden="true">
					{type === 'error' ? '!' : type === 'info' ? 'i' : '✓'}
				</div>
				<h3 id="message-popup-title">{title}</h3>
				<p className="message-popup-text">{popup.message}</p>
				{popup.details?.length ? (
					<dl className="message-popup-details">
						{popup.details.map((item) => (
							<div key={item.label}>
								<dt>{item.label}</dt>
								<dd>{item.value}</dd>
							</div>
						))}
					</dl>
				) : null}
				<button className="message-popup-button" type="button" onClick={onClose}>
					{popup.actionLabel || 'OK'}
				</button>
			</div>
		</div>
	);
}
