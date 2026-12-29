import { useEffect, useState } from 'react';
import {
	ActivityIndicator,
	Linking,
	Pressable,
	SafeAreaView,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';
import { getClientDetails } from '../api/clients.api';
import { formatJoinedOn, getInitials } from '../clients.service';

function InfoRow({ label, value, valueColor }) {
	return (
		<View style={styles.infoRow}>
			<View style={styles.infoDot} />
			<Text style={styles.infoLabel}>{label}</Text>
			<Text style={[styles.infoValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
		</View>
	);
}

export default function ClientDetailsScreen({ clientId, onBack }) {
	const [client, setClient] = useState(null);
	const [message, setMessage] = useState('');
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		let isMounted = true;

		getClientDetails(clientId)
			.then((data) => {
				if (isMounted) {
					setClient(data.client);
					setMessage('');
				}
			})
			.catch((error) => {
				if (isMounted) {
					setMessage(error.message || 'Unable to load client details.');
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

	const handleVisit = async () => {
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
			setMessage('Unable to open the client location.');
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
			{message ? <Text style={styles.message}>{message}</Text> : null}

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

					<Pressable accessibilityRole="button" style={styles.visitButton} onPress={handleVisit}>
						<Text style={styles.visitText}>Visit Client</Text>
					</Pressable>
				</ScrollView>
			) : null}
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
});
