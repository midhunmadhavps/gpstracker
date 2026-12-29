import { useEffect, useRef, useState } from 'react';
import { getLiveLocations, getVisitTrail } from '../../api/tracking.js';
import { usePopup } from '../popup/index.js';
import './LiveTrackingScreen.css';

function formatTime(value) {
	if (!value) {
		return '—';
	}

	return new Date(value).toLocaleString();
}

function mapsUrl(latitude, longitude) {
	return `https://maps.google.com/?q=${latitude},${longitude}`;
}

export default function LiveTrackingScreen() {
	const { showError } = usePopup();
	const lastErrorRef = useRef('');
	const [locations, setLocations] = useState([]);
	const [selectedVisitId, setSelectedVisitId] = useState(null);
	const [trail, setTrail] = useState([]);
	const [isLoading, setIsLoading] = useState(true);

	function reportError(nextMessage) {
		if (lastErrorRef.current === nextMessage) {
			return;
		}
		lastErrorRef.current = nextMessage;
		showError(nextMessage);
	}

	useEffect(() => {
		let isMounted = true;

		async function loadLocations() {
			try {
				const data = await getLiveLocations();
				if (!isMounted) {
					return;
				}
				setLocations(data.locations || []);
				lastErrorRef.current = '';
			} catch (error) {
				if (isMounted) {
					reportError(error.message || 'Unable to load live locations.');
				}
			} finally {
				if (isMounted) {
					setIsLoading(false);
				}
			}
		}

		loadLocations();
		const timer = setInterval(loadLocations, 10000);

		return () => {
			isMounted = false;
			clearInterval(timer);
		};
	}, []);

	useEffect(() => {
		if (!selectedVisitId) {
			setTrail([]);
			return undefined;
		}

		let isMounted = true;

		async function loadTrail() {
			try {
				const data = await getVisitTrail(selectedVisitId);
				if (isMounted) {
					setTrail(data.points || []);
				}
			} catch (error) {
				if (isMounted) {
					reportError(error.message || 'Unable to load the visit trail.');
				}
			}
		}

		loadTrail();
		const timer = setInterval(loadTrail, 10000);

		return () => {
			isMounted = false;
			clearInterval(timer);
		};
	}, [selectedVisitId]);

	return (
		<section className="tracking-screen">
			<div className="tracking-header">
				<div>
					<h2>Employees on a visit</h2>
					<p>Latest location refreshes every 10 seconds.</p>
				</div>
				<span>{locations.length} active</span>
			</div>

			{isLoading ? <p>Loading live locations...</p> : null}

			{!isLoading && !locations.length ? (
				<p className="tracking-empty">No employees are on a visit right now.</p>
			) : (
				<div className="tracking-list">
					{locations.map((location) => (
						<button
							key={location.visitId}
							className={`tracking-card${selectedVisitId === location.visitId ? ' active' : ''}`}
							type="button"
							onClick={() => setSelectedVisitId(location.visitId)}
						>
							<div>
								<strong>{location.employeeName || 'Employee'}</strong>
								<span>{location.clientName}</span>
							</div>
							<div>
								<span className={location.isLive ? 'tracking-live' : 'tracking-stale'}>
									{location.isLive ? 'Live' : 'Last seen'}
								</span>
								<span>{formatTime(location.recordedAt)}</span>
							</div>
							{location.latitude != null && location.longitude != null ? (
								<a
									href={mapsUrl(location.latitude, location.longitude)}
									target="_blank"
									rel="noreferrer"
									onClick={(event) => event.stopPropagation()}
								>
									{location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
								</a>
							) : (
								<span>No GPS point yet</span>
							)}
						</button>
					))}
				</div>
			)}

			{selectedVisitId ? (
				<div className="tracking-trail">
					<h3>Visit trail</h3>
					{trail.length ? (
						<ol>
							{trail.map((point) => (
								<li key={point.locationId || `${point.visitId}-${point.recordedAt}`}>
									<span>{formatTime(point.recordedAt)}</span>
									<a href={mapsUrl(point.latitude, point.longitude)} target="_blank" rel="noreferrer">
										{Number(point.latitude).toFixed(5)}, {Number(point.longitude).toFixed(5)}
									</a>
								</li>
							))}
						</ol>
					) : (
						<p>No trail points yet.</p>
					)}
				</div>
			) : null}
		</section>
	);
}
