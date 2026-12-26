import { useLayoutEffect, useRef, useState } from "react";
import "./sidebar-divider.css";

const defaultWidth = 208;
const minWidth = 184;
const maxWidth = 360;
const clamp = width => Math.max(minWidth, Math.min(maxWidth, width));

export function SidebarDivider({ collapsed }) {
  const handle = useRef(null);
  const drag = useRef(null);
  const [width, setWidth] = useState(defaultWidth);
  useLayoutEffect(() => {
    const workspace = handle.current?.closest(".workspace");
    workspace?.style.setProperty("--sidebar-width", width + "px");
    return () => workspace?.style.removeProperty("--sidebar-width");
  }, [width, collapsed]);

  if (collapsed) return null;
  return <div ref={handle} role="separator" aria-label="Resize sidebar"
    aria-controls="workspace-sidebar" aria-orientation="vertical" tabIndex={0}
    aria-valuemin={minWidth} aria-valuemax={maxWidth} aria-valuenow={width}
    aria-valuetext={width + " pixels"} className="sidebar-divider"
    title="Drag to resize. Double-click to restore the default width."
    onDoubleClick={() => setWidth(defaultWidth)}
    onPointerDown={event => {
      if (event.button !== 0 || !event.isPrimary) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { id: event.pointerId, x: event.clientX, width };
    }}
    onPointerMove={event => {
      const start = drag.current;
      if (start?.id === event.pointerId) setWidth(clamp(start.width + event.clientX - start.x));
    }}
    onPointerUp={event => {
      const start = drag.current;
      if (start?.id === event.pointerId) setWidth(clamp(start.width + event.clientX - start.x));
      drag.current = null;
    }}
    onLostPointerCapture={() => { drag.current = null; }}
    onKeyDown={event => {
      const sizes = { ArrowLeft: width - 8, ArrowRight: width + 8, Home: minWidth, End: maxWidth };
      if (!(event.key in sizes)) return;
      event.preventDefault();
      setWidth(clamp(sizes[event.key]));
    }} />;
}
