import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
		confirmLabel: input?.confirmLabel,
		cancelLabel: input?.cancelLabel,
	};
}

export function PopupProvider({ children }) {
	const [popup, setPopup] = useState(null);
	const confirmResolverRef = useRef(null);

	const finishConfirm = useCallback((result) => {
		if (confirmResolverRef.current) {
			confirmResolverRef.current(result);
			confirmResolverRef.current = null;
		}
	}, []);

	const closePopup = useCallback(() => {
		finishConfirm(false);
		setPopup(null);
	}, [finishConfirm]);

	const showPopup = useCallback((type, input) => {
		const nextPopup = normalizePopup(type, input);
		if (!nextPopup.message && !nextPopup.details?.length) {
			return;
		}
		finishConfirm(false);
		setPopup(nextPopup);
	}, [finishConfirm]);

	const showSuccess = useCallback((input) => {
		showPopup('success', input);
	}, [showPopup]);

	const showError = useCallback((input) => {
		showPopup('error', input);
	}, [showPopup]);

	const showInfo = useCallback((input) => {
		showPopup('info', input);
	}, [showPopup]);

	const showConfirm = useCallback((input) => {
		const nextPopup = normalizePopup('confirm', input);
		if (!nextPopup.message) {
			return Promise.resolve(false);
		}

		finishConfirm(false);
		setPopup(nextPopup);

		return new Promise((resolve) => {
			confirmResolverRef.current = resolve;
		});
	}, [finishConfirm]);

	const confirmPopup = useCallback(() => {
		finishConfirm(true);
		setPopup(null);
	}, [finishConfirm]);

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
		showConfirm,
		closePopup,
	}), [showPopup, showSuccess, showError, showInfo, showConfirm, closePopup]);

	return (
		<PopupContext.Provider value={value}>
			{children}
			<MessagePopup popup={popup} onClose={closePopup} onConfirm={confirmPopup} />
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
