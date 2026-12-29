import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { getOpenVisits, postVisitLocation } from '../modules/clients/api/clients.api';
import {
	distanceInMeters,
	getEmployeeLocation,
	watchEmployeeLocation,
} from '../modules/clients/location.service';

const VisitTrackingContext = createContext(null);
const MIN_SEND_INTERVAL_MS = 20000;
const MIN_SEND_DISTANCE_M = 30;

export function VisitTrackingProvider({ employee, children }) {
	const watchRef = useRef(null);
	const visitRef = useRef(null);
	const lastSentRef = useRef(null);

	const stopTracking = useCallback(() => {
		watchRef.current?.remove?.();
		watchRef.current = null;
		visitRef.current = null;
		lastSentRef.current = null;
	}, []);

	const sendPoint = useCallback(async (point, force = false) => {
		const visit = visitRef.current;
		if (!visit) {
			return;
		}

		const lastSent = lastSentRef.current;
		if (!force && lastSent) {
			const elapsed = Date.now() - lastSent.at;
			const moved = distanceInMeters(lastSent, point);
			if (elapsed < MIN_SEND_INTERVAL_MS && moved < MIN_SEND_DISTANCE_M) {
				return;
			}
		}

		await postVisitLocation(visit.visitId, point);
		lastSentRef.current = { ...point, at: Date.now() };
	}, []);

	const startTracking = useCallback(async (visit) => {
		stopTracking();
		visitRef.current = visit;

		const current = await getEmployeeLocation();
		await sendPoint(current, true);

		watchRef.current = await watchEmployeeLocation((point) => {
			sendPoint(point).catch(() => {});
		});
	}, [sendPoint, stopTracking]);

	useEffect(() => {
		let isMounted = true;

		if (!employee?.employeeId) {
			stopTracking();
			return undefined;
		}

		getOpenVisits()
			.then(async (data) => {
				const openVisit = data.visits?.[0];
				if (!isMounted || !openVisit) {
					return;
				}

				await startTracking(openVisit);
			})
			.catch(() => {});

		return () => {
			isMounted = false;
			stopTracking();
		};
	}, [employee?.employeeId, startTracking, stopTracking]);

	const value = useMemo(
		() => ({
			startTracking,
			stopTracking,
		}),
		[startTracking, stopTracking]
	);

	return (
		<VisitTrackingContext.Provider value={value}>
			{children}
		</VisitTrackingContext.Provider>
	);
}

export function useVisitTracking() {
	const context = useContext(VisitTrackingContext);

	if (!context) {
		throw new Error('useVisitTracking must be used within VisitTrackingProvider.');
	}

	return context;
}
