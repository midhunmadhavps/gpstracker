import { Pressable, StyleSheet, Text, View } from 'react-native';

const TABS = [
	{ key: 'dashboard', label: 'Home' },
	{ key: 'clients', label: 'Clients' },
	{ key: 'profile', label: 'Profile' },
];

export default function BottomNav({ activeTab, onChange }) {
	return (
		<View style={styles.wrap}>
			<View style={styles.bar}>
				{TABS.map((tab) => {
					const active = tab.key === activeTab;
					return (
						<Pressable
							key={tab.key}
							accessibilityRole="button"
							accessibilityState={{ selected: active }}
							style={[styles.tab, active && styles.tabActive]}
							onPress={() => onChange(tab.key)}
						>
							<Text style={[styles.label, active && styles.labelActive]}>{tab.label}</Text>
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	wrap: {
		paddingHorizontal: 28,
		paddingBottom: 18,
		paddingTop: 8,
		backgroundColor: '#F4F7FB',
	},
	bar: {
		height: 58,
		borderRadius: 29,
		backgroundColor: '#0F172A',
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 8,
	},
	tab: {
		flex: 1,
		height: 42,
		borderRadius: 21,
		alignItems: 'center',
		justifyContent: 'center',
	},
	tabActive: {
		backgroundColor: '#FFFFFF',
	},
	label: {
		color: '#CBD5E1',
		fontSize: 13,
		fontWeight: '600',
	},
	labelActive: {
		color: '#1D4ED8',
	},
});
