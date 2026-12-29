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
	};
}
