import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import MessagePopup from './MessagePopup.jsx';
import './Popup.css';

const PopupContext = createContext(null);

function normalizePopup(type, input) {
	if (typeof input === 'string') {
		return { type, message: input };
	}

	return {
		type,
		title: input?.title,
		message: input?.message || '',
		details: input?.details,
		actionLabel: input?.actionLabel,
	};
}

export function PopupProvider({ children }) {
	const [popup, setPopup] = useState(null);

	const closePopup = useCallback(() => {
		setPopup(null);
	}, []);

	const showPopup = useCallback((type, input) => {
		const nextPopup = normalizePopup(type, input);
		if (!nextPopup.message && !nextPopup.details?.length) {
			return;
		}
		setPopup(nextPopup);
	}, []);

	const showSuccess = useCallback((input) => {
		showPopup('success', input);
	}, [showPopup]);

	const showError = useCallback((input) => {
		showPopup('error', input);
	}, [showPopup]);

	const showInfo = useCallback((input) => {
		showPopup('info', input);
	}, [showPopup]);

	useEffect(() => {
		if (!popup) {
			return undefined;
		}

		function handleKeyDown(event) {
			if (event.key === 'Escape') {
				closePopup();
			}
		}

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [popup, closePopup]);

	const value = useMemo(() => ({
		showPopup,
		showSuccess,
		showError,
		showInfo,
		closePopup,
	}), [showPopup, showSuccess, showError, showInfo, closePopup]);

	return (
		<PopupContext.Provider value={value}>
			{children}
			<MessagePopup popup={popup} onClose={closePopup} />
		</PopupContext.Provider>
	);
}

export function usePopup() {
	const context = useContext(PopupContext);
	if (!context) {
		throw new Error('usePopup must be used inside PopupProvider.');
	}
	return context;
}
