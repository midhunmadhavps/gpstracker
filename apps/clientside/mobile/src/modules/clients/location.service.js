import * as Location from 'expo-location';

export async function requestEmployeeLocationAccess() {
	const current = await Location.getForegroundPermissionsAsync();
	if (current.granted) {
		return current;
	}

	return Location.requestForegroundPermissionsAsync();
}

export async function getEmployeeLocation() {
	const permission = await requestEmployeeLocationAccess();
	if (!permission.granted) {
		const error = new Error('Location access is required to start a visit. Allow GPS permission and try again.');
		error.code = 'LOCATION_PERMISSION_DENIED';
		throw error;
	}

	const position = await Location.getCurrentPositionAsync({
		accuracy: Location.Accuracy.High,
	});

	return {
		latitude: Number(position.coords.latitude),
		longitude: Number(position.coords.longitude),
		accuracy: position.coords.accuracy == null ? null : Number(position.coords.accuracy),
	};
}

export function distanceInMeters(from, to) {
	const toRad = (value) => (value * Math.PI) / 180;
	const earthRadius = 6371000;
	const latDelta = toRad(to.latitude - from.latitude);
	const lngDelta = toRad(to.longitude - from.longitude);
	const a =
		Math.sin(latDelta / 2) ** 2
		+ Math.cos(toRad(from.latitude)) * Math.cos(toRad(to.latitude)) * Math.sin(lngDelta / 2) ** 2;

	return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function watchEmployeeLocation(onPoint) {
	const permission = await requestEmployeeLocationAccess();
	if (!permission.granted) {
		const error = new Error('Location access is required to share your visit location.');
		error.code = 'LOCATION_PERMISSION_DENIED';
		throw error;
	}

	return Location.watchPositionAsync(
		{
			accuracy: Location.Accuracy.High,
			timeInterval: 20000,
			distanceInterval: 30,
		},
		(position) => {
			onPoint({
				latitude: Number(position.coords.latitude),
				longitude: Number(position.coords.longitude),
				accuracy: position.coords.accuracy == null ? null : Number(position.coords.accuracy),
			});
		}
	);
}
