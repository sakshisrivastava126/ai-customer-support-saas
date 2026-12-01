const CHANNEL_STYLES = {
  widget: { label: 'Widget', description: 'Started in the website widget', classes: 'bg-accent-50 text-accent-800 ring-accent-200' },
  link: { label: 'Link', description: 'Started from the chat link', classes: 'bg-stone-100 text-stone-700 ring-stone-200' },
};

export default function ChannelBadge({ channel }) {
  const style = CHANNEL_STYLES[channel] ?? CHANNEL_STYLES.link;
  return (
    <span
      title={style.description}
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.classes}`}
    >
      <span className="sr-only">Channel: </span>
      {style.label}
    </span>
  );
}
