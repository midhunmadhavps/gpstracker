export function getInitials(name = '') {
	return name
		.split(' ')
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0].toUpperCase())
		.join('') || 'C';
}

export function formatJoinedOn(value) {
	if (!value) {
		return '—';
	}

	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		return '—';
	}

	return date.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
	});
}

export function getAvatarTone(name = '') {
	const tones = ['#DBEAFE', '#EDE9FE', '#DCFCE7', '#FFEDD5', '#FCE7F3', '#E0F2FE'];
	const index = name.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) % tones.length;
	return tones[index];
}

export function getFirstName(name = '') {
	return name.trim().split(' ')[0] || 'there';
}
