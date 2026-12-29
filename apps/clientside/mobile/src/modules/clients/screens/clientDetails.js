import { useEffect, useState } from 'react';
import {
	ActivityIndicator,
	Image,
	Linking,
	Modal,
	Platform,
	Pressable,
	SafeAreaView,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { endClientVisit, getClientDetails, startClientVisit } from '../api/clients.api';
import { formatJoinedOn, getInitials } from '../clients.service';
import { getEmployeeLocation } from '../location.service';

async function toVisitProofFile(asset) {
	const fileName = asset.fileName || `visit-proof.${asset.mimeType === 'image/png' ? 'png' : 'jpg'}`;
	const mimeType = asset.mimeType || 'image/jpeg';

	if (Platform.OS === 'web') {
		const response = await fetch(asset.uri);
		const blob = await response.blob();
		return new File([blob], fileName, { type: blob.type || mimeType });
	}

	return {
		uri: asset.uri,
		name: fileName,
		type: mimeType,
	};
}

const ALREADY_VISITED_MESSAGE =
	'You already visited this client. If you need to visit once more, contact your Manager.';

function InfoRow({ label, value, valueColor }) {
	return (
		<View style={styles.infoRow}>
			<View style={styles.infoDot} />
			<Text style={styles.infoLabel}>{label}</Text>
			<Text style={[styles.infoValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
		</View>
	);
}

export default function ClientDetailsScreen({ clientId, employeeId, onBack }) {
	const [client, setClient] = useState(null);
	const [isLoading, setIsLoading] = useState(true);
	const [visitProofAsset, setVisitProofAsset] = useState(null);
	const [isVisitBusy, setIsVisitBusy] = useState(false);
	const [confirmAction, setConfirmAction] = useState(null);
	const [popup, setPopup] = useState(null);
	const isVisitActive = Boolean(client?.activeVisit);

	const showPopup = (title, message) => {
		setPopup({ title, message });
	};

	useEffect(() => {
		let isMounted = true;

		getClientDetails(clientId)
			.then((data) => {
				if (isMounted) {
					setClient(data.client);
					setPopup(null);
				}
			})
			.catch((error) => {
				if (isMounted) {
					showPopup('Unable to load', error.message || 'Unable to load client details.');
				}
			})
			.finally(() => {
				if (isMounted) {
					setIsLoading(false);
				}
			});

		return () => {
			isMounted = false;
		};
	}, [clientId]);

	const openClientLocation = async () => {
		if (!client) {
			return;
		}

		const locationUrl = client.locationLink
			|| (client.latitude && client.longitude
				? `https://maps.google.com/?q=${client.latitude},${client.longitude}`
				: `https://maps.google.com/?q=${encodeURIComponent(client.address || client.clientName)}`);

		try {
			await Linking.openURL(locationUrl);
		} catch {
			showPopup('Location', 'Unable to open the client location.');
		}
	};

	const requestStartVisit = () => {
		if (!client || isVisitBusy) {
			return;
		}

		if (!employeeId) {
			showPopup('Validation', 'Employee id is required to start a visit.');
			return;
		}

		if (client.hasCompletedVisit) {
			showPopup('Already visited', ALREADY_VISITED_MESSAGE);
			return;
		}

		setConfirmAction('start');
	};

	const handleStartVisit = async () => {
		if (!client || isVisitBusy) {
			return;
		}

		setConfirmAction(null);
		setIsVisitBusy(true);

		try {
			const location = await getEmployeeLocation();
			const data = await startClientVisit(client.clientId, employeeId, location);
			setClient((current) => ({ ...current, activeVisit: data.visit }));
			setVisitProofAsset(null);
			await openClientLocation();
		} catch (error) {
			showPopup('Unable to start visit', error.message || 'Unable to start the visit.');
		} finally {
			setIsVisitBusy(false);
		}
	};

	const handlePickVisitProof = async () => {
		const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
		if (!permission.granted) {
			showPopup('Validation', 'Photo library permission is required to upload visit proof.');
			return;
		}

		const result = await ImagePicker.launchImageLibraryAsync({
			mediaTypes: ['images'],
			quality: 0.8,
		});

		if (result.canceled || !result.assets?.[0]) {
			return;
		}

		setVisitProofAsset(result.assets[0]);
	};

	const requestEndVisit = () => {
		if (!client || isVisitBusy) {
			return;
		}

		if (!employeeId) {
			showPopup('Validation', 'Employee id is required to end a visit.');
			return;
		}

		if (!visitProofAsset) {
			showPopup('Validation', 'Upload a visit proof image to end the visit.');
			return;
		}

		setConfirmAction('end');
	};

	const handleEndVisit = async () => {
		if (!client || isVisitBusy) {
			return;
		}

		setConfirmAction(null);
		setIsVisitBusy(true);

		try {
			const visitProofFile = await toVisitProofFile(visitProofAsset);
			await endClientVisit(client.clientId, employeeId, visitProofFile);
			setClient((current) => ({
				...current,
				activeVisit: null,
				hasCompletedVisit: true,
			}));
			setVisitProofAsset(null);
			showPopup('Visit ended', 'Visit ended successfully.');
		} catch (error) {
			showPopup('Unable to end visit', error.message || 'Unable to end the visit.');
		} finally {
			setIsVisitBusy(false);
		}
	};

	return (
		<SafeAreaView style={styles.safeArea}>
			<View style={styles.header}>
				<Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
					<Text style={styles.backText}>‹</Text>
				</Pressable>
				<Text style={styles.title}>Client Details</Text>
				<View style={styles.headerSpacer} />
			</View>

			{isLoading ? <ActivityIndicator color="#1D4ED8" style={styles.loader} /> : null}

			{client ? (
				<ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
					<View style={styles.profile}>
						<View style={styles.avatar}>
							<Text style={styles.avatarText}>{getInitials(client.clientName)}</Text>
						</View>
						<Text style={styles.name}>{client.clientName}</Text>
						<Text style={styles.email}>{client.email}</Text>
					</View>

					<Text style={styles.sectionTitle}>Client Information</Text>
					<View style={styles.card}>
						<InfoRow label="Name" value={client.clientName} />
						<InfoRow label="Email" value={client.email} />
						<InfoRow label="Phone" value={client.phone || '—'} />
						<InfoRow label="Joined On" value={formatJoinedOn(client.joinedOn)} />
						<InfoRow
							label="Status"
							value={client.status}
							valueColor={client.isActive ? '#15803D' : '#B45309'}
						/>
					</View>

					<Text style={styles.sectionTitle}>Activity Summary</Text>
					<View style={styles.summaryRow}>
						<View style={styles.summaryCard}>
							<Text style={styles.summaryValue}>{client.appointmentsCount}</Text>
							<Text style={styles.summaryLabel}>Appointments</Text>
						</View>
						<View style={styles.summaryCard}>
							<Text style={styles.summaryValue}>{client.requestsCount}</Text>
							<Text style={styles.summaryLabel}>Requests</Text>
						</View>
						<View style={styles.summaryCard}>
							<Text style={styles.summaryValue}>{client.rating ?? '—'}</Text>
							<Text style={styles.summaryLabel}>Rating</Text>
						</View>
					</View>

					<Pressable accessibilityRole="button" style={styles.linkRow}>
						<Text style={styles.linkText}>View Appointments</Text>
						<Text style={styles.chevron}>›</Text>
					</Pressable>
					<Pressable accessibilityRole="button" style={styles.linkRow}>
						<Text style={styles.linkText}>View Requests</Text>
						<Text style={styles.chevron}>›</Text>
					</Pressable>

					{isVisitActive ? (
						<View style={styles.proofBox}>
							<Text style={styles.proofLabel}>Visit proof</Text>
							<Pressable
								accessibilityRole="button"
								style={styles.uploadButton}
								onPress={handlePickVisitProof}
							>
								<Text style={styles.uploadText}>
									{visitProofAsset ? 'Change image' : 'Upload image'}
								</Text>
							</Pressable>
							{visitProofAsset ? (
								<Image
									accessibilityLabel="Visit proof preview"
									source={{ uri: visitProofAsset.uri }}
									style={styles.proofPreview}
								/>
							) : (
								<View style={styles.previewPlaceholder}>
									<Text style={styles.previewPlaceholderText}>Image preview</Text>
								</View>
							)}
						</View>
					) : null}

					<Pressable
						accessibilityRole="button"
						disabled={isVisitBusy || isVisitActive}
						style={[styles.visitButton, (isVisitBusy || isVisitActive) && styles.disabled]}
						onPress={requestStartVisit}
					>
						<Text style={styles.visitText}>
							{isVisitBusy && !isVisitActive ? 'Starting...' : 'Start Visit'}
						</Text>
					</Pressable>
					<Pressable
						accessibilityRole="button"
						disabled={isVisitBusy || !isVisitActive}
						style={[styles.endVisitButton, (isVisitBusy || !isVisitActive) && styles.disabled]}
						onPress={requestEndVisit}
					>
						<Text style={styles.endVisitText}>
							{isVisitBusy && isVisitActive ? 'Ending...' : 'End Visit'}
						</Text>
					</Pressable>
				</ScrollView>
			) : null}

			<Modal
				animationType="fade"
				transparent
				visible={Boolean(confirmAction)}
				onRequestClose={() => setConfirmAction(null)}
			>
				<View style={styles.confirmOverlay}>
					<View style={styles.confirmBox}>
						<Text style={styles.confirmTitle}>
							{confirmAction === 'end' ? 'End visit?' : 'Start visit?'}
						</Text>
						<Text style={styles.confirmText}>
							{confirmAction === 'end'
								? `End the visit for ${client?.clientName || 'this client'} and save the visit proof?`
								: `Start a visit for ${client?.clientName || 'this client'}?`}
						</Text>
						<View style={styles.confirmActions}>
							<Pressable
								accessibilityRole="button"
								style={styles.confirmCancel}
								onPress={() => setConfirmAction(null)}
							>
								<Text style={styles.confirmCancelText}>Cancel</Text>
							</Pressable>
							<Pressable
								accessibilityRole="button"
								style={styles.confirmOk}
								onPress={confirmAction === 'end' ? handleEndVisit : handleStartVisit}
							>
								<Text style={styles.confirmOkText}>
									{confirmAction === 'end' ? 'End Visit' : 'Start Visit'}
								</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</Modal>

			<Modal
				animationType="fade"
				transparent
				visible={Boolean(popup)}
				onRequestClose={() => setPopup(null)}
			>
				<View style={styles.confirmOverlay}>
					<View style={styles.confirmBox}>
						<Text style={styles.confirmTitle}>{popup?.title}</Text>
						<Text style={styles.confirmText}>{popup?.message}</Text>
						<View style={styles.confirmActions}>
							<Pressable
								accessibilityRole="button"
								style={styles.confirmOk}
								onPress={() => setPopup(null)}
							>
								<Text style={styles.confirmOkText}>OK</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</Modal>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		flex: 1,
		backgroundColor: '#F4F7FB',
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 16,
		paddingTop: 8,
		paddingBottom: 12,
	},
	backButton: {
		width: 36,
		height: 36,
		alignItems: 'center',
		justifyContent: 'center',
	},
	backText: {
		fontSize: 32,
		color: '#1D4ED8',
		lineHeight: 34,
	},
	title: {
		flex: 1,
		textAlign: 'center',
		color: '#0F172A',
		fontSize: 20,
		fontWeight: '700',
	},
	headerSpacer: {
		width: 36,
	},
	loader: {
		marginTop: 24,
	},
	message: {
		color: '#B45309',
		paddingHorizontal: 20,
	},
	content: {
		paddingHorizontal: 20,
		paddingBottom: 28,
	},
	profile: {
		alignItems: 'center',
		marginBottom: 22,
	},
	avatar: {
		width: 84,
		height: 84,
		borderRadius: 42,
		backgroundColor: '#DBEAFE',
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 12,
	},
	avatarText: {
		color: '#1D4ED8',
		fontSize: 24,
		fontWeight: '700',
	},
	name: {
		color: '#0F172A',
		fontSize: 22,
		fontWeight: '700',
	},
	email: {
		marginTop: 4,
		color: '#64748B',
	},
	sectionTitle: {
		color: '#0F172A',
		fontSize: 16,
		fontWeight: '700',
		marginBottom: 10,
	},
	card: {
		backgroundColor: '#FFFFFF',
		borderRadius: 18,
		padding: 16,
		marginBottom: 20,
		gap: 12,
	},
	infoRow: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	infoDot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		backgroundColor: '#1D4ED8',
		marginRight: 10,
	},
	infoLabel: {
		width: 86,
		color: '#64748B',
		fontSize: 14,
	},
	infoValue: {
		flex: 1,
		color: '#0F172A',
		fontSize: 14,
		fontWeight: '600',
	},
	summaryRow: {
		flexDirection: 'row',
		gap: 10,
		marginBottom: 16,
	},
	summaryCard: {
		flex: 1,
		backgroundColor: '#FFFFFF',
		borderRadius: 16,
		paddingVertical: 16,
		alignItems: 'center',
	},
	summaryValue: {
		color: '#0F172A',
		fontSize: 22,
		fontWeight: '700',
	},
	summaryLabel: {
		marginTop: 4,
		color: '#64748B',
		fontSize: 12,
	},
	linkRow: {
		backgroundColor: '#FFFFFF',
		borderRadius: 14,
		paddingHorizontal: 16,
		paddingVertical: 14,
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 10,
	},
	linkText: {
		color: '#0F172A',
		fontWeight: '600',
	},
	chevron: {
		color: '#94A3B8',
		fontSize: 20,
	},
	proofBox: {
		marginTop: 8,
		marginBottom: 4,
	},
	proofLabel: {
		color: '#0F172A',
		fontSize: 14,
		fontWeight: '700',
		marginBottom: 8,
	},
	uploadButton: {
		height: 48,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#1D4ED8',
		backgroundColor: '#EFF6FF',
		alignItems: 'center',
		justifyContent: 'center',
	},
	uploadText: {
		color: '#1D4ED8',
		fontSize: 15,
		fontWeight: '700',
	},
	proofPreview: {
		marginTop: 12,
		width: '100%',
		height: 180,
		borderRadius: 12,
		backgroundColor: '#E2E8F0',
	},
	previewPlaceholder: {
		marginTop: 12,
		height: 180,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#CBD5E1',
		borderStyle: 'dashed',
		backgroundColor: '#FFFFFF',
		alignItems: 'center',
		justifyContent: 'center',
	},
	previewPlaceholderText: {
		color: '#94A3B8',
		fontSize: 14,
	},
	visitButton: {
		marginTop: 10,
		height: 52,
		borderRadius: 16,
		backgroundColor: '#1D4ED8',
		alignItems: 'center',
		justifyContent: 'center',
	},
	visitText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '700',
	},
	endVisitButton: {
		marginTop: 10,
		height: 52,
		borderRadius: 16,
		backgroundColor: '#0F172A',
		alignItems: 'center',
		justifyContent: 'center',
	},
	endVisitText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '700',
	},
	disabled: {
		opacity: 0.55,
	},
	confirmOverlay: {
		flex: 1,
		backgroundColor: 'rgba(15, 23, 42, 0.45)',
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 24,
	},
	confirmBox: {
		width: '100%',
		maxWidth: 360,
		backgroundColor: '#FFFFFF',
		borderRadius: 18,
		padding: 20,
	},
	confirmTitle: {
		color: '#0F172A',
		fontSize: 18,
		fontWeight: '700',
		marginBottom: 8,
	},
	confirmText: {
		color: '#475569',
		fontSize: 14,
		lineHeight: 20,
		marginBottom: 18,
	},
	confirmActions: {
		flexDirection: 'row',
		justifyContent: 'flex-end',
		gap: 10,
	},
	confirmCancel: {
		height: 42,
		paddingHorizontal: 16,
		borderRadius: 12,
		backgroundColor: '#E2E8F0',
		alignItems: 'center',
		justifyContent: 'center',
	},
	confirmCancelText: {
		color: '#0F172A',
		fontWeight: '700',
	},
	confirmOk: {
		height: 42,
		paddingHorizontal: 16,
		borderRadius: 12,
		backgroundColor: '#1D4ED8',
		alignItems: 'center',
		justifyContent: 'center',
	},
	confirmOkText: {
		color: '#FFFFFF',
		fontWeight: '700',
	},
});
