// A link to another page of this website: opened by the app, while "open in new tab" still works
export default function PageLink({ to, onNavigate, ...rest }) {
  const open = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(to);
  };
  return <a href={to} onClick={open} {...rest} />;
}
