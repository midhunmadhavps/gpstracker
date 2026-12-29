import { useEffect, useState } from 'react';
import {
	ActivityIndicator,
	Pressable,
	SafeAreaView,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';
import { getDashboard } from '../api/clients.api';
import { getFirstName } from '../clients.service';

function StatCard({ label, value, tone }) {
	return (
		<View style={[styles.statCard, { backgroundColor: tone }]}>
			<View style={styles.statDot} />
			<Text style={styles.statValue}>{value}</Text>
			<Text style={styles.statLabel}>{label}</Text>
		</View>
	);
}

export default function DashboardScreen({ employee, onLogout, onOpenClients, onOpenClient }) {
	const [dashboard, setDashboard] = useState(null);
	const [message, setMessage] = useState('');
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		let isMounted = true;

		getDashboard()
			.then((data) => {
				if (isMounted) {
					setDashboard(data.dashboard);
					setMessage('');
				}
			})
			.catch((error) => {
				if (isMounted) {
					setMessage(error.message || 'Unable to load dashboard.');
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
	}, []);

	return (
		<SafeAreaView style={styles.safeArea}>
			<ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
				<View style={styles.header}>
					<View>
						<Text style={styles.hello}>Hello, {getFirstName(employee?.name)}!</Text>
						<Text style={styles.welcome}>Welcome back</Text>
					</View>
					<Pressable accessibilityRole="button" onPress={onLogout}>
						<Text style={styles.logout}>Logout</Text>
					</Pressable>
				</View>

				{isLoading ? (
					<ActivityIndicator color="#1D4ED8" style={styles.loader} />
				) : null}

				{message ? <Text style={styles.message}>{message}</Text> : null}

				{dashboard ? (
					<>
						<View style={styles.heroCard}>
							<View>
								<Text style={styles.heroLabel}>Total Clients</Text>
								<Text style={styles.heroValue}>{dashboard.totalClients}</Text>
							</View>
							<Pressable
								accessibilityRole="button"
								style={styles.heroButton}
								onPress={onOpenClients}
							>
								<Text style={styles.heroButtonText}>View Details</Text>
							</Pressable>
						</View>

						<View style={styles.statsGrid}>
							<StatCard label="Active" value={dashboard.activeClients} tone="#DBEAFE" />
							<StatCard label="Inactive" value={dashboard.inactiveClients} tone="#EDE9FE" />
							<StatCard label="Added Today" value={dashboard.addedToday} tone="#DCFCE7" />
							<View style={[styles.statCard, { backgroundColor: '#FFEDD5' }]}>
								<View style={styles.statDot} />
								<Text numberOfLines={2} style={styles.statName}>
									{dashboard.latestClient?.clientName || '—'}
								</Text>
								<Text style={styles.statLabel}>Latest Client</Text>
							</View>
						</View>

						<View style={styles.sectionHeader}>
							<Text style={styles.sectionTitle}>Recent Activity</Text>
							<Pressable accessibilityRole="button" onPress={onOpenClients}>
								<Text style={styles.seeAll}>See All</Text>
							</Pressable>
						</View>

						{dashboard.recentActivity?.length ? (
							dashboard.recentActivity.map((item) => (
								<Pressable
									key={item.clientId}
									accessibilityRole="button"
									style={styles.activityRow}
									onPress={() => onOpenClient(item.clientId)}
								>
									<View style={styles.activityDot} />
									<View style={styles.activityCopy}>
										<Text style={styles.activityTitle}>{item.title}</Text>
										<Text style={styles.activitySubtitle}>{item.subtitle}</Text>
									</View>
									<Text style={styles.chevron}>›</Text>
								</Pressable>
							))
						) : (
							<Text style={styles.emptyText}>No client activity yet.</Text>
						)}
					</>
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
	content: {
		paddingHorizontal: 20,
		paddingTop: 18,
		paddingBottom: 24,
	},
	header: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		marginBottom: 20,
	},
	hello: {
		color: '#0F172A',
		fontSize: 28,
		fontWeight: '700',
	},
	welcome: {
		marginTop: 4,
		color: '#64748B',
		fontSize: 15,
	},
	logout: {
		color: '#1D4ED8',
		fontSize: 14,
		fontWeight: '700',
		marginTop: 8,
	},
	loader: {
		marginVertical: 24,
	},
	message: {
		color: '#B45309',
		marginBottom: 12,
	},
	heroCard: {
		backgroundColor: '#1D4ED8',
		borderRadius: 22,
		padding: 20,
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 16,
	},
	heroLabel: {
		color: '#DBEAFE',
		fontSize: 14,
		fontWeight: '600',
	},
	heroValue: {
		color: '#FFFFFF',
		fontSize: 36,
		fontWeight: '700',
		marginTop: 4,
	},
	heroButton: {
		backgroundColor: '#FFFFFF',
		borderRadius: 16,
		paddingHorizontal: 14,
		paddingVertical: 8,
	},
	heroButtonText: {
		color: '#1D4ED8',
		fontWeight: '700',
		fontSize: 13,
	},
	statsGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 12,
		marginBottom: 22,
	},
	statCard: {
		width: '47.5%',
		borderRadius: 18,
		padding: 16,
		minHeight: 108,
	},
	statDot: {
		width: 10,
		height: 10,
		borderRadius: 5,
		backgroundColor: '#1D4ED8',
		marginBottom: 12,
	},
	statValue: {
		color: '#0F172A',
		fontSize: 22,
		fontWeight: '700',
	},
	statName: {
		color: '#0F172A',
		fontSize: 16,
		fontWeight: '700',
		lineHeight: 20,
	},
	statLabel: {
		marginTop: 4,
		color: '#475569',
		fontSize: 13,
	},
	sectionHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 12,
	},
	sectionTitle: {
		color: '#0F172A',
		fontSize: 18,
		fontWeight: '700',
	},
	seeAll: {
		color: '#1D4ED8',
		fontWeight: '700',
	},
	activityRow: {
		backgroundColor: '#FFFFFF',
		borderRadius: 16,
		padding: 14,
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 10,
	},
	activityDot: {
		width: 10,
		height: 10,
		borderRadius: 5,
		backgroundColor: '#1D4ED8',
		marginRight: 12,
	},
	activityCopy: {
		flex: 1,
	},
	activityTitle: {
		color: '#0F172A',
		fontSize: 15,
		fontWeight: '600',
	},
	activitySubtitle: {
		color: '#64748B',
		marginTop: 2,
		fontSize: 13,
	},
	chevron: {
		color: '#94A3B8',
		fontSize: 22,
	},
	emptyText: {
		color: '#64748B',
	},
});
