import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

export default function AppPopup({ popup, onClose, onConfirm }) {
	const isConfirm = popup?.type === 'confirm';

	return (
		<Modal
			animationType="fade"
			transparent
			visible={Boolean(popup)}
			onRequestClose={onClose}
		>
			<View style={styles.overlay}>
				<View style={styles.box}>
					<Text style={styles.title}>{popup?.title}</Text>
					<Text style={styles.message}>{popup?.message}</Text>
					<View style={styles.actions}>
						{isConfirm ? (
							<Pressable
								accessibilityRole="button"
								style={styles.cancelButton}
								onPress={onClose}
							>
								<Text style={styles.cancelText}>{popup?.cancelLabel || 'Cancel'}</Text>
							</Pressable>
						) : null}
						<Pressable
							accessibilityRole="button"
							style={styles.okButton}
							onPress={isConfirm ? onConfirm : onClose}
						>
							<Text style={styles.okText}>
								{isConfirm ? popup?.confirmLabel || 'Confirm' : popup?.confirmLabel || 'OK'}
							</Text>
						</Pressable>
					</View>
				</View>
			</View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	overlay: {
		flex: 1,
		backgroundColor: 'rgba(15, 23, 42, 0.45)',
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 24,
	},
	box: {
		width: '100%',
		maxWidth: 360,
		backgroundColor: '#FFFFFF',
		borderRadius: 18,
		padding: 20,
	},
	title: {
		color: '#0F172A',
		fontSize: 18,
		fontWeight: '700',
		marginBottom: 8,
	},
	message: {
		color: '#475569',
		fontSize: 14,
		lineHeight: 20,
		marginBottom: 18,
	},
	actions: {
		flexDirection: 'row',
		justifyContent: 'flex-end',
		gap: 10,
	},
	cancelButton: {
		height: 42,
		paddingHorizontal: 16,
		borderRadius: 12,
		backgroundColor: '#E2E8F0',
		alignItems: 'center',
		justifyContent: 'center',
	},
	cancelText: {
		color: '#0F172A',
		fontWeight: '700',
	},
	okButton: {
		height: 42,
		paddingHorizontal: 16,
		borderRadius: 12,
		backgroundColor: '#1D4ED8',
		alignItems: 'center',
		justifyContent: 'center',
	},
	okText: {
		color: '#FFFFFF',
		fontWeight: '700',
	},
});
