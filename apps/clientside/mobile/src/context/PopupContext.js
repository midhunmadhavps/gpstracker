import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import AppPopup from '../components/popup/AppPopup';

const PopupContext = createContext(null);

export function PopupProvider({ children }) {
	const [popup, setPopup] = useState(null);

	const hidePopup = useCallback(() => {
		setPopup(null);
	}, []);

	const showPopup = useCallback((title, message) => {
		setPopup({
			type: 'alert',
			title,
			message,
		});
	}, []);

	const showConfirm = useCallback(({ title, message, confirmLabel, cancelLabel, onConfirm }) => {
		setPopup({
			type: 'confirm',
			title,
			message,
			confirmLabel,
			cancelLabel,
			onConfirm,
		});
	}, []);

	const handleConfirm = useCallback(() => {
		const action = popup?.onConfirm;
		setPopup(null);
		action?.();
	}, [popup]);

	const value = useMemo(
		() => ({
			showPopup,
			showConfirm,
			hidePopup,
		}),
		[showPopup, showConfirm, hidePopup]
	);

	return (
		<PopupContext.Provider value={value}>
			{children}
			<AppPopup popup={popup} onClose={hidePopup} onConfirm={handleConfirm} />
		</PopupContext.Provider>
	);
}

export function usePopup() {
	const context = useContext(PopupContext);

	if (!context) {
		throw new Error('usePopup must be used within PopupProvider.');
	}

	return context;
}
