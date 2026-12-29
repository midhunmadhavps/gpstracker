import { useEffect, useState } from 'react';
import {
	ActivityIndicator,
	Pressable,
	SafeAreaView,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from 'react-native';
import { getClients } from '../api/clients.api';
import { getAvatarTone, getInitials } from '../clients.service';

export default function ClientsScreen({ onBack, onOpenClient }) {
	const [search, setSearch] = useState('');
	const [clients, setClients] = useState([]);
	const [total, setTotal] = useState(0);
	const [message, setMessage] = useState('');
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		let isMounted = true;
		const timer = setTimeout(() => {
			getClients(search)
				.then((data) => {
					if (isMounted) {
						setClients(data.clients || []);
						setTotal(data.total || 0);
						setMessage('');
					}
				})
				.catch((error) => {
					if (isMounted) {
						setMessage(error.message || 'Unable to load clients.');
					}
				})
				.finally(() => {
					if (isMounted) {
						setIsLoading(false);
					}
				});
		}, 250);

		return () => {
			isMounted = false;
			clearTimeout(timer);
		};
	}, [search]);

	return (
		<SafeAreaView style={styles.safeArea}>
			<View style={styles.header}>
				<Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
					<Text style={styles.backText}>‹</Text>
				</Pressable>
				<Text style={styles.title}>Clients</Text>
				<View style={styles.headerSpacer} />
			</View>

			<View style={styles.searchWrap}>
				<TextInput
					accessibilityLabel="Search clients"
					placeholder="Search clients..."
					placeholderTextColor="#94A3B8"
					style={styles.search}
					value={search}
					onChangeText={setSearch}
				/>
			</View>

			{isLoading ? <ActivityIndicator color="#1D4ED8" style={styles.loader} /> : null}
			{message ? <Text style={styles.message}>{message}</Text> : null}

			<ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
				{!isLoading && !clients.length ? (
					<View style={styles.empty}>
						<View style={styles.emptyIcon}>
							<Text style={styles.emptyIconText}>☺</Text>
						</View>
						<Text style={styles.emptyTitle}>No clients yet</Text>
						<Text style={styles.emptyCopy}>
							{search ? 'No clients match this search.' : 'Add your first client to see them here.'}
						</Text>
					</View>
				) : (
					clients.map((client) => (
						<Pressable
							key={client.clientId}
							accessibilityRole="button"
							style={styles.row}
							onPress={() => onOpenClient(client.clientId)}
						>
							<View style={[styles.avatar, { backgroundColor: getAvatarTone(client.clientName) }]}>
								<Text style={styles.avatarText}>{getInitials(client.clientName)}</Text>
							</View>
							<View style={styles.rowCopy}>
								<Text style={styles.name}>{client.clientName}</Text>
								<Text style={styles.email}>{client.email}</Text>
							</View>
							<Text style={styles.chevron}>›</Text>
						</Pressable>
					))
				)}
				{clients.length ? (
					<Text style={styles.footer}>
						Showing {clients.length} of {total} clients
					</Text>
				) : null}
			</ScrollView>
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
	searchWrap: {
		paddingHorizontal: 20,
		marginBottom: 12,
	},
	search: {
		height: 46,
		borderRadius: 14,
		backgroundColor: '#FFFFFF',
		paddingHorizontal: 14,
		color: '#0F172A',
		fontSize: 15,
	},
	loader: {
		marginVertical: 12,
	},
	message: {
		color: '#B45309',
		paddingHorizontal: 20,
		marginBottom: 8,
	},
	list: {
		paddingHorizontal: 20,
		paddingBottom: 24,
	},
	row: {
		backgroundColor: '#FFFFFF',
		borderRadius: 16,
		padding: 14,
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 10,
	},
	avatar: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: 'center',
		justifyContent: 'center',
		marginRight: 12,
	},
	avatarText: {
		color: '#1D4ED8',
		fontWeight: '700',
	},
	rowCopy: {
		flex: 1,
	},
	name: {
		color: '#0F172A',
		fontSize: 16,
		fontWeight: '700',
	},
	email: {
		color: '#64748B',
		marginTop: 2,
		fontSize: 13,
	},
	chevron: {
		color: '#94A3B8',
		fontSize: 22,
	},
	footer: {
		textAlign: 'center',
		color: '#64748B',
		marginTop: 8,
	},
	empty: {
		alignItems: 'center',
		paddingTop: 72,
		paddingHorizontal: 24,
	},
	emptyIcon: {
		width: 84,
		height: 84,
		borderRadius: 42,
		backgroundColor: '#DBEAFE',
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 16,
	},
	emptyIconText: {
		fontSize: 32,
		color: '#1D4ED8',
	},
	emptyTitle: {
		color: '#0F172A',
		fontSize: 20,
		fontWeight: '700',
	},
	emptyCopy: {
		marginTop: 8,
		color: '#64748B',
		textAlign: 'center',
	},
});
