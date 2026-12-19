import { useState } from 'react';

/** Thumbnail that opens full-size on click. */
export default function Photo({ src, alt, className = 'item-photo' }) {
  const [open, setOpen] = useState(false);
  if (!src) return null;
  return (
    <>
      <img className={className} src={src} alt={alt} onClick={() => setOpen(true)} />
      {open && (
        <div className="lightbox" onClick={() => setOpen(false)} role="dialog" aria-label={alt}>
          <img src={src} alt={alt} />
        </div>
      )}
    </>
  );
}
