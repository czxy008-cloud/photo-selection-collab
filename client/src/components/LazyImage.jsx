import React from 'react';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';

function LazyImage({ src, alt, className, effect = 'blur', ...props }) {
  return (
    <LazyLoadImage
      src={src}
      alt={alt}
      className={`lazy-image ${className || ''}`}
      effect={effect}
      threshold={100}
      placeholderSrc={null}
      {...props}
    />
  );
}

export default LazyImage;
