/** A paper sticky note with tape (or a pin). Decorative: pass only short, friendly text. */
export default function StickyNote({ color = 'yellow', rot = -3, pin = false, className = '', style, children, ...rest }) {
  return (
    <div className={`note ${color} ${pin ? 'pin' : ''} ${className}`} style={{ '--rot': `${rot}deg`, ...style }} {...rest}>
      {children}
    </div>
  );
}
