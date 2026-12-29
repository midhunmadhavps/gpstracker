export default function PlaceholderScreen({ screen }) {
	return (
		<section className="placeholder-card">
			<p className="admin-kicker">Ready for this role</p>
			<h2>{screen.screenName}</h2>
			<p>{screen.description || 'This section is enabled for your role and will be connected next.'}</p>
		</section>
	);
}
