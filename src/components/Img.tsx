import type { ImgHTMLAttributes } from 'react';

/**
 * A photo that fades in once it has decoded instead of painting in strips. Photos already in the browser's
 * cache show at once, so going back to a page never flickers. `fade` forces the fade, for gallery switches.
 */
export default function Img({ fade = false, className = '', ...props }: ImgHTMLAttributes<HTMLImageElement> & { fade?: boolean }) {
  return (
    <img
      decoding="async"
      {...props}
      className={`smooth-img ${className}`}
      ref={(img) => {
        if (img && !fade && img.complete && img.naturalWidth > 0) img.dataset.loaded = 'now';
      }}
      onLoad={(e) => {
        const img = e.currentTarget;
        if (!img.dataset.loaded) img.dataset.loaded = 'fade';
        props.onLoad?.(e);
      }}
      onError={(e) => {
        e.currentTarget.dataset.loaded = 'now';
        props.onError?.(e);
      }}
    />
  );
}
